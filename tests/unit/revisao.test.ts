import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { aplicarTrocas, diferenca, revisarArquivos } from '../../src/audit/estatico.ts';
import { juntar, lerRelatorio, type Relatorio, relatorioMarkdown } from '../../src/audit/navegador.ts';

const raiz = path.resolve(import.meta.dirname, '../fixtures/site-com-problemas');
const arq = (caminho: string, texto?: string) => {
  const t = texto ?? readFileSync(path.join(raiz, caminho), 'utf8');
  return { caminho, texto: t, hash: 'h' };
};
const nomes = new Set(['index.html', 'contato.html', 'estilo.css', 'foto.png']);
const rever = (html: string) => revisarArquivos([arq('a.html', html)], new Set(['a.html']));
const regras = (html: string) => rever(html).map((a) => a.regra);

test('site com problemas: acha o que se espera, com evidência', () => {
  const l = revisarArquivos([arq('index.html'), arq('contato.html'), arq('estilo.css')], nomes);
  const r = new Set(l.map((a) => a.regra));
  for (const x of [
    'idioma-ausente',
    'titulo-ausente',
    'zoom-bloqueado',
    'img-sem-alt',
    'campo-sem-rotulo',
    'controle-sem-nome',
    'tabindex-positivo',
    'clique-sem-teclado',
    'destino-ausente',
    'titulo-pulado',
    'main-ausente',
    'texto-falso',
    'link-generico',
    'link-falso',
    'foco-apagado',
    'largura-fixa',
    'letra-pequena',
    'viewport-ausente',
  ])
    assert.ok(r.has(x), x);
  for (const a of l)
    for (const k of ['evidencia', 'impacto', 'recomendacao', 'confianca', 'situacao'] as const) assert.ok(a[k]);
  assert.equal(l[0]!.prioridade, 'imprescindivel');
  assert.equal(l.find((a) => a.regra === 'img-sem-alt')!.linha, 11);
});

