import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { abrirPasta, INTERROMPIDA, revisarPasta, type Sessao } from '../../server/pasta.ts';
import { MAX_POR_REGRA, MAX_TOTAL } from '../../src/audit/estatico.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-pasta-'));
after(() => rm(tmp, { recursive: true, force: true }));
const sessao = (raiz: string): Sessao => ({ raiz, achados: [], feitas: [] });

async function site(nome: string, arquivos: Record<string, string | Buffer>) {
  const d = path.join(tmp, nome);
  for (const [n, t] of Object.entries(arquivos)) {
    await mkdir(path.dirname(path.join(d, n)), { recursive: true });
    await writeFile(path.join(d, n), t);
  }
  return d;
}

test('pasta: parar antes ou no meio da leitura interrompe sem criar resultado', async () => {
  const d = await site('parar', Object.fromEntries([...Array(20)].map((_, i) => [`p${i}.html`, '<img src="x">'])));
  const antes = new AbortController();
  antes.abort();
  await assert.rejects(revisarPasta(sessao(d), { sinal: antes.signal }), { message: INTERROMPIDA });
  // Para depois de algumas consultas ao relógio, como quando a pessoa clica em Parar durante a leitura.
  const meio = new AbortController();
  let n = 0;
  const s = sessao(d);
  await assert.rejects(
    revisarPasta(s, {
      sinal: meio.signal,
      agora: () => {
        if (++n === 5) meio.abort();
        return 0;
      },
    }),
    { message: INTERROMPIDA },
  );
  assert.deepEqual(s.achados, [], 'nada da revisão parada fica na sessão');
});

test('pasta: orçamento de bytes e de tempo leem o que cabe e avisam o resto', async () => {
  const d = await site('orcamento', {
    'index.html': '<p>a</p>'.repeat(100),
    'a/b.html': '<p>b</p>'.repeat(100),
    'a/c.css': 'p{color:red}'.repeat(100),
  });
  const r = await revisarPasta(sessao(d), { orcamento: 1000 });
  assert.deepEqual(r.paginas, ['index.html'], 'a página da raiz vem primeiro');
  assert.match(r.limites.join('\n'), /2 arquivo\(s\) não foram lidos para não passar de/);
  let t = 0;
  const lento = await revisarPasta(sessao(d), { tempoMs: 25, agora: () => (t += 10) });
  assert.match(lento.limites.join('\n'), /tempo de leitura acabou/);
});

test('pasta: com mais de 300 arquivos, o index.html da raiz é lido', async () => {
  const muitos = Object.fromEntries([...Array(320)].map((_, i) => [`a/${String(i).padStart(3, '0')}.css`, 'p{}']));
  const d = await site('muitos', { ...muitos, 'index.html': '<p>oi</p>' });
  const r = await revisarPasta(sessao(d));
  assert.deepEqual(r.paginas, ['index.html']);
  assert.match(r.limites.join('\n'), /Só os primeiros 300 de 321/);
});

test('pasta: árvore funda demais é cortada com aviso', async () => {
  const fundo = `${[...Array(45)].map((_, i) => `n${i}`).join('/')}/x.html`;
  const d = await site('fundo', { 'index.html': '<p>a</p>', [fundo]: '<img src="x">' });
  const r = await revisarPasta(sessao(d));
  assert.deepEqual(r.paginas, ['index.html']);
  assert.match(r.limites.join('\n'), /fundo demais/);
});

test('pasta: arquivo fora do UTF-8 é revisado, mas sem correção automática', async () => {
  const latin1 = Buffer.from('<!doctype html><html lang="pt"><title>Açaí</title><img src="a.png"></html>', 'latin1');
  const d = await site('latin1', { 'index.html': latin1, 'ok.html': '<!doctype html><img src="b.png">' });
  const r = await revisarPasta(sessao(d));
  const img = (f: string) => r.achados.find((a) => a.regra === 'img-sem-alt' && a.arquivo === f);
  assert.ok(img('index.html') && !img('index.html')!.correcao);
  assert.ok(img('ok.html')?.correcao, 'arquivo em UTF-8 continua com correção');
  assert.match(r.limites.join('\n'), /não estão em UTF-8/);
});

test('pasta: junção não é seguida e aparece no aviso', async (t) => {
  const fora = await site('fora-da-raiz', { 'segredo.html': '<img src="x">' });
  const d = await site('com-juncao', { 'index.html': '<p>a</p>' });
  try {
    await symlink(fora, path.join(d, 'atalho'), 'junction');
  } catch {
    t.diagnostic('sem permissão para criar junção');
    return;
  }
  const r = await revisarPasta(sessao(d));
  assert.deepEqual(r.paginas, ['index.html']);
  assert.match(r.limites.join('\n'), /1 atalho\(s\) ou junção\(ões\) não foram seguidos/);
});

test('pasta: milhares de casos da mesma regra viram 50 achados e um resumo, com a linha certa', async () => {
  const linhas = [...Array(400)].map((_, i) => `<img src="${i}.png">`).join('\n');
  const d = await site('repetido', { 'index.html': `<!doctype html><html lang="pt"><title>t</title>\n${linhas}` });
  const r = await revisarPasta(sessao(d));
  const imgs = r.achados.filter((a) => a.regra === 'img-sem-alt');
  assert.equal(imgs.length, MAX_POR_REGRA + 1);
  assert.equal(imgs.filter((a) => a.linha !== null).length, MAX_POR_REGRA);
  assert.deepEqual(
    imgs
      .map((a) => a.linha)
      .filter((l) => l !== null)
      .sort((a, b) => a! - b!)
      .slice(0, 3),
    [2, 3, 4],
  );
  assert.match(imgs.find((a) => a.linha === null)!.evidencia, /Mais 350 ocorrência/);
});

