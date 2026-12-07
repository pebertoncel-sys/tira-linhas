import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estiloParaCss, revisarFonte } from '../../src/audit/fontes.ts';

/** Casos difíceis para os conversores. Em cada um: linha certa, nenhuma correção e nenhum achado inventado. */
const ler = (caminho: string, texto: string) => revisarFonte({ caminho, texto, hash: 'h' });
const regras = (caminho: string, texto: string) =>
  ler(caminho, texto)
    .map((a) => `${a.regra}:${a.linha}`)
    .sort();

test('JSX: comentário e texto entre aspas com tag não viram achado', () => {
  const jsx = `export function A() {
  // <img src="velha.png" />
  /* <a href="#">antigo</a> */
  const html = '<img src="x.png">';
  const t = \`<a href="#">
    aqui</a>\`;
  return (
    <div>
      {/* <img src="comentada.png" /> */}
      <img src="real.png" />
    </div>
  );
}
`;
  assert.deepEqual(regras('A.jsx', jsx), ['img-sem-alt:10']);
});

test('JSX: > dentro de atributo, comparação, genérico de TSX e fragmento', () => {
  const tsx = `const B = <T,>(x: T) => x;
export function C({ i, n }: { i: number; n: number }) {
  const [v] = useState<string>('');
  if (i<n) return null;
  return (
    <>
      <img title="a>b" onClick={() => go()} alt="foto" />
      <img src={v} />
    </>
  );
}
`;
  assert.deepEqual(regras('C.tsx', tsx), ['clique-sem-teclado:7', 'img-sem-alt:8']);
});

test('JSX: elemento autofechado não engole o resto; textarea autofechado também não', () => {
  const jsx = `<form>
  <textarea {...register('obs')} />
  <div />
  <img src="a.png" />
  <button onClick={f} />
</form>
`;
  // O textarea tem {...register}: os atributos podem vir dali, então não há achado de rótulo nele.
  assert.deepEqual(regras('F.jsx', jsx), ['controle-sem-nome:5', 'img-sem-alt:4']);
});

test('JSX: atributos espalhados podem trazer alt; literal simples vale como valor', () => {
  const jsx = `<div>
  <img {...props} />
  <img {...rest} src={s} />
  <a href={'#'}>Ver</a>
  <div tabIndex={3}>x</div>
  <img aria-hidden={true} src="enfeite.png" />
</div>
`;
  const r = regras('G.jsx', jsx);
  assert.ok(!r.some((x) => /^img-sem-alt:[23]$/.test(x)), r.join());
  assert.ok(r.includes('link-falso:4'), r.join());
  assert.ok(r.includes('tabindex-positivo:5'), r.join());
});

test('JSX: expressão aninhada com JSX e componente com ponto em minúscula', () => {
  const jsx = `<ul>
  {itens.map((x) => (
    <li key={x.id}>{x.ok && <img src={x.f} />}</li>
  ))}
  <motion.div>
    <img src="b.png" alt="b" />
  </motion.div>
</ul>
`;
  assert.deepEqual(regras('H.jsx', jsx), ['img-sem-alt:3']);
});

test('Vue: forma curta :alt, v-bind com objeto, pug, comentário e autofechado', () => {
  const vue = `<template>
  <!-- <img src="comentada.png"> -->
  <img :src="f" :alt />
  <img v-bind="atributos" />
  <textarea v-model="x" />
  <img :src="g" />
  <MeuComp />
  <div @click="abrir">Abrir</div>
</template>
`;
  assert.deepEqual(regras('V.vue', vue), ['campo-sem-rotulo:5', 'clique-sem-teclado:8', 'img-sem-alt:6']);
  assert.deepEqual(regras('P.vue', '<template lang="pug">\nimg(src="a.png")\n</template>\n'), []);
});

test('SCSS: string, url(//…), escape, mixin, placeholder e @media com variável', () => {
  const scss = `$tela: "(min-width: 60em)";
.a { content: "a//b; {x}"; background: url(//cdn.exemplo/x.png); }
.b { content: "\\\\"; font-size: 9px; }
%botao-base { outline: none; }
.reset() { outline: 0; }
@media #{$tela} {
  .c { width: 960px; }
}
.d {
  &:focus { outline: none; }
}
`;
  const l = ler('e.scss', scss);
  assert.deepEqual(l.map((a) => `${a.regra}:${a.linha}`).sort(), ['foco-apagado:10', 'letra-pequena:3']);
  assert.ok(l.every((a) => a.situacao === 'hipotese' && !a.correcao));
});

test('SCSS: prelúdio em várias linhas não desloca as linhas seguintes', () => {
  const scss = `@media (min-width: 40em) and
  (max-width: 80em) {
  .a { color: red; }
  .b { color: blue; }
}
.c { font-size: 8px; }
`;
  assert.equal(estiloParaCss(scss).split('\n').length, scss.split('\n').length);
  assert.deepEqual(
    ler('m.scss', scss).map((a) => `${a.regra}:${a.linha}`),
    ['letra-pequena:6'],
  );
});

test('LESS: mixin com guarda e variável em @media não geram achado', () => {
  const less = `@tablet: ~"(min-width: 48em)";
.m() when (@modo = escuro) { outline: none; }
@media @tablet { .x { width: 1000px; } }
.y { color: red; }
`;
  assert.deepEqual(ler('a.less', less), []);
});
