import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type ArquivoLido,
  limitarTotal,
  MAX_POR_REGRA,
  revisarArquivos,
  revisarArquivosAosPoucos,
} from '../../src/audit/estatico.ts';

/** Página com `n` imagens sem alt e `n` links falsos: duas regras, muitas ocorrências. */
const pagina = (caminho: string, n: number): ArquivoLido => {
  const corpo = [...Array(n)].map((_, i) => `<img src="${i}.png"><a href="#">ver ${i}</a>`).join('\n');
  const texto = `<!doctype html><html lang="pt"><title>t</title><main>\n${corpo}\n</main></html>`;
  return { caminho, texto, hash: caminho };
};

test('revisão aos poucos: mesmo resultado, na mesma ordem, e uma pausa por arquivo', async () => {
  const css = { caminho: 'e.css', texto: 'a{outline:none}', hash: 'c' };
  const arquivos = [pagina('a.html', 5), pagina('b.html', 3), css];
  let pausas = 0;
  const aos = await revisarArquivosAosPoucos(arquivos, new Set(['a.html', 'b.html']), async () => {
    pausas++;
  });
  assert.deepEqual(
    aos.map((a) => a.id),
    revisarArquivos(arquivos, new Set(['a.html', 'b.html'])).map((a) => a.id),
  );
  assert.equal(pausas, 3);
});

test('revisão aos poucos: erro na pausa para tudo antes do próximo arquivo', async () => {
  const arquivos = [pagina('a.html', 1), pagina('b.html', 1), pagina('c.html', 1)];
  let n = 0;
  await assert.rejects(
    revisarArquivosAosPoucos(arquivos, new Set(), async () => {
      if (++n === 2) throw new Error('parou');
    }),
    /parou/,
  );
  assert.equal(n, 2);
});

test('limite total: sem corte, a lista sai igual, com os resumos por arquivo', () => {
  const lista = revisarArquivos([pagina('a.html', MAX_POR_REGRA + 10)], new Set(['a.html']));
  const r = limitarTotal(lista);
  assert.equal(r.resumidas, 0);
  assert.deepEqual(r.achados, lista);
  // Cada resumo por arquivo esconde 10 (60 - 50) ocorrências da sua regra.
  const resumosPorArquivo = lista.filter((a) => a.id.includes('-mais-')).length;
  assert.ok(resumosPorArquivo > 0);
  assert.equal(r.ocorrencias, lista.length - resumosPorArquivo + 10 * resumosPorArquivo);
});

test('limite total: corta por regra e no geral, do mais grave para o menos grave, e resume o resto', () => {
  const arquivos = [...Array(6)].map((_, i) => pagina(`p${i}.html`, 60));
  const lista = revisarArquivos(arquivos, new Set(arquivos.map((a) => a.caminho)));
  const r = limitarTotal(lista, 150, 100);
  const comuns = r.achados.filter((a) => !a.id.endsWith('-resumo-total'));
  assert.equal(comuns.length, 150, 'total respeitado');
  assert.equal(r.listados, 150);
  for (const regra of new Set(comuns.map((a) => a.regra)))
    assert.ok(comuns.filter((a) => a.regra === regra).length <= 100, regra);
  // Nenhum resumo por arquivo sobra numa regra que teve corte.
  assert.ok(!comuns.some((a) => a.id.includes('-mais-')));
  const resumos = r.achados.filter((a) => a.id.endsWith('-resumo-total'));
  assert.ok(resumos.length >= 1);
  assert.ok(resumos.every((a) => !a.correcao && a.linha === null));
  assert.deepEqual(r.achados.slice(-resumos.length), resumos, 'resumos no fim');
  // Nada se perde na conta: listados + resumidas = todas as ocorrências.
  assert.equal(r.listados + r.resumidas, r.ocorrencias);
  const porArquivo = lista.filter((a) => a.id.includes('-mais-')).length;
  assert.equal(r.ocorrencias, lista.length - porArquivo + 10 * porArquivo);
  assert.match(resumos[0]!.evidencia, /^Mais \d+ ocorrência\(s\) em \d+ arquivo\(s\) não foram listadas: p\d\.html/);
  // O mais grave fica: a ordem da lista original é mantida.
  const pos = (a: (typeof lista)[number]) => lista.indexOf(a);
  assert.ok(comuns.every((a, i) => i === 0 || pos(comuns[i - 1]!) < pos(a)));
});