const BLOCO = '<section><h2>Item</h2><p>Texto do item.</p><img src="x.png"><a href="#">ver</a></section>\n';
const grande = `<!doctype html><html lang="pt"><title>t</title><main>${BLOCO.repeat(5000)}</main></html>`;

/** Maior intervalo entre ticks de um relógio de 5 ms enquanto `f` roda: mede quanto o servidor fica parado. */
async function maiorParada(f: () => Promise<unknown>): Promise<{ parada: number; total: number }> {
  let ultimo = performance.now();
  let parada = 0;
  const relogio = setInterval(() => {
    const agora = performance.now();
    parada = Math.max(parada, agora - ultimo);
    ultimo = agora;
  }, 5);
  const inicio = performance.now();
  try {
    await f().catch(() => undefined);
  } finally {
    clearInterval(relogio);
  }
  return { parada, total: performance.now() - inicio };
}

test('pasta: durante a análise o servidor continua respondendo e Parar age logo', async () => {
  const d = await site('grande', Object.fromEntries([...Array(16)].map((_, i) => [`p${i}.html`, grande])));
  const { parada, total } = await maiorParada(() => revisarPasta(sessao(d)));
  // Antes, a análise inteira bloqueava de uma vez (a parada era quase o total).
  assert.ok(parada < total / 3, `parado por ${Math.round(parada)} ms de ${Math.round(total)} ms`);
  const c = new AbortController();
  const s = sessao(d);
  let pedido = 0;
  setTimeout(() => {
    pedido = performance.now();
    c.abort();
  }, total / 4);
  await assert.rejects(revisarPasta(s, { sinal: c.signal }), { message: INTERROMPIDA });
  const resposta = performance.now() - pedido;
  // Parar é conferido a cada arquivo: responde em cerca de um arquivo, não no resto da revisão (3/4 do total).
  assert.ok(resposta < Math.min(1000, total / 3), `Parar levou ${Math.round(resposta)} ms de ${Math.round(total)} ms`);
  assert.deepEqual(s.achados, [], 'revisão parada não grava na sessão');
});

test('pasta: revisão antiga da mesma sessão não grava por cima da mais nova', async () => {
  const arquivos: Record<string, string> = { 'index.html': '<!doctype html><html lang="pt"><title>t</title></html>' };
  for (let i = 0; i < 30; i++) arquivos[`p${i}.html`] = grande;
  const d = await site('duas-vezes', arquivos);
  const s = sessao(d);
  const antiga = revisarPasta(s);
  // Espera a antiga terminar a leitura e começar a análise.
  while (!s.vez) await new Promise((ok) => setImmediate(ok));
  // A pasta muda: a revisão nova lê só a página nova e termina antes da antiga.
  await Promise.all([
    ...[...Array(30)].map((_, i) => rm(path.join(d, `p${i}.html`))),
    writeFile(path.join(d, 'index.html'), '<!doctype html><html lang="pt"><title>t</title><img src="novo.png"></html>'),
  ]);
  let antigaTerminou = false;
  void antiga.then(() => {
    antigaTerminou = true;
  });
  const nova = await revisarPasta(s);
  assert.ok(!antigaTerminou, 'a antiga ainda roda quando a nova termina: é o caso que o teste quer');
  await antiga;
  assert.ok(nova.achados.some((a) => a.evidencia.includes('novo.png')));
  assert.deepEqual(s.achados, nova.achados, 'a sessão guarda o resultado da revisão mais nova');
});

test('pasta: muitos achados em muitos arquivos são limitados no total, com aviso e resumo por regra', async () => {
  const d = await site('limite', Object.fromEntries([...Array(30)].map((_, i) => [`p${i}.html`, grande])));
  const s = sessao(d);
  const r = await revisarPasta(s);
  const resumos = r.achados.filter((a) => a.id.endsWith('-resumo-total'));
  assert.ok(r.achados.length - resumos.length <= MAX_TOTAL, `${r.achados.length} achados`);
  assert.ok(resumos.length > 0);
  assert.match(r.limites.join('\n'), /Foram listados \d+ de \d+ achados; o resto aparece resumido por regra/);
  assert.equal(s.achados.length, r.achados.length, 'a sessão guarda a mesma lista limitada');
});

test('pasta: caminho de rede é recusado antes de qualquer acesso, e pasta local continua abrindo', async () => {
  // Só endereço de loopback: mesmo sem a correção, nada sai da máquina.
  const caminhos = [
    String.raw`\\127.0.0.1\tl-inexistente`,
    '//127.0.0.1/tl-inexistente',
    String.raw`\\?\UNC\127.0.0.1\tl-inexistente`,
    String.raw` "\\127.0.0.1\x" `,
  ];
  for (const c of caminhos) {
    await assert.rejects(abrirPasta(c), { message: /pasta na rede/, status: 400 }, c);
  }
  const d = await site('local-ok', { 'index.html': '<!doctype html><html lang="pt"><title>t</title></html>' });
  assert.equal(await abrirPasta(d), d);
});
