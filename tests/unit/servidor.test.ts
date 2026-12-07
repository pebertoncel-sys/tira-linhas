import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { unzipSync } from 'fflate';
import type { Aplicacao } from '../../server/app.ts';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { proporDirecoes } from '../../src/core/direcoes.ts';
import { escolherDirecao, novoProjeto } from '../../src/core/projeto.ts';
import type { Achado, Projeto } from '../../src/core/tipos.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-'));
process.env.TIRA_LINHAS_DADOS = path.join(tmp, 'dados');
const { iniciar } = await import('../../server/app.ts');
const { caminhoSeguro } = await import('../../server/caminhos.ts');
const site = path.join(tmp, 'site');
let app: Aplicacao;
let token = '';

type R = { status: number; corpo: any; bruto: Buffer; cab: Record<string, unknown> };
function pedir(
  metodo: string,
  rota: string,
  dados?: unknown,
  cab: Record<string, string> = {},
  base = app.url,
): Promise<R> {
  const u = new URL(rota, base);
  return new Promise((ok, falha) => {
    const r = request(
      u,
      {
        method: metodo,
        headers: { 'x-tira-linhas': token, ...(dados ? { 'content-type': 'application/json' } : {}), ...cab },
      },
      (s) => {
        const p: Buffer[] = [];
        s.on('data', (x) => p.push(x));
        s.on('end', () => {
          const bruto = Buffer.concat(p);
          let corpo: unknown = bruto.toString();
          try {
            corpo = JSON.parse(bruto.toString());
          } catch {
            /* texto */
          }
          ok({ status: s.statusCode ?? 0, corpo, bruto, cab: s.headers });
        });
      },
    );
    r.on('error', falha);
    r.end(dados ? JSON.stringify(dados) : undefined);
  });
}
const post = (rota: string, d: unknown) => pedir('POST', `/api/${rota}`, d);
const projeto = (): Projeto => {
  const b = { ...briefVazio(), nome: 'Padaria', oferta: 'Pão' };
  return escolherDirecao(
    { ...novoProjeto('p-teste', 'x'), brief: b, nome: 'Padaria' },
    proporDirecoes(analisarBrief(b).efetivo, 0)[0]!,
    'v',
    'x',
  );
};

