/**
 * Leitura de código-fonte que não é HTML nem CSS puro: JSX/TSX, Vue, SCSS e LESS.
 * Só lê e aponta. Nunca propõe correção: o arquivo final depende de compilação.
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
/** Regras de CSS que o pré-processador não atrapalha. Erro de sintaxe seria só SCSS que o leitor não conhece. */
const REGRAS_ESTILO = new Set([
  'foco-apagado',
  'largura-fixa',
  'letra-pequena',
  'movimento-sem-opcao',
  'important-demais',
]);

/** Troca o trecho por espaços, mas mantém as quebras de linha: as linhas dos achados continuam certas. */
const apagar = (s: string) => s.replace(/[^\n]/g, ' ');

/**
 * Dentro de cada tag JSX, troca expressões {…} por "x", guardando as quebras de linha.
 * Sem isso, o => de uma função fecharia a tag antes da hora.
 */
export function jsxParaHtml(texto: string): string {
  let r = '';
  let i = 0;
  while (i < texto.length) {
    const fecha = /<\/([A-Z][\w.-]*)/y;
    fecha.lastIndex = i;
    const f = fecha.exec(texto);
    if (f) {
      r += `</x-${(f[1] ?? '').replace(/\./g, '-').toLowerCase()}`;
      i += f[0].length;
      continue;
    }
    const m = /<([A-Za-z][\w.-]*)/y;
    m.lastIndex = i;
    // "i<n" é comparação, não tag: colado num nome ou num ) não abre elemento.
    const t = /[\w)\]]/.test(texto[i - 1] ?? ' ') ? null : m.exec(texto);
    if (!t) {
      r += texto[i];
      i++;
      continue;
    }
    const nome = t[1] ?? '';
    // Componente (letra maiúscula ou com ponto) não é a tag do HTML: <Image> não é <img>.
    const componente = /^[A-Z]/.test(nome) || nome.includes('.');
    r += componente ? `<x-${nome.replace(/\./g, '-').toLowerCase()}` : `<${nome}`;
    i += t[0].length;
    // Atributos até o > fora de chaves.
    while (i < texto.length && texto[i] !== '>') {
      if (texto[i] === '{') {
        let prof = 0;
        let j = i;
        for (; j < texto.length; j++) {
          if (texto[j] === '{') prof++;
          else if (texto[j] === '}' && --prof === 0) break;
        }
        const dentro = texto.slice(i, j + 1);
        r += `"x"${dentro.replace(/[^\n]/g, '')}`;
        i = j + 1;
        continue;
      }
      r += texto[i];
      i++;
    }
  }
  return r.replace(/\bhtmlFor=/g, 'for=').replace(/\bclassName=/g, 'class=');
}

/** No .vue, só o <template> é lido. Ligações (:alt, v-bind:alt, @click) valem como os atributos do HTML. */
export function vueParaHtml(texto: string): string {
  const ini = texto.search(/<template[\s>]/i);
  const fim = texto.lastIndexOf('</template>');
  if (ini < 0 || fim < ini) return apagar(texto);
  const abre = texto.indexOf('>', ini) + 1;
  const miolo = texto
    .slice(abre, fim)
    .replace(/(\s)(?:v-bind)?:([\w-]+)=/g, '$1$2=')
    .replace(/(\s)(?:v-on:|@)([\w-]+)(?:\.[\w.]+)?=/g, '$1on$2=');
  return apagar(texto.slice(0, abre)) + miolo + apagar(texto.slice(fim));
}

type Quadro = { tipo: 'regra' | 'at' | 'pula'; sel: string; at: string[] };
const AT_QUE_VALE = /^@(media|supports|container|layer)\b/i;

/** Junta o seletor de dentro ao de fora, como o SCSS faz: & vira o de fora; sem &, vira descendente. */
function juntarSeletor(fora: string, dentro: string): string {
  const filhos = dentro.split(',').map((s) => s.trim());
  if (!fora) return filhos.join(', ');
  const pais = fora.split(',').map((s) => s.trim());
  return pais.flatMap((p) => filhos.map((f) => (f.includes('&') ? f.replace(/&/g, p) : `${p} ${f}`))).join(', ');
}

/**
 * Achata o aninhamento de SCSS e LESS em CSS comum, sem mudar as linhas: cada declaração fica na linha original.
 * Variáveis, mixins, @include, laços e condições são apagados. É uma leitura aproximada, não um compilador.
 */
export function estiloParaCss(texto: string): string {
  // Comentários viram espaço (// só quando não vem depois de ":", para não pegar url(http://…)).
  const limpo = texto.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/[^\n]*/g, (m, antes = '') =>
    m.startsWith('/*') ? apagar(m) : antes + apagar(m.slice(antes.length)),
  );
  const pilha: Quadro[] = [{ tipo: 'at', sel: '', at: [] }];
  let aberto: Quadro | null = null;
  let r = '';
  const fechar = () => {
    if (aberto) r += '}'.repeat(aberto.at.length + 1);
    aberto = null;
  };
  const declarar = (trecho: string) => {
    const topo = pilha[pilha.length - 1]!;
    if (topo.tipo !== 'regra' || !/^\s*-?[a-zA-Z][\w-]*\s*:/.test(trecho)) return void (r += apagar(trecho));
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
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i]!;
    if (aspas) {
      trecho += c;
      if (c === aspas && limpo[i - 1] !== '\\') aspas = '';
      continue;
    }
    if (c === '"' || c === "'") {
      aspas = c;
      trecho += c;
      continue;
    }
    // Interpolação #{…} faz parte do trecho, não abre bloco.
    if (c === '#' && limpo[i + 1] === '{') {
      const fim = limpo.indexOf('}', i);
      const ate = fim < 0 ? limpo.length - 1 : fim;
      trecho += limpo.slice(i, ate + 1);
      i = ate;
      continue;
    }
    if (c === ';') {
      declarar(`${trecho};`);
      trecho = '';
    } else if (c === '{') {
      const topo = pilha[pilha.length - 1]!;
      const prelude = trecho.trim();
      fechar();
      r += apagar(`${trecho}{`);
      trecho = '';
      if (topo.tipo === 'pula' || (prelude.startsWith('@') && !AT_QUE_VALE.test(prelude)))
        pilha.push({ tipo: 'pula', sel: '', at: [] });
      else if (prelude.startsWith('@')) pilha.push({ tipo: 'at', sel: topo.sel, at: [...topo.at, prelude] });
      else pilha.push({ tipo: 'regra', sel: juntarSeletor(topo.sel, prelude), at: topo.at });
    } else if (c === '}') {
      if (trecho.trim()) declarar(trecho);
      else r += trecho;
      trecho = '';
      const saiu = pilha.length > 1 ? pilha.pop() : undefined;
      if (saiu && saiu === aberto) fechar();
      // O quadro de fora continua: se ele tiver mais declarações, reabre.
      r += ' ';
    } else trecho += c;
  }
  fechar();
  return r + apagar(trecho);
}

const comoHipotese =(a: Achado, formato: string): Achado => {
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
  const texto = ext === 'vue' ? vueParaHtml(arq.texto) : jsxParaHtml(arq.texto);
  const formato = ext === 'vue' ? 'Vue' : 'JSX';
  return revisarHtml({ ...arq, texto }, new Set())
    .filter((a) => REGRAS_COMPONENTE.has(a.regra))
    .map((a) => comoHipotese(a, formato));
}
