/**
 * Leitura de código-fonte que não é HTML nem CSS puro: JSX/TSX, Vue, SCSS e LESS.
 * Só lê e aponta. Nunca propõe correção: o arquivo final depende de compilação.
 *
 * Não é um compilador. É um subconjunto conservador: quando um trecho não dá para entender com
 * segurança (comentário, texto entre aspas, atributos espalhados com {...props}, mixin), ele é
 * apagado ou o achado é descartado. Errar por omissão é melhor que inventar problema.
 */
import type { Achado } from '../core/tipos.ts';
import { type ArquivoLido, revisarCss, revisarHtml } from './estatico.ts';

export const FONTE = /\.(jsx|tsx|vue|scss|less)$/i;

/** Regras que fazem sentido num componente, que não é a página inteira. */
const REGRAS_COMPONENTE = new Set([
  'img-sem-alt',
  'campo-sem-rotulo',
  'controle-sem-nome',
  'tabindex-positivo',
  'clique-sem-teclado',
  'link-falso',
  'link-generico',
]);
/**
 * Regras de CSS que o pré-processador não atrapalha. "Animação sem opção de menos movimento" fica de fora:
 * o arquivo pode usar um mixin ou outro arquivo para isso, e daqui não dá para ver.
 */
const REGRAS_ESTILO = new Set(['foco-apagado', 'largura-fixa', 'letra-pequena', 'important-demais']);
/** Regras do elemento que dependem dos atributos; com {...props} ou v-bind="obj", podem vir de fora. */
const REGRAS_DE_ATRIBUTO = new Set(['img-sem-alt', 'campo-sem-rotulo', 'controle-sem-nome', 'link-falso']);

/** Troca o trecho por espaços, mas mantém as quebras de linha: as linhas dos achados continuam certas. */
const apagar = (s: string) => s.replace(/[^\n]/g, ' ');
const linhaEm = (texto: string, pos: number) => texto.slice(0, pos).split('\n').length;

const VAZIOS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

/** <div/> e <Comp/> não fecham em HTML: sem isso, o resto do arquivo vira filho deles. */
const fecharAutoFechadas = (html: string) =>
  html.replace(/<([a-z][\w.-]*)((?:\s[^<>]*?)?)\s*\/>/gi, (m, nome: string, attrs: string) =>
    VAZIOS.has(nome.toLowerCase()) ? m : `<${nome}${attrs}></${nome}>`,
  );

export interface Convertido {
  html: string;
  /** Linhas de elementos com atributos que vêm de fora ({...props}, v-bind="obj"). */
  incertas: Set<number>;
}

