import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { INTERROMPIDA, revisarPasta } from '../../server/pasta.ts';
import { MAX_POR_REGRA } from '../../src/audit/estatico.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-pasta-'));
after(() => rm(tmp, { recursive: true, force: true }));
const sessao = (raiz: string) => ({ raiz, achados: [], feitas: [] });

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
