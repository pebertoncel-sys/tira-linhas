import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  avisosDaImagem,
  conferirImagem,
  creditosDasImagens,
  imagemOk,
  problemaNoSvg,
  tipoPeloConteudo,
} from '../../src/core/imagens.ts';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { proporDirecoes } from '../../src/core/direcoes.ts';
import { gerarArquivos } from '../../src/core/paginas.ts';
import { conferirProjeto, escolherDirecao, novoProjeto } from '../../src/core/projeto.ts';
import type { Imagem } from '../../src/core/tipos.ts';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
const WEBP = new Uint8Array([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBPVP8 ')]);
const svg = (corpo: string) => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg">${corpo}</svg>`);
const img = (m: Partial<Imagem> = {}): Imagem => ({
  id: 'img-1',
  arquivo: `${'a'.repeat(32)}.png`,
  tipo: 'png',
  nome: 'foto.png',
  alt: 'Pão saindo do forno',
  decorativa: false,
  licenca: 'Foto própria',
  lugar: 'abertura',
  ...m,
});

test('imagens: reconhece o tipo pelo conteúdo', () => {
  assert.equal(tipoPeloConteudo(PNG), 'png');
  assert.equal(tipoPeloConteudo(JPG), 'jpg');
  assert.equal(tipoPeloConteudo(WEBP), 'webp');
  assert.equal(tipoPeloConteudo(svg('<rect/>')), 'svg');
  assert.equal(tipoPeloConteudo(new TextEncoder().encode('<?xml version="1.0"?>\n<svg>')), 'svg');
  assert.equal(tipoPeloConteudo(new TextEncoder().encode('<html><body>oi')), null);
});

test('imagens: aceita JPG, PNG, WebP e SVG limpo', () => {
  assert.deepEqual(conferirImagem('a.png', PNG), { ok: true, tipo: 'png' });
  assert.deepEqual(conferirImagem('a.JPEG', JPG), { ok: true, tipo: 'jpg' });
  assert.deepEqual(conferirImagem('a.webp', WEBP), { ok: true, tipo: 'webp' });
  assert.deepEqual(conferirImagem('a.svg', svg('<defs><linearGradient id="g"/></defs><rect fill="url(#g)"/>')), {
    ok: true,
    tipo: 'svg',
  });
  assert.deepEqual(conferirImagem('a.svg', svg('<use href="#forma"/>')), { ok: true, tipo: 'svg' });
});

test('imagens: recusa tipo falso, vazio, grande e formato não aceito', () => {
  const falha = (nome: string, b: Uint8Array) => {
    const r = conferirImagem(nome, b);
    assert.equal(r.ok, false, nome);
    return r.ok ? '' : r.erro;
  };
  assert.match(falha('foto.png', new TextEncoder().encode('MZ executável')), /não é uma imagem conhecida/);
  assert.match(falha('foto.jpg', PNG), /conteúdo é PNG/);
  assert.match(falha('foto.svg', new TextEncoder().encode('<html><script>x</script>')), /não é uma imagem/);
  assert.match(falha('foto.gif', PNG), /Use JPG, PNG, WebP ou SVG/);
  assert.match(falha('foto.png', new Uint8Array()), /vazio/);
  assert.match(falha('foto.png', new Uint8Array(4 * 1024 * 1024 + 1)), /4 MB/);
});

test('imagens: recusa SVG com script, evento, link externo ou conteúdo embutido', () => {
  for (const [corpo, motivo] of [
    ['<script>alert(1)</script>', /script/],
    ['<SCRIPT src="x.js"/>', /script/],
    ['<rect onload="alert(1)"/>', /evento/],
    ['<a href="javascript:alert(1)"><rect/></a>', /fora|javascript/],
    ['<image href="https://exemplo.com/a.png"/>', /fora do próprio arquivo/],
    ['<image xlink:href="data:image/png;base64,AAAA"/>', /fora do próprio arquivo/],
    ['<foreignObject><div/></foreignObject>', /embute/],
    ['<style>@import "https://x/a.css";</style>', /url|importa/],
    ['<rect style="fill:url(https://x/y)"/>', /url/],
  ] as const)
    assert.match(problemaNoSvg(new TextDecoder().decode(svg(corpo))) ?? '', motivo, corpo);
  const r = conferirImagem('a.svg', new TextEncoder().encode('<!DOCTYPE svg [<!ENTITY x "y">]><svg>&x;</svg>'));
  assert.equal(r.ok, false);
  // Comentário não esconde nada nem gera falso alarme.
  assert.equal(problemaNoSvg('<svg><!-- <script> --><rect/></svg>'), null);
});

test('imagens: texto alternativo obrigatório; decorativa sai com alt vazio; licença em branco avisa', () => {
  assert.deepEqual(avisosDaImagem(img()), []);
  assert.match(avisosDaImagem(img({ alt: '  ' })).join(' '), /texto alternativo/);
  assert.deepEqual(avisosDaImagem(img({ alt: '', decorativa: true })), []);
  assert.match(avisosDaImagem(img({ licenca: '' })).join(' '), /licença está em branco/);

  const b = { ...briefVazio(), nome: 'Padaria', oferta: 'Pão', conteudo: 'Pão de casa\nFocaccia' };
  const p0 = novoProjeto('p-img', 'x');
  const d = proporDirecoes(analisarBrief(b).efetivo, 0);
  const p = escolherDirecao({ ...p0, brief: b, direcoes: d }, d[0]!, 'v', 'x');
  const gerar = (imagens: Imagem[]) => gerarArquivos(analisarBrief(b).efetivo, p.escolhida!, p.site!, imagens);
  const com = gerar([img({ lugar: 'oferta-1' }), img({ id: 'img-2', lugar: 'sobre', alt: '', decorativa: true })]);
  assert.match(com['oferta-1.html']!, /<img src="imagens\/a{32}\.png" alt="Pão saindo do forno"/);
  assert.doesNotMatch(com['oferta-2.html']!, /<img/);
  assert.match(com['sobre.html']!, /<img src="imagens\/a{32}\.png" alt=""/);
  const semAlt = gerar([img({ alt: '', lugar: 'oferta-1' })]);
  assert.doesNotMatch(semAlt['oferta-1.html']!, /<img/, 'sem alt não entra');
  const hostil = gerar([img({ alt: '"><script>x</script>', lugar: 'oferta-1' })]);
  assert.match(hostil['oferta-1.html']!, /alt="&quot;&gt;&lt;script&gt;/);

  const c = creditosDasImagens([img(), img({ id: 'img-3', licenca: '' }), img({ id: 'img-4', lugar: 'nenhum' })]);
  assert.match(c, /Licença: Foto própria/);
  assert.match(c, /NÃO INFORMADA/);
  assert.equal(c.match(/^- /gm)?.length, 2, 'só as usadas');
});

test('imagens: projeto com imagem inválida é recusado', () => {
  const p = { ...novoProjeto('p-img', 'x') };
  assert.ok(conferirProjeto({ ...p, imagens: [img()] }).ok);
  for (const ruim of [
    { arquivo: '../../segredo.png' },
    { arquivo: `${'a'.repeat(32)}.jpg` },
    { lugar: 'qualquer' },
    { decorativa: 'sim' },
  ])
    assert.equal(conferirProjeto({ ...p, imagens: [{ ...img(), ...ruim }] }).ok, false, JSON.stringify(ruim));
  assert.ok(imagemOk(img({ tipo: 'svg', arquivo: `${'b'.repeat(32)}.svg` })));
});