test('página correta não recebe achado', () => {
  const ok = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ok</title></head><body><main><h1>Ok</h1><h2>Parte</h2><label for="n">Nome</label><input id="n"><button>Enviar</button><svg><title>x</title></svg></main></body></html>`;
  assert.deepEqual(regras(ok), []);
});

test('trecho de HTML não recebe regras de página inteira', () => {
  assert.deepEqual(regras('<p>Olá</p>'), []);
});

test('toda correção muda só o trecho, some ao rever e preserva o resto', () => {
  const l = revisarArquivos([arq('index.html'), arq('contato.html'), arq('estilo.css')], nomes);
  const com = l.filter((a) => a.correcao);
  assert.ok(com.length >= 9);
  for (const a of com) {
    const o = arq(a.arquivo);
    const novo = aplicarTrocas(o.texto, a.correcao!, 'Texto "bom" <b>');
    assert.notEqual(novo, o.texto);
    assert.ok(!novo.includes('{{texto}}') && !novo.includes('<b>'));
    const d = diferenca(o.texto, novo);
    assert.ok(d.filter((x) => x.tipo === 'sai').length <= 1);
    assert.ok(a.arquivo !== 'index.html' || novo.includes('comentário que precisa ser preservado: ação'));
    const todos = [arq('index.html'), arq('contato.html'), arq('estilo.css')].map((x) =>
      x.caminho === a.arquivo ? { ...x, texto: novo } : x,
    );
    const antes = l.filter((x) => x.regra === a.regra).length;
    const depois = revisarArquivos(todos, nomes).filter((x) => x.regra === a.regra);
    if (a.regra === 'foco-apagado') assert.ok(novo.includes(':focus-visible { outline: 2px'));
    else assert.equal(depois.length, antes - 1, a.regra);
  }
});

test('posições certas com CRLF, acentos e BOM', () => {
  for (const pre of ['', '\ufeff']) {
    const s = `${pre}<!doctype html>\r\n<html lang="pt">\r\n<head><title>é</title><meta name="viewport" content="width=device-width"></head>\r\n<body><main><h1>Ação 😀</h1>\r\n<img src="a.html"></main></body></html>`;
    const a = rever(s).find((x) => x.regra === 'img-sem-alt')!;
    assert.equal(a.linha, 5);
    const n = aplicarTrocas(s, a.correcao!, 'Foto');
    assert.equal(n, s.replace('<img ', '<img alt="Foto" '));
  }
});

test('correção é recusada se o trecho mudou', () => {
  const a = rever(
    '<!doctype html><html lang="p"><head><title>a</title><meta name="viewport" content="width=device-width, user-scalable=no"></head><body><main><h1>x</h1></main></body></html>',
  ).find((x) => x.regra === 'zoom-bloqueado')!;
  assert.throws(() => aplicarTrocas('outro texto', a.correcao!), /mudou/);
});

test('CSS: foco com substituto não é acusado; seletor alheio é avisado no alcance', () => {
  const css = (t: string) => revisarArquivos([arq('a.css', t)], new Set(['a.css']));
  assert.ok(!css('a:focus{outline:none;box-shadow:0 0 0 3px blue}').some((x) => x.regra === 'foco-apagado'));
  assert.ok(!css('a:focus:not(:focus-visible){outline:none}').some((x) => x.regra === 'foco-apagado'));
  const a = css('a:focus{outline:none}').find((x) => x.regra === 'foco-apagado')!;
  assert.equal(a.correcao!.risco, 'medio');
  assert.ok(a.correcao!.alcance.includes('todos os elementos'));
  assert.ok(!css('.x{width:900px;max-width:100%}').some((x) => x.regra === 'largura-fixa'));
  assert.ok(!css('@media (min-width:1000px){.x{width:900px}}').some((x) => x.regra === 'largura-fixa'));
});

test('CSS dentro da página: posição certa', () => {
  const s =
    '<!doctype html><html lang="p"><head><title>a</title><meta name="viewport" content="width=device-width"><style>\na:focus{outline:0}\n</style></head><body><main><h1>x</h1></main></body></html>';
  const a = rever(s).find((x) => x.regra === 'foco-apagado')!;
  assert.equal(a.linha, 2);
  assert.ok(aplicarTrocas(s, a.correcao!).includes('a:focus{outline:0}\na:focus-visible { outline'));
});

test('arquivo com bytes inválidos não recebe correção automática', () => {
  assert.ok(
    rever('<!doctype html><html><head></head><body><img src="a.html">\ufffd</body></html>').every((a) => !a.correcao),
  );
});

const rel = (m: Partial<Relatorio> = {}): Relatorio => ({
  largura: { largura: 375, total: 375, culpados: [] },
  alvos: [],
  foco: { semFoco: [], total: 1, testado: true },
  linhas: [],
  axe: null,
  falhaAxe: '',
  erros: [],
  bloqueados: [],
  ...m,
});

test('medição: rolagem lateral em duas larguras vira um achado', () => {
  const m = rel({ largura: { largura: 375, total: 1100, culpados: ['div.faixa'] } });
  const j = juntar([...lerRelatorio(m, 'a.html', 375), ...lerRelatorio(m, 'a.html', 768)]);
  assert.equal(j.length, 1);
  assert.ok(j[0]!.evidencia.startsWith('Em 375, 768px'));
  assert.equal(j[0]!.situacao, 'confirmado');
});

test('medição: dúvida do axe vira hipótese, não confirmado', () => {
  const v = { id: 'color-contrast', impacto: 'serious', ajuda: 'x', tags: [], nos: [], quantos: 1 };
  const l = lerRelatorio(rel({ axe: { violacoes: [], duvidas: [v], versao: '4' } }), 'a.html', 375);
  assert.equal(l[0]!.situacao, 'hipotese');
});

test('relatório declara limites', () => {
  const t = relatorioMarkdown([], 'x', ['JSX não lido'], 'hoje');
  assert.ok(t.includes('não prova que o site é acessível') && t.includes('JSX não lido'));
});

/* Casos achados pela revisão adversarial */
const css = (t: string) => revisarArquivos([arq('a.css', t)], new Set(['a.css']));
const foco = (t: string) => css(t).find((x) => x.regra === 'foco-apagado');

test('adversarial: correção não estraga tag nem seletor', () => {
  assert.equal(rever('<image src=a.png>').find((a) => a.regra === 'img-sem-alt')?.correcao, undefined);
  for (const t of [':is(a, button):focus{outline:none}', '.f:focus-within{outline:none}', 'a:has(b):focus{outline:0}'])
    assert.equal(foco(t)?.correcao, undefined, t);
  assert.equal(foco('a:not(:focus-visible){outline:none}'), undefined);
  const t = 'a[title="x,y"]:focus{outline:none}';
  assert.ok(aplicarTrocas(t, foco(t)!.correcao!).includes('a[title="x,y"]:focus-visible {'));
  const h = '<button aria-label=""></button>';
  const c = rever(h).find((a) => a.regra === 'controle-sem-nome')!.correcao!;
  assert.equal(aplicarTrocas(h, c, 'Abrir'), '<button aria-label="Abrir"></button>');
});

test('adversarial: foco apagado de outras formas é visto', () => {
  for (const t of [
    'button:focus{outline:none;border:none;background:none}',
    'a:focus{outline-width:0}',
    'a:focus{outline-style:none}',
  ])
    assert.ok(foco(t), t);
});

test('adversarial: BOM, media, base e nomes codificados não dão falso aviso', () => {
  const pg = `\uFEFF<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Oi</title></head><body><img src="a.png"></body></html>`;
  assert.ok(!regras(pg).includes('titulo-ausente'));
  const img = rever(pg).find((a) => a.regra === 'img-sem-alt')!.correcao!;
  assert.equal(aplicarTrocas(pg, img, 'X'), pg.replace('<img', '<img alt="X"'));
  for (const t of [
    '@media (900px <= width){.x{width:800px}}',
    '@media print{.x{width:800px}}',
    '@media (min-width:900px){@supports (display:grid){.x{width:800px}}}',
  ])
    assert.ok(!css(t).some((a) => a.regra === 'largura-fixa'), t);
  assert.ok(!regras('<b id=x><p>oi</b> tudo</p>').includes('id-repetido'));
  assert.ok(!regras('<base href="/x/"><a href="nada.html">Nada</a>').includes('destino-ausente'));
  const l = revisarArquivos([arq('a.html', '<a href="a%23b.html">B</a>')], new Set(['a.html', 'a#b.html']));
  assert.ok(!l.some((a) => a.regra === 'destino-ausente'));
});

test('adversarial: página em outro conjunto de letras não recebe texto novo', () => {
  const a = rever('<meta charset="iso-8859-1"><img src="a.png">').find((x) => x.regra === 'img-sem-alt')!;
  assert.equal(a.correcao, undefined);
});