before(async () => {
  app = await iniciar(0);
  token = /tl-token" content="([^"]+)"/.exec((await pedir('GET', '/')).corpo)![1]!;
});
after(async () => {
  await app.fechar();
  await rm(tmp, { recursive: true, force: true });
});

test('segurança: sem código, com outra origem ou outro host, recusa', async () => {
  assert.equal((await pedir('GET', '/api/projetos', undefined, { 'x-tira-linhas': 'x' })).status, 403);
  assert.equal((await pedir('GET', '/api/projetos', undefined, { origin: 'http://malicioso.test' })).status, 403);
  assert.equal((await pedir('GET', '/api/projetos', undefined, { origin: app.previa })).status, 403);
  assert.equal((await pedir('GET', '/', undefined, { host: 'malicioso.test' })).status, 403);
  assert.equal((await pedir('GET', '/../package.json')).status, 404);
  assert.equal((await pedir('GET', '/%2e%2e%2fpackage.json')).status, 403);
  assert.equal((await pedir('GET', '/%')).status, 400);
});

test('caminhos: recusa sair da pasta, ocultos e fluxo alternativo', async () => {
  await cp('tests/fixtures/site-com-problemas', site, { recursive: true });
  await writeFile(path.join(site, '.env'), 'SEGREDO=1');
  for (const x of ['../x', '..\\x', '.env', 'a/../../x', 'C:/Windows/win.ini', 'index.html::$DATA', 'node_modules/a'])
    await assert.rejects(caminhoSeguro(site, x), x);
  await writeFile(path.join(tmp, 'fora.html'), 'x');
  let criou = true;
  await symlink(tmp, path.join(site, 'atalho'), 'junction').catch(() => {
    criou = false;
  });
  if (criou) await assert.rejects(caminhoSeguro(site, 'atalho/fora.html'));
  await rm(path.join(site, 'atalho'), { force: true, recursive: true });
});

test('projetos: grava, lê, recusa conflito e move para a lixeira', async () => {
  const p = projeto();
  const a = await pedir('PUT', '/api/projetos/p-teste', p);
  assert.equal(a.corpo.revisao, 1);
  assert.equal((await pedir('PUT', '/api/projetos/p-teste', p)).status, 409);
  assert.equal((await pedir('PUT', '/api/projetos/p-teste', { ...p, revisao: 1 })).corpo.revisao, 2);
  assert.equal((await pedir('GET', '/api/projetos/p-teste')).corpo.nome, 'Padaria');
  assert.equal((await pedir('GET', '/api/projetos')).corpo.length, 1);
  assert.equal((await pedir('PUT', '/api/projetos/p-outro', { ...p, id: 'p-outro', esquema: 9 })).status, 422);
  assert.equal((await pedir('DELETE', '/api/projetos/p-teste')).status, 200);
  assert.equal((await pedir('GET', '/api/projetos/p-teste')).status, 404);
  // Salvamento atrasado de outra janela não recria o projeto que foi para a lixeira.
  const atrasado = await pedir('PUT', '/api/projetos/p-teste', { ...p, revisao: 2 });
  assert.equal(atrasado.status, 409);
  assert.match(String(atrasado.corpo.erro ?? atrasado.corpo.mensagem ?? JSON.stringify(atrasado.corpo)), /lixeira/);
  assert.equal((await pedir('GET', '/api/projetos/p-teste')).status, 404);
});

test('projeto danificado no disco: avisa e não substitui', async () => {
  const f = path.join(tmp, 'dados/projetos/p-ruim.json');
  await writeFile(f, '{quebrado');
  assert.equal((await pedir('GET', '/api/projetos/p-ruim')).status, 422);
  assert.equal((await pedir('PUT', '/api/projetos/p-ruim', { ...projeto(), id: 'p-ruim' })).status, 422);
  assert.equal(await readFile(f, 'utf8'), '{quebrado');
});

test('prévia: outra origem, página, fonte e bloqueio externo', async () => {
  const r = (await post('previa', { projeto: projeto() })).corpo;
  assert.notEqual(new URL(r.base).origin, new URL(app.url).origin);
  const pg = await pedir('GET', 'index.html', undefined, {}, r.base);
  assert.equal(pg.status, 200);
  assert.ok(pg.corpo.includes('__tl/medidor.js'));
  const css = await pedir('GET', 'tokens.css', undefined, {}, r.base);
  const fonte = /fontes\/[^"]+/.exec(css.corpo)![0];
  assert.equal((await pedir('GET', fonte, undefined, {}, r.base)).bruto.subarray(0, 4).toString(), 'wOF2');
  assert.equal((await pedir('GET', '/codigo-errado/index.html', undefined, {}, r.base)).status, 404);
  assert.equal((await pedir('POST', 'index.html', {}, {}, r.base)).status, 405);
});

test('prévia e exportação com erro: mensagem clara', async () => {
  const vazio = novoProjeto('p-vazio', 'x');
  for (const rota of ['previa', 'exportar']) {
    const r = await post(rota, { projeto: vazio });
    assert.equal(r.status, 400);
    assert.ok(r.corpo.erro.includes('Escolha uma direção'));
  }
  assert.equal((await post('previa', { projeto: { x: 1 } })).status, 422);
  assert.equal((await post('nao-existe', {})).status, 404);
});

test('exportação: ZIP abre, tem tudo e é igual à prévia', async () => {
  const p = projeto();
  const z = unzipSync(new Uint8Array((await post('exportar', { projeto: p })).bruto));
  for (const n of [
    'index.html',
    'ofertas.html',
    'contato.html',
    'estilos.css',
    'tokens.css',
    'tokens.json',
    'script.js',
    'ENTREGA.md',
    'projeto-tira-linhas.json',
  ])
    assert.ok(z[n], n);
  assert.ok(Object.keys(z).some((n) => n.endsWith('.woff2')));
  assert.ok(Object.keys(z).some((n) => n.startsWith('fontes/LICENCA')));
  const txt = (n: string) => new TextDecoder().decode(z[n]);
  JSON.parse(txt('tokens.json'));
  assert.equal(JSON.parse(txt('projeto-tira-linhas.json')).nome, 'Padaria');
  assert.ok(!txt('index.html').includes('__tl'));
  assert.ok(!/https?:\/\//.test(txt('index.html') + txt('estilos.css') + txt('tokens.css') + txt('script.js')));
});

test('revisão: pasta errada tem mensagem clara', async () => {
  for (const pasta of ['relativa', path.join(tmp, 'nao-existe'), path.parse(tmp).root, path.join(site, 'index.html')])
    assert.ok((await post('revisar/pasta', { pasta })).status >= 400, pasta);
});

test('revisão: aplicar exige autorização, guarda cópia e desfaz byte a byte', async () => {
  const alvo = path.join(site, 'index.html');
  const original = await readFile(alvo);
  const outros = await readFile(path.join(site, 'contato.html'));
  const r = (await post('revisar/pasta', { pasta: site })).corpo;
  const a = (r.achados as Achado[]).find((x) => x.regra === 'campo-sem-rotulo')!;
  const base = { sessao: r.sessao, id: a.id, texto: 'Seu nome' };
  assert.equal((await post('correcao/aplicar', base)).status, 403);
  assert.deepEqual(await readFile(alvo), original);
  assert.ok(
    (await post('correcao/ver', base)).corpo.dif.some(
      (l: any) => l.tipo === 'entra' && l.texto.includes('aria-label="Seu nome"'),
    ),
  );
  assert.deepEqual(await readFile(alvo), original);
  assert.equal((await post('correcao/ver', { ...base, texto: ' ' })).status, 400);
  const f = (await post('correcao/aplicar', { ...base, autorizo: true })).corpo;
  assert.ok((await readFile(alvo, 'utf8')).includes('aria-label="Seu nome"'));
  assert.deepEqual(await readFile(f.feita.copia), original);
  assert.deepEqual(await readFile(path.join(site, 'contato.html')), outros);
  const f2r = (f.revisao.achados as Achado[]).find((x) => x.regra === 'tabindex-positivo')!;
  const f2 = (await post('correcao/aplicar', { sessao: r.sessao, id: f2r.id, autorizo: true })).corpo;
  assert.equal((await post('correcao/desfazer', { sessao: r.sessao, id: f.feita.id })).status, 409);
  assert.equal((await post('correcao/desfazer', { sessao: r.sessao, id: f2.feita.id })).status, 200);
  assert.equal((await post('correcao/desfazer', { sessao: r.sessao, id: f.feita.id })).status, 200);
  assert.deepEqual(await readFile(alvo), original);
});

test('revisão: se a pessoa mexeu no arquivo, a correção é recusada e nada se perde', async () => {
  const alvo = path.join(site, 'index.html');
  const r = (await post('revisar/pasta', { pasta: site })).corpo;
  const a = (r.achados as Achado[]).find((x) => x.correcao && x.arquivo === 'index.html')!;
  const meu = `${await readFile(alvo, 'utf8')}<!-- trabalho meu -->`;
  await writeFile(alvo, meu);
  assert.equal(
    (await post('correcao/aplicar', { sessao: r.sessao, id: a.id, texto: 'x', autorizo: true })).status,
    409,
  );
  assert.equal(await readFile(alvo, 'utf8'), meu);
});

test('revisão: arquivos ocultos não aparecem nem são servidos', async () => {
  const r = (await post('revisar/pasta', { pasta: site })).corpo;
  assert.ok(!JSON.stringify(r).includes('SEGREDO'));
  assert.equal((await pedir('GET', '.env', undefined, {}, r.base)).status, 403);
  assert.equal((await pedir('GET', '%2e%2e/fora.html', undefined, {}, r.base)).status >= 400, true);
});

test('revisão: JSX, Vue e SCSS são lidos como hipótese; Svelte e PHP ficam no limite', async () => {
  const d = path.join(tmp, 'site-fonte');
  await mkdir(path.join(d, 'src'), { recursive: true });
  await writeFile(path.join(d, 'src', 'Cartao.jsx'), 'export const C = () => <img src="a.png" />;\n');
  await writeFile(path.join(d, 'src', 'Menu.vue'), '<template>\n  <div @click="abrir">Abrir</div>\n</template>\n');
  await writeFile(path.join(d, 'src', 'base.scss'), '.menu {\n  a:focus { outline: none; }\n}\n');
  await writeFile(path.join(d, 'src', 'App.svelte'), '<img src="a.png">\n');
  const antes = await readFile(path.join(d, 'src', 'base.scss'));
  const r = (await post('revisar/pasta', { pasta: d })).corpo;
  const vistos = (r.achados as Achado[]).map((a) => `${a.arquivo}|${a.regra}|${a.linha}`).sort();
  assert.deepEqual(vistos, [
    'src/Cartao.jsx|img-sem-alt|1',
    'src/Menu.vue|clique-sem-teclado|2',
    'src/base.scss|foco-apagado|2',
  ]);
  assert.ok((r.achados as Achado[]).every((a) => a.situacao === 'hipotese' && !a.correcao));
  assert.ok(r.limites.some((l: string) => /1 arquivo\(s\) Svelte/.test(l)));
  assert.ok(r.limites.some((l: string) => /antes de compilar/.test(l)));
  assert.deepEqual(await readFile(path.join(d, 'src', 'base.scss')), antes);
});

test('prévia: SVG aberto direto vem em sandbox, sem script nem busca externa', async () => {
  const d = path.join(tmp, 'site-svg');
  await mkdir(d, { recursive: true });
  await writeFile(
    path.join(d, 'index.html'),
    '<!doctype html><html lang="pt"><title>t</title><img src="logo.svg" alt="x">',
  );
  await writeFile(path.join(d, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const r = (await post('revisar/pasta', { pasta: d })).corpo;
  const svg = await pedir('GET', 'logo.svg', undefined, {}, r.base);
  assert.equal(svg.status, 200);
  assert.match(String(svg.cab['content-security-policy']), /^sandbox; default-src 'none'/);
  const html = await pedir('GET', 'index.html', undefined, {}, r.base);
  assert.doesNotMatch(String(html.cab['content-security-policy']), /sandbox/, 'páginas continuam como antes');
});

test('revisão: pedido cancelado no meio não derruba o servidor e o próximo funciona', async () => {
  const d = path.join(tmp, 'site-cancelar');
  await mkdir(d, { recursive: true });
  for (let i = 0; i < 200; i++) await writeFile(path.join(d, `p${i}.html`), '<img src="x.png">'.repeat(200));
  await new Promise<void>((ok) => {
    const r = request(new URL('/api/revisar/pasta', app.url), {
      method: 'POST',
      headers: { 'x-tira-linhas': token, 'content-type': 'application/json' },
    });
    r.on('error', () => ok());
    r.end(JSON.stringify({ pasta: d }));
    setTimeout(() => {
      r.destroy();
      ok();
    }, 30);
  });
  const depois = await post('revisar/pasta', { pasta: site });
  assert.equal(depois.status, 200);
  assert.ok(depois.corpo.sessao);
});

test('revisão de código colado: sem correção em arquivo', async () => {
  const r = (await post('revisar/html', { html: '<!doctype html><html><body><img src="x.png"></body></html>' })).corpo;
  assert.ok(r.achados.length > 2 && r.achados.every((a: Achado) => !a.correcao));
  assert.equal(r.sessao, null);
  assert.equal((await post('revisar/html', { html: '  ' })).status, 400);
});

// Código colado do tamanho máximo, determinístico: cerca de 5,5 milhões de caracteres (o corpo JSON fica abaixo de 6 MB).
const BLOCO_COLADO = '<section><h2>Item</h2><p>Texto do item.</p><img src="x.png"><a href="#">ver</a></section>\n';
const coladoGrande = `<!doctype html><html lang="pt"><title>t</title><main>${BLOCO_COLADO.repeat(Math.floor(5_550_000 / BLOCO_COLADO.length))}</main></html>`;
const ate = async (cond: () => boolean, msg: string) => {
  const limite = Date.now() + 10_000;
  while (!cond()) {
    assert.ok(Date.now() < limite, msg);
    await new Promise((ok) => setTimeout(ok, 5));
  }
};

test('código colado grande: o servidor continua respondendo e os achados são os da análise direta', async () => {
  const { limitarTotal, revisarArquivos } = await import('../../src/audit/estatico.ts');
  const { impressao } = await import('../../server/caminhos.ts');
  let ultimo = performance.now();
  let parada = 0;
  const relogio = setInterval(() => {
    const a = performance.now();
    parada = Math.max(parada, a - ultimo);
    ultimo = a;
  }, 5);
  const durante: number[] = [];
  let pronto = false;
  const disparo = setInterval(() => {
    const a = performance.now();
    void pedir('GET', '/').then(() => {
      if (!pronto) durante.push(performance.now() - a);
    });
  }, 20);
  const r = await post('revisar/html', { html: coladoGrande });
  pronto = true;
  clearInterval(disparo);
  clearInterval(relogio);
  assert.equal(r.status, 200);
  // Antes: a análise parava o servidor de 634 a 697 ms de uma vez (2026-12-07). 200 ms fica abaixo do leitor de HTML sozinho.
  assert.ok(parada < 200, `o servidor ficou ${Math.round(parada)} ms sem atender`);
  assert.ok(durante.length >= 3, `só ${durante.length} pedido(s) independente(s) terminaram durante a análise`);
  // Mesma ordem e mesmo conteúdo da análise feita direto, inclusive os resumos por regra.
  for (const html of [coladoGrande, await readFile('tests/fixtures/site-com-problemas/index.html', 'utf8')]) {
    const nome = 'pagina-colada.html';
    const direto = limitarTotal(
      revisarArquivos([{ caminho: nome, texto: html, hash: impressao(html) }], new Set([nome])).filter(
        (a) => a.regra !== 'destino-ausente',
      ),
    ).achados.map(({ correcao: _, ...a }) => a);
    const pela = html === coladoGrande ? r.corpo : (await post('revisar/html', { html })).corpo;
    assert.ok(direto.length > 3);
    assert.deepEqual(pela.achados, JSON.parse(JSON.stringify(direto)));
  }
});

test('código colado grande: parar no meio encerra a análise e o próximo funciona', async () => {
  const { analisesColadas } = await import('../../server/colado.ts');
  const antes = analisesColadas.interrompidas;
  const r = request(new URL('/api/revisar/html', app.url), {
    method: 'POST',
    headers: { 'x-tira-linhas': token, 'content-type': 'application/json' },
  });
  r.on('error', () => {});
  r.end(JSON.stringify({ html: coladoGrande }));
  await ate(() => analisesColadas.emAndamento === 1, 'a análise não começou');
  r.destroy();
  await ate(() => analisesColadas.emAndamento === 0, 'a análise não foi encerrada');
  assert.equal(analisesColadas.interrompidas, antes + 1, 'encerrada por Parar, não por ter terminado');
  const depois = await post('revisar/html', { html: '<!doctype html><html><body><img src="x.png"></body></html>' });
  assert.equal(depois.status, 200);
  assert.ok(depois.corpo.achados.length > 2);
});

test('código colado grande: parar enquanto espera na fila não abre thread e o próximo funciona', async () => {
  const { analisesColadas } = await import('../../server/colado.ts');
  const iniciadas = analisesColadas.iniciadas;
  const interrompidas = analisesColadas.interrompidas;
  // A ocupa a vez; B chega e espera na fila atrás dele.
  const a = post('revisar/html', { html: coladoGrande });
  await ate(() => analisesColadas.emAndamento === 1, 'a primeira análise não começou');
  const b = request(new URL('/api/revisar/html', app.url), {
    method: 'POST',
    headers: { 'x-tira-linhas': token, 'content-type': 'application/json' },
  });
  b.on('error', () => {});
  b.end(JSON.stringify({ html: coladoGrande }));
  try {
    await ate(() => analisesColadas.naFila === 1, 'a segunda análise não chegou à fila');
    assert.equal(analisesColadas.emAndamento, 1, 'só a primeira roda');
  } finally {
    b.destroy();
  }
  assert.equal((await a).status, 200);
  // Chega a vez de B: como foi parado, sai da fila sem abrir thread.
  await ate(() => analisesColadas.naFila === 0 && analisesColadas.emAndamento === 0, 'a fila não andou');
  assert.equal(analisesColadas.iniciadas, iniciadas + 1, 'B não abriu thread');
  assert.equal(analisesColadas.interrompidas, interrompidas, 'nenhuma thread foi encerrada: B nem começou');
  const depois = await post('revisar/html', { html: '<!doctype html><html><body><img src="x.png"></body></html>' });
  assert.equal(depois.status, 200);
  assert.ok(depois.corpo.achados.length > 2);
  assert.equal(analisesColadas.iniciadas, iniciadas + 2);
});

/* Casos achados pela revisão adversarial */
test('adversarial: abrir uma pasta não executa filtro do Git dela', async () => {
  const d = path.join(tmp, 'git-hostil');
  await mkdir(d);
  const g = (...a: string[]) => execFileSync('git', ['-C', d, ...a], { stdio: 'ignore' });
  g('init');
  await writeFile(path.join(d, 'index.html'), '<p>a</p>');
  g('add', '.');
  await writeFile(path.join(d, '.gitattributes'), '*.html filter=x');
  g('config', 'filter.x.clean', 'echo EXECUTADO > PROVA.txt; cat');
  await writeFile(path.join(d, 'index.html'), '<p>bb</p>');
  const r = await post('revisar/pasta', { pasta: d });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.git, true);
  assert.deepEqual(r.corpo.gitMudados, ['index.html'], 'lista lida do índice, sem rodar o git');
  assert.ok(!(await readdir(d)).includes('PROVA.txt'));
});

test('adversarial: nome curto do Windows e atalho interno não abrem oculto', async (t) => {
  const d = path.join(tmp, 'curto');
  await mkdir(path.join(d, '.git'), { recursive: true });
  await writeFile(path.join(d, '.env'), 'SEGREDO');
  await writeFile(path.join(d, '.git', 'config'), '[core]');
  for (const n of ['ENV~1', 'GIT~1/config']) await assert.rejects(caminhoSeguro(d, n));
  try {
    await symlink(path.join(d, '.git'), path.join(d, 'atalho'), 'junction');
  } catch {
    t.diagnostic('sem permissão para criar atalho');
    return;
  }
  await assert.rejects(caminhoSeguro(d, 'atalho/config'));
});

test('adversarial: correções ao mesmo tempo, só uma vale por leitura e nada se perde', async () => {
  const d = path.join(tmp, 'corrida');
  await mkdir(d);
  await writeFile(path.join(d, 'a.html'), '<img src="1.png"><img src="2.png"><img src="3.png"><img src="4.png">');
  const r = (await post('revisar/pasta', { pasta: d })).corpo;
  const ids = r.achados.filter((a: Achado) => a.regra === 'img-sem-alt').map((a: Achado) => a.id);
  const rs = await Promise.all(
    ids.map((id: string) => post('correcao/aplicar', { sessao: r.sessao, id, texto: 'foto', autorizo: true })),
  );
  const feitas = rs.filter((x) => x.status === 200).length;
  assert.ok(
    rs.every((x) => [200, 404, 409].includes(x.status)),
    rs.map((x) => x.status).join(),
  );
  assert.equal((await readFile(path.join(d, 'a.html'), 'utf8')).split('alt="foto"').length - 1, feitas);
});

test('adversarial: arquivo estranho na pasta de projetos não derruba a lista', async () => {
  const pasta = path.join(tmp, 'dados', 'projetos');
  await mkdir(pasta, { recursive: true });
  for (const n of ['aaaa', 'bbbb']) await writeFile(path.join(pasta, `${n}.json`), '{}');
  assert.equal((await pedir('GET', '/api/projetos')).status, 200);
});

test('lixeira: dá para trazer o projeto de volta', async () => {
  await pedir('PUT', '/api/projetos/p-volta', { ...projeto(), id: 'p-volta' });
  await pedir('DELETE', '/api/projetos/p-volta');
  assert.equal((await pedir('GET', '/api/projetos/p-volta')).status, 404);
  assert.equal((await post('projetos/restaurar', { id: 'p-volta' })).status, 200);
  assert.equal((await pedir('GET', '/api/projetos/p-volta')).corpo.nome, 'Padaria');
  assert.equal((await post('projetos/restaurar', { id: 'p-volta' })).status, 404);
});

const naLixeira = async () =>
  (await pedir('GET', '/api/lixeira')).corpo as { item: string; id: string; nome: string; excluidoEm: string }[];

test('lixeira: lista com data, restaura idêntico e apaga de vez só com confirmação', async () => {
  await pedir('PUT', '/api/projetos/p-lista', { ...projeto(), id: 'p-lista' });
  const pasta = path.join(tmp, 'dados');
  const antes = await readFile(path.join(pasta, 'projetos', 'p-lista.json'));
  await pedir('DELETE', '/api/projetos/p-lista');
  const x = (await naLixeira()).find((i) => i.id === 'p-lista')!;
  assert.equal(x.nome, 'Padaria');
  assert.ok(Math.abs(Date.parse(x.excluidoEm) - Date.now()) < 60_000);
  assert.equal((await post('lixeira/restaurar', { item: x.item })).status, 200);
  assert.deepEqual(await readFile(path.join(pasta, 'projetos', 'p-lista.json')), antes, 'volta byte a byte');
  assert.equal((await post('lixeira/restaurar', { item: x.item })).status, 404);

  await pedir('DELETE', '/api/projetos/p-lista');
  const y = (await naLixeira()).find((i) => i.id === 'p-lista')!;
  assert.equal((await post('lixeira/apagar', { item: y.item })).status, 400, 'sem confirmação');
  assert.equal((await post('lixeira/apagar', { item: y.item, confirmo: 'sim' })).status, 400);
  assert.ok((await readdir(path.join(pasta, 'lixeira'))).includes(`${y.item}.json`));
  assert.equal((await post('lixeira/apagar', { item: y.item, confirmo: true })).status, 200);
  assert.ok(!(await readdir(path.join(pasta, 'lixeira'))).includes(`${y.item}.json`));
  assert.equal((await post('lixeira/apagar', { item: y.item, confirmo: true })).status, 404);
});

test('lixeira: item fora do padrão é recusado e não sai da pasta', async () => {
  for (const item of ['../projetos/p-lista', 'p-lista-1', 'p-lista-abc', '..\\x-1234567890123', 'P-1234567890123'])
    for (const rota of ['lixeira/restaurar', 'lixeira/apagar'])
      assert.equal((await post(rota, { item, confirmo: true })).status, 400, `${rota} ${item}`);
});

test('lixeira: restaurar não passa por cima de projeto com o mesmo identificador', async () => {
  await pedir('PUT', '/api/projetos/p-dupla', { ...projeto(), id: 'p-dupla' });
  await pedir('DELETE', '/api/projetos/p-dupla');
  await pedir('PUT', '/api/projetos/p-dupla', { ...projeto(), id: 'p-dupla', nome: 'Outro' });
  const x = (await naLixeira()).find((i) => i.id === 'p-dupla')!;
  assert.equal((await post('lixeira/restaurar', { item: x.item })).status, 409);
  assert.equal((await pedir('GET', '/api/projetos/p-dupla')).corpo.nome, 'Outro');
});

test('imagens: envio guarda só no disco local, entra na prévia e no ZIP com créditos', async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 1, 2, 3]);
  const r = await post('imagens', { nome: 'forno.png', dados: png.toString('base64') });
  assert.equal(r.status, 200);
  assert.match(r.corpo.arquivo, /^[a-f0-9]{32}\.png$/);
  assert.deepEqual(await readFile(path.join(tmp, 'dados', 'imagens', r.corpo.arquivo)), png);
  // Mesmo conteúdo, mesmo arquivo.
  const deNovo = await post('imagens', { nome: 'outro.png', dados: png.toString('base64') });
  assert.equal(deNovo.corpo.arquivo, r.corpo.arquivo);

  const p = projeto();
  p.imagens = [
    {
      id: 'img-forno',
      arquivo: r.corpo.arquivo,
      tipo: 'png',
      nome: 'forno.png',
      alt: 'Forno aceso',
      decorativa: false,
      licenca: '',
      lugar: 'oferta-1',
    },
  ];
  const pv = (await post('previa', { projeto: p })).corpo;
  const pg = await pedir('GET', 'oferta-1.html', undefined, {}, pv.base);
  assert.ok(pg.corpo.includes(`imagens/${r.corpo.arquivo}`));
  assert.deepEqual((await pedir('GET', `imagens/${r.corpo.arquivo}`, undefined, {}, pv.base)).bruto, png);
  assert.equal((await pedir('GET', 'imagens/../projetos/p-teste.json', undefined, {}, pv.base)).status, 404);

  const z = unzipSync(new Uint8Array((await post('exportar', { projeto: p })).bruto));
  assert.deepEqual(Buffer.from(z[`imagens/${r.corpo.arquivo}`]!), png);
  const creditos = new TextDecoder().decode(z['CREDITOS-IMAGENS.md']);
  assert.match(creditos, /forno\.png/);
  assert.match(creditos, /NÃO INFORMADA/);
});

test('imagens: recusa tipo falso, SVG com script e envio corrompido', async () => {
  const b64 = (t: string) => Buffer.from(t).toString('base64');
  const falso = await post('imagens', { nome: 'foto.png', dados: b64('<html>não é imagem</html>') });
  assert.equal(falso.status, 415);
  assert.match(falso.corpo.erro, /não é uma imagem/);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 1]).toString('base64');
  const jpgComoPng = await post('imagens', { nome: 'foto.png', dados: jpg });
  assert.equal(jpgComoPng.status, 415);
  const script = await post('imagens', { nome: 'a.svg', dados: b64('<svg><script>alert(1)</script></svg>') });
  assert.equal(script.status, 415);
  assert.match(script.corpo.erro, /SVG não é aceito/);
  assert.equal((await post('imagens', { nome: 'a.png', dados: '%%%' })).status, 400);
  assert.equal((await post('imagens', { nome: 'a.png' })).status, 400);
  const guardadas = await readdir(path.join(tmp, 'dados', 'imagens'));
  assert.ok(
    guardadas.every((n) => n.endsWith('.png')),
    'nada recusado foi gravado',
  );
});