/** Valor de uma expressão literal simples: {1}, {'#'}, {"x"}, {true}. Outras viram "x". */
function valorLiteral(expr: string): string {
  const m = /^\{\s*(?:(['"])([^'"\n]*)\1|(-?\d+(?:\.\d+)?)|(true|false))\s*\}$/.exec(expr);
  if (!m) return 'x';
  return (m[2] ?? m[3] ?? m[4] ?? 'x').replace(/"/g, '&quot;');
}

/** Componente (letra maiúscula ou com ponto) não é a tag do HTML: <Image> não é <img>. */
const ehComponente = (nome: string) => /^[A-Z]/.test(nome) || nome.includes('.');
const nomeDeComponente = (nome: string) => `x-${nome.replace(/\./g, '-').toLowerCase()}`;

/**
 * Converte JSX/TSX em HTML aproximado, com as mesmas linhas. Dentro de cada tag, expressões {…} viram
 * um valor fixo (sem isso, o => de uma função fecharia a tag antes da hora). Comentários e textos entre
 * aspas que contêm tags são apagados: não são elementos de verdade.
 */
export function converterJsx(texto: string): Convertido {
  const incertas = new Set<number>();
  const limpo = texto
    // Comentários: {/* … */}, /* … */ e linhas que começam com //.
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}|\/\*[\s\S]*?\*\//g, apagar)
    .replace(/(^|\n)([ \t]*)\/\/[^\n]*/g, (m, quebra: string) => quebra + apagar(m.slice(quebra.length)))
    // Texto entre aspas que começa com tag é string de JavaScript, não JSX.
    .replace(/'<[^'\n]*'|"<[^"\n]*"|`<[^`]*`/g, apagar);
  let r = '';
  let i = 0;
  while (i < limpo.length) {
    const fecha = /<\/([A-Za-z][\w.-]*)\s*>/y;
    fecha.lastIndex = i;
    const f = fecha.exec(limpo);
    if (f) {
      const nome = f[1] ?? '';
      r += ehComponente(nome) ? `</${nomeDeComponente(nome)}>` : f[0];
      i += f[0].length;
      continue;
    }
    const m = /<([A-Za-z][\w.-]*)/y;
    m.lastIndex = i;
    // "i<n" é comparação e "useState<T>" é tipo: colado num nome, ), ] ou aspas não abre elemento.
    const t = /[\w)\]'"`]/.test(limpo[i - 1] ?? ' ') ? null : m.exec(limpo);
    if (!t) {
      r += limpo[i];
      i++;
      continue;
    }
    const nome = t[1] ?? '';
    r += ehComponente(nome) ? `<${nomeDeComponente(nome)}` : `<${nome}`;
    const inicio = i;
    i += t[0].length;
    // Atributos até o > fora de chaves e de aspas.
    let aspas = '';
    while (i < limpo.length && (aspas || limpo[i] !== '>')) {
      const c = limpo[i] as string;
      if (aspas) {
        if (c === aspas) aspas = '';
        r += c === '>' ? '&gt;' : c;
        i++;
        continue;
      }
      if (c === '"' || c === "'") {
        aspas = c;
        r += c;
        i++;
        continue;
      }
      if (c === '{') {
        let prof = 0;
        let j = i;
        for (; j < limpo.length; j++) {
          if (limpo[j] === '{') prof++;
          else if (limpo[j] === '}' && --prof === 0) break;
        }
        const dentro = limpo.slice(i, j + 1);
        if (/^\{\s*\.\.\./.test(dentro)) incertas.add(linhaEm(texto, inicio));
        const valor = `"${valorLiteral(dentro)}"`;
        // Espalhamento não é atributo: some, deixando só as quebras de linha.
        r += /^\{\s*\.\.\./.test(dentro) ? dentro.replace(/[^\n]/g, '') : `${valor}${dentro.replace(/[^\n]/g, '')}`;
        i = j + 1;
        continue;
      }
      r += c;
      i++;
    }
  }
  const html = fecharAutoFechadas(r.replace(/\bhtmlFor=/g, 'for=').replace(/\bclassName=/g, 'class='));
  return { html, incertas };
}

export const jsxParaHtml = (texto: string) => converterJsx(texto).html;

/** No .vue, só o <template> é lido. Ligações (:alt, v-bind:alt, @click) valem como os atributos do HTML. */
export function converterVue(texto: string): Convertido {
  const incertas = new Set<number>();
  const ini = texto.search(/<template[\s>]/i);
  const fim = texto.lastIndexOf('</template>');
  // Template em outra linguagem (pug) não é lido: nenhum achado, em vez de achado errado.
  if (ini < 0 || fim < ini || /^<template[^>]*\blang\s*=\s*["'](?!html)/i.test(texto.slice(ini)))
    return { html: apagar(texto), incertas };
  const abre = texto.indexOf('>', ini) + 1;
  const original = texto.slice(abre, fim);
  for (const m of original.matchAll(/\s(?:v-bind|v-on)=/g)) incertas.add(linhaEm(texto, abre + (m.index ?? 0) + 1));
  const miolo = original
    .replace(/<!--[\s\S]*?-->/g, apagar)
    .replace(/(\s)(?:v-bind|v-on)=("[^"]*"|'[^']*')/g, (_, s: string, v: string) => s + apagar(`v-bind=${v}`))
    // :alt="x", v-bind:alt.prop="x" e a forma curta :alt (Vue 3.4) valem como alt.
    .replace(/(\s)(?:v-bind)?:([\w-]+)(?:\.[\w]+)*=/g, '$1$2=')
    .replace(/(\s)(?:v-bind)?:([\w-]+)(?:\.[\w]+)*(?=[\s/>])/g, '$1$2="x"')
    .replace(/(\s)(?:v-on:|@)([\w-]+)(?:\.[\w.]+)?=/g, '$1on$2=');
  return { html: apagar(texto.slice(0, abre)) + fecharAutoFechadas(miolo) + apagar(texto.slice(fim)), incertas };
}

export const vueParaHtml = (texto: string) => converterVue(texto).html;

type Quadro = { tipo: 'regra' | 'at' | 'pula'; sel: string; at: string[] };
const AT_QUE_VALE = /^@(media|supports|container|layer)\b/i;
/** Mixin do LESS (.m() {…}, com guarda when) e placeholder do SCSS (%x {…}) só valem se usados. */
const MIXIN = /^(?:[.#][\w-]+\s*\([^)]*\)\s*(?:when\b.*)?|%[\w-]+)$/s;

/** Junta o seletor de dentro ao de fora, como o SCSS faz: & vira o de fora; sem &, vira descendente. */
function juntarSeletor(fora: string, dentro: string): string {
  const filhos = dividirSeletor(dentro);
  if (!fora) return filhos.join(', ');
  const pais = dividirSeletor(fora);
  return pais.flatMap((p) => filhos.map((f) => (f.includes('&') ? f.replace(/&/g, p) : `${p} ${f}`))).join(', ');
}
/** Divide por vírgula fora de parênteses: :is(a, b) continua inteiro. */
function dividirSeletor(s: string): string[] {
  const partes: string[] = [];
  let prof = 0;
  let atual = '';
  for (const c of s) {
    if (c === '(') prof++;
    if (c === ')') prof--;
    if (c === ',' && prof === 0) {
      partes.push(atual.trim());
      atual = '';
    } else atual += c;
  }
  partes.push(atual.trim());
  return partes.filter(Boolean).map((p) => p.replace(/\s+/g, ' '));
}

/**
 * Achata o aninhamento de SCSS e LESS em CSS comum, sem mudar as linhas: cada declaração fica na linha original.
 * Variáveis, mixins, @include, laços e condições são apagados. É uma leitura aproximada, não um compilador.
 */
export function estiloParaCss(texto: string): string {
  const pilha: Quadro[] = [{ tipo: 'at', sel: '', at: [] }];
  let aberto: Quadro | null = null;
  let r = '';
  const fechar = () => {
    if (aberto) r += '}'.repeat(aberto.at.length + 1);
    aberto = null;
  };
  const declarar = (trecho: string) => {
    const topo = pilha[pilha.length - 1]!;
    if (topo.tipo !== 'regra' || !/^\s*-?[a-zA-Z][\w-]*\s*:/.test(trecho)) {
      r += apagar(trecho);
      return;
    }
    // O seletor reaberto vai depois do espaço inicial, na mesma linha da declaração.
    const espaco = /^\s*/.exec(trecho)?.[0] ?? '';
    r += espaco;
    if (aberto !== topo) {
      fechar();
      r += `${topo.at.map((a) => `${a}{`).join('')}${topo.sel}{`;
      aberto = topo;
    }
    r += trecho.slice(espaco.length);
  };
  let trecho = '';
  let aspas = '';
  let parenteses = 0;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (aspas) {
      trecho += c;
      // Barra invertida escapa o próximo caractere, inclusive outra barra: "\\" fecha a string.
      if (c === '\\' && i + 1 < texto.length) trecho += texto[++i];
      else if (c === aspas) aspas = '';
      continue;
    }
    // Comentários viram espaço. // só fora de parênteses: url(//cdn…) não é comentário.
    if (c === '/' && texto[i + 1] === '*') {
      const fim = texto.indexOf('*/', i + 2);
      const ate = fim < 0 ? texto.length : fim + 2;
      trecho += apagar(texto.slice(i, ate));
      i = ate - 1;
      continue;
    }
    if (c === '/' && texto[i + 1] === '/' && parenteses === 0 && texto[i - 1] !== ':') {
      const fim = texto.indexOf('\n', i);
      const ate = fim < 0 ? texto.length : fim;
      trecho += apagar(texto.slice(i, ate));
      i = ate - 1;
      continue;
    }
    if (c === '"' || c === "'") {
      aspas = c;
      trecho += c;
      continue;
    }
    if (c === '(') parenteses++;
    if (c === ')') parenteses = Math.max(0, parenteses - 1);
    // Interpolação #{…} faz parte do trecho, não abre bloco.
    if (c === '#' && texto[i + 1] === '{') {
      const fim = texto.indexOf('}', i);
      const ate = fim < 0 ? texto.length - 1 : fim;
      trecho += texto.slice(i, ate + 1);
      i = ate;
      continue;
    }
    if (c === ';' && parenteses === 0) {
      declarar(`${trecho};`);
      trecho = '';
    } else if (c === '{') {
      const topo = pilha[pilha.length - 1]!;
      const prelude = trecho.trim().replace(/\s+/g, ' ');
      fechar();
      r += apagar(`${trecho}{`);
      trecho = '';
      parenteses = 0;
      if (topo.tipo === 'pula' || MIXIN.test(prelude) || (prelude.startsWith('@') && !AT_QUE_VALE.test(prelude)))
        pilha.push({ tipo: 'pula', sel: '', at: [] });
      else if (prelude.startsWith('@')) {
        // @media com variável (#{$tela}, $tela, @tela) é condição desconhecida: conta como regra por largura.
        const desconhecida = /^@media\b/.test(prelude) && /#\{|\$|@[\w-]/.test(prelude.slice(6));
        const at = desconhecida ? '@media (min-width: 1px)' : prelude;
        pilha.push({ tipo: 'at', sel: topo.sel, at: [...topo.at, at] });
      } else pilha.push({ tipo: 'regra', sel: juntarSeletor(topo.sel, prelude), at: topo.at });
    } else if (c === '}') {
      if (trecho.trim()) declarar(trecho);
      else r += trecho;
      trecho = '';
      parenteses = 0;
      const saiu = pilha.length > 1 ? pilha.pop() : undefined;
      if (saiu && saiu === aberto) fechar();
      // O quadro de fora continua: se ele tiver mais declarações, reabre.
      r += ' ';
    } else trecho += c;
  }
  fechar();
  return r + apagar(trecho);
}

const comoHipotese = (a: Achado, formato: string): Achado => {
  const { correcao: _, ...resto } = a;
  return {
    ...resto,
    situacao: 'hipotese',
    confianca: a.confianca === 'alta' ? 'media' : 'baixa',
    impacto: `${a.impacto} Lido no código ${formato}, antes de compilar: confirme no site gerado.`,
  };
};

/** Lê o arquivo e devolve achados como hipótese, sem correção. As linhas são as do arquivo original. */
export function revisarFonte(arq: ArquivoLido): Achado[] {
  const ext = /\.(\w+)$/.exec(arq.caminho)?.[1]?.toLowerCase() ?? '';
  if (ext === 'scss' || ext === 'less')
    return revisarCss({ ...arq, texto: estiloParaCss(arq.texto) }, 0)
      .filter((a) => REGRAS_ESTILO.has(a.regra))
      .map((a) => comoHipotese(a, ext.toUpperCase()));
  const c = ext === 'vue' ? converterVue(arq.texto) : converterJsx(arq.texto);
  const formato = ext === 'vue' ? 'Vue' : 'JSX';
  return revisarHtml({ ...arq, texto: c.html }, new Set())
    .filter((a) => REGRAS_COMPONENTE.has(a.regra))
    .filter((a) => !(REGRAS_DE_ATRIBUTO.has(a.regra) && a.linha !== null && c.incertas.has(a.linha)))
    .map((a) => comoHipotese(a, formato));
}
