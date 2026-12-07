import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estiloParaCss, jsxParaHtml, revisarFonte, vueParaHtml } from '../../src/audit/fontes.ts';

const ler = (caminho: string, texto: string) => revisarFonte({ caminho, texto, hash: 'h' });
const regras = (caminho: string, texto: string) => ler(caminho, texto).map((a) => `${a.regra}:${a.linha}`);

test('JSX: acha imagem sem alt, campo sem rótulo e clique sem teclado, na linha certa', () => {
  const jsx = `import { Image } from './Image';

export function Cartao({ itens, abrir }) {
  if (itens.length<2) return null;
  return (
    <div className="cartao" onClick={() => abrir(itens[0])}>
      <img src={itens[0].foto} />
      <img src="logo.png" alt={itens[0].nome} />
      <Image src="x.png" />
      <input type="text" />
      <label htmlFor="busca">Buscar</label>
      <input id="busca" />
      <a href="#">aqui</a>
    </div>
  );
}
`;
  assert.deepEqual(regras('Cartao.jsx', jsx).sort(), [
    'campo-sem-rotulo:10',
    'clique-sem-teclado:6',
    'img-sem-alt:7',
    'link-falso:13',
    'link-generico:13',
  ]);
});

test('JSX: tudo é hipótese, sem correção, e o aviso diz que é antes de compilar', () => {
  const l = ler('a.tsx', 'const A = () => <img src="a.png" />;\n');
  assert.equal(l.length, 1);
  assert.equal(l[0]!.situacao, 'hipotese');
  assert.equal(l[0]!.correcao, undefined);
  assert.match(l[0]!.impacto, /antes de compilar/);
});

test('JSX: expressão com => e componente com ponto não quebram a leitura', () => {
  const h = jsxParaHtml('<button onClick={() => { if (a > b) f(); }}\n  aria-label="Fechar"><Icone.X /></button>');
  assert.equal(h.split('\n').length, 2, 'linhas preservadas');
  assert.match(h, /<button onClick="x"\n {2}aria-label="Fechar"><x-icone-x ><\/x-icone-x><\/button>/);
  assert.deepEqual(regras('b.jsx', '<button onClick={() => fechar()}><Icone.X /></button>\n'), [
    'controle-sem-nome:1',
  ]);
});

test('Vue: só o template; :alt e @click contam; script e style não', () => {
  const vue = `<script setup>
const html = '<img src="nao-conta.png">';
</script>

<template>
  <img :src="foto" :alt="descricao" />
  <img v-bind:src="foto" />
  <div @click.prevent="abrir">Abrir</div>
  <button v-on:click="x" aria-label="Salvar"></button>
</template>

<style scoped>
.a { outline: none; }
</style>
`;
  assert.deepEqual(regras('Comp.vue', vue).sort(), ['clique-sem-teclado:8', 'img-sem-alt:7']);
  assert.equal(vueParaHtml(vue).split('\n').length, vue.split('\n').length);
  assert.deepEqual(regras('Vazio.vue', '<script>export default {}</script>\n'), []);
});

test('SCSS e LESS: regras de estilo, sem acusar a sintaxe do pré-processador', () => {
  const scss = `$cor: #333;
@mixin botao { padding: 4px; }
.menu {
  a:focus { outline: none; }
  .nota { font-size: 9px; }
  &__item { @include botao; }
}
`;
  const l = ler('estilo.scss', scss);
  const r = l.map((a) => a.regra);
  assert.ok(r.includes('foco-apagado'), r.join());
  assert.ok(r.includes('letra-pequena'), r.join());
  assert.ok(!r.includes('css-com-erro') && !r.includes('css-ilegivel'));
  assert.ok(l.every((a) => a.situacao === 'hipotese' && !a.correcao));
  assert.deepEqual(ler('ok.less', '@c: red;\n.a { color: @c; }\n'), []);
  assert.deepEqual(l.map((a) => `${a.regra}:${a.linha}`).sort(), ['foco-apagado:4', 'letra-pequena:5']);
});

test('SCSS: aninhamento vira seletor completo, com & e @media, sem mudar as linhas', () => {
  const scss = `// nota: http://x
.menu, .barra {
  color: red;
  &:hover { color: blue; }
  @media (min-width: 40em) {
    .item { padding: 1px; }
  }
  margin: 0;
}
@mixin m { a { outline: none; } }
`;
  const css = estiloParaCss(scss);
  assert.equal(css.split('\n').length, scss.split('\n').length);
  assert.match(css, /\.menu:hover, \.barra:hover\{color: blue; \}/);
  assert.match(css, /@media \(min-width: 40em\)\{\.menu \.item, \.barra \.item\{padding: 1px; \}\}/);
  assert.equal(css.split('\n')[7]!.trim(), '.menu, .barra{margin: 0;');
  assert.doesNotMatch(css, /outline|@mixin|http/);
});