test('sessões: sai a menos usada, quem tem correção feita sai por último, e o orçamento de memória vale', async () => {
  const { apararSessoes, pesoSessao } = await import('../../server/app.ts');
  const achado = (evidencia: string) =>
    ({ titulo: 't', evidencia, impacto: '', recomendacao: '', arquivo: 'a.html' }) as unknown as Achado;
  const sessao = (feitas = 0, evidencia = 'x') => ({
    raiz: 'r',
    achados: [achado(evidencia)],
    feitas: [...Array(feitas)].map(() => ({}) as never),
  });
  const m = new Map([
    ['com-desfazer', sessao(1)],
    ['b', sessao()],
    ['c', sessao()],
    ['atual', sessao()],
  ]);
  apararSessoes(m, 'atual', 2);
  assert.deepEqual([...m.keys()], ['com-desfazer', 'atual']);
  // Orçamento: duas sessões de ~2 MB não cabem em 3 MB; a mais antiga sai, a em uso fica.
  const mega = 'x'.repeat(1024 * 1024);
  assert.ok(pesoSessao(sessao(0, mega)) > 2 * 1024 * 1024);
  const b = new Map([
    ['velha', sessao(0, mega)],
    ['nova', sessao(0, mega)],
    ['atual', sessao()],
  ]);
  apararSessoes(b, 'atual', 20, 3 * 1024 * 1024);
  assert.deepEqual([...b.keys()], ['nova', 'atual']);
});

test('sessões pela API: usar uma sessão a mantém viva quando chegam outras 20', async () => {
  const abrir = async () => (await post('revisar/pasta', { pasta: site })).corpo.sessao as string;
  const a = await abrir();
  const outras: string[] = [];
  for (let i = 0; i < 20; i++) {
    outras.push(await abrir());
    if (i === 9) assert.equal((await post('revisar/de-novo', { sessao: a })).status, 200);
  }
  assert.equal((await post('revisar/de-novo', { sessao: a })).status, 200, 'a usada continua');
  const saiu = await post('revisar/de-novo', { sessao: outras[0] });
  assert.equal(saiu.status, 404, 'a menos usada saiu');
  assert.match(JSON.stringify(saiu.corpo), /A sessão de revisão terminou/);
});
