import type { Tom } from './tipos.ts';

/** Fontes incluídas, todas com licença OFL-1.1 (ver TERCEIROS.md). */
export interface Fonte {
  familia: string;
  pacote: string;
  arquivo: string;
  pesos: string;
  larguras?: string;
  reserva: string;
}

const v = (familia: string, slug: string, reserva: string, pesos = '100 900'): Fonte => ({
  familia,
  pacote: `@fontsource-variable/${slug}`,
  arquivo: `${slug}-latin-wght-normal.woff2`,
  pesos,
  reserva,
});

const SERIFA = 'Georgia, "Times New Roman", serif';
const SEM_SERIFA = 'system-ui, "Segoe UI", sans-serif';

export const FONTES = {
  bricolage: v('Bricolage Grotesque', 'bricolage-grotesque', SEM_SERIFA, '200 800'),
  archivo: {
    ...v('Archivo', 'archivo', SEM_SERIFA),
    arquivo: 'archivo-latin-wdth-normal.woff2',
    larguras: '62% 125%',
  },
  fraunces: v('Fraunces', 'fraunces', SERIFA),
  newsreader: v('Newsreader', 'newsreader', SERIFA, '200 800'),
  hanken: v('Hanken Grotesk', 'hanken-grotesk', SEM_SERIFA),
  sora: v('Sora', 'sora', SEM_SERIFA, '100 800'),
  literata: v('Literata', 'literata', SERIFA, '200 900'),
  schibsted: v('Schibsted Grotesk', 'schibsted-grotesk', SEM_SERIFA, '400 900'),
  bigshoulders: v('Big Shoulders', 'big-shoulders', 'Impact, sans-serif'),
  atkinson: v('Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next', SEM_SERIFA, '200 800'),
  bitter: v('Bitter', 'bitter', SERIFA),
  familjen: v('Familjen Grotesk', 'familjen-grotesk', SEM_SERIFA, '400 700'),
  unbounded: v('Unbounded', 'unbounded', SEM_SERIFA, '200 900'),
  youngserif: {
    familia: 'Young Serif',
    pacote: '@fontsource/young-serif',
    arquivo: 'young-serif-latin-400-normal.woff2',
    pesos: '400',
    reserva: SERIFA,
  },
} satisfies Record<string, Fonte>;

export type FonteId = keyof typeof FONTES;

export interface Par {
  id: string;
  nome: string;
  classe: 'serifa' | 'grotesca' | 'condensada' | 'egipcia' | 'larga' | 'legivel';
  titulo: FonteId;
  corpo: FonteId;
  peso: number;
  largura?: number;
  espaco: string;
  /** Razão da escala de tamanhos. */
  razao: number;
  caixaAlta: boolean;
  tom: Tom;
  porque: string;
}

const t = (serio_leve: number, discreto_ousado: number, classico_atual: number): Tom => ({
  serio_leve,
  discreto_ousado,
  classico_atual,
});

export const PARES: Par[] = [
  {
    id: 'ensaio',
    nome: 'Newsreader + Hanken Grotesk',
    classe: 'serifa',
    titulo: 'newsreader',
    corpo: 'hanken',
    peso: 480,
    espaco: '-0.02em',
    razao: 1.3,
    caixaAlta: false,
    tom: t(-1, -1, -1),
    porque: 'serifa de leitura nos títulos, tom calmo e cuidadoso',
  },
  {
    id: 'oficio',
    nome: 'Young Serif + Schibsted Grotesk',
    classe: 'serifa',
    titulo: 'youngserif',
    corpo: 'schibsted',
    peso: 400,
    espaco: '-0.015em',
    razao: 1.29,
    caixaAlta: false,
    tom: t(0, 0, -2),
    porque: 'serifa encorpada, com cara de placa feita à mão',
  },
  {
    id: 'rotulo',
    nome: 'Fraunces + Literata',
    classe: 'serifa',
    titulo: 'fraunces',
    corpo: 'literata',
    peso: 640,
    espaco: '-0.025em',
    razao: 1.33,
    caixaAlta: false,
    tom: t(1, 1, -1),
    porque: 'serifa arredondada e quente, próxima de rótulo de produto',
  },
  {
    id: 'placa',
    nome: 'Big Shoulders + Archivo',
    classe: 'condensada',
    titulo: 'bigshoulders',
    corpo: 'archivo',
    peso: 800,
    espaco: '-0.005em',
    razao: 1.42,
    caixaAlta: true,
    tom: t(0, 2, 0),
    porque: 'letra estreita e alta, para ser lida de longe',
  },
  {
    id: 'tecnico',
    nome: 'Archivo larga + Archivo',
    classe: 'larga',
    titulo: 'archivo',
    corpo: 'archivo',
    peso: 700,
    largura: 118,
    espaco: '-0.03em',
    razao: 1.26,
    caixaAlta: false,
    tom: t(-1, 0, 1),
    porque: 'uma família em larguras diferentes, precisa e direta',
  },
  {
    id: 'vizinho',
    nome: 'Bricolage Grotesque + Hanken Grotesk',
    classe: 'grotesca',
    titulo: 'bricolage',
    corpo: 'hanken',
    peso: 700,
    espaco: '-0.03em',
    razao: 1.31,
    caixaAlta: false,
    tom: t(1, 1, 1),
    porque: 'sem serifa com desenho irregular, informal sem ser infantil',
  },
  {
    id: 'sala',
    nome: 'Bitter + Familjen Grotesk',
    classe: 'egipcia',
    titulo: 'bitter',
    corpo: 'familjen',
    peso: 700,
    espaco: '-0.02em',
    razao: 1.27,
    caixaAlta: false,
    tom: t(-1, 0, -1),
    porque: 'serifa reta e firme, boa para explicar e ensinar',
  },
  {
    id: 'sinal',
    nome: 'Unbounded + Sora',
    classe: 'larga',
    titulo: 'unbounded',
    corpo: 'sora',
    peso: 600,
    espaco: '-0.04em',
    razao: 1.22,
    caixaAlta: false,
    tom: t(1, 2, 2),
    porque: 'letra larga e geométrica, presença forte com pouco texto',
  },
  {
    id: 'claro',
    nome: 'Atkinson Hyperlegible Next',
    classe: 'legivel',
    titulo: 'atkinson',
    corpo: 'atkinson',
    peso: 750,
    espaco: '-0.02em',
    razao: 1.27,
    caixaAlta: false,
    tom: t(-1, -1, 1),
    porque: 'letras parecidas são fáceis de diferenciar; prioriza leitura',
  },
  {
    id: 'jornal',
    nome: 'Schibsted Grotesk + Newsreader',
    classe: 'grotesca',
    titulo: 'schibsted',
    corpo: 'newsreader',
    peso: 800,
    espaco: '-0.035em',
    razao: 1.32,
    caixaAlta: false,
    tom: t(-1, 1, 0),
    porque: 'título firme sem serifa e texto corrido com serifa, ritmo de jornal',
  },
];

export const acharPar = (id: string): Par => PARES.find((p) => p.id === id) ?? (PARES[0] as Par);

export const pilha = (id: FonteId): string => `"${FONTES[id].familia}", ${FONTES[id].reserva}`;

export const fontesDoPar = (p: Par): FonteId[] => [...new Set([p.titulo, p.corpo])];
