import { deHex } from './cor.ts';
import { acharPar, PARES, type Par } from './fontes.ts';
import { gerarPaleta, medirPaleta, NOMES_COR } from './paleta.ts';
import { SETORES } from './setores.ts';
import type {
  BriefEfetivo,
  Densidade,
  Direcao,
  EstrategiaCor,
  Forma,
  Motivo,
  Objetivo,
  Partido,
  Tom,
} from './tipos.ts';

/** Gerador pseudoaleatório com semente: o mesmo briefing dá sempre o mesmo resultado. */
export function sorteio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashTexto(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

interface DadosPartido {
  nome: string;
  descricao: string;
  tom: Tom;
  objetivos: Objetivo[];
  densidade: Densidade;
  efeito: string;
  concessao: string;
  risco: string;
}

const t = (serio_leve: number, discreto_ousado: number, classico_atual: number): Tom => ({
  serio_leve,
  discreto_ousado,
  classico_atual,
});

export const PARTIDOS: Record<Partido, DadosPartido> = {
  coluna: {
    nome: 'Coluna',
    descricao: 'Uma coluna de leitura com notas na margem, como um ensaio.',
    tom: t(-1, -1, -1),
    objetivos: ['informar', 'portfolio', 'agendar'],
    densidade: 'ampla',
    efeito: 'Calma e atenção ao texto.',
    concessao: 'Mostra menos ofertas por tela.',
    risco: 'Linhas longas cansam: a largura do texto fica limitada a 66 caracteres.',
  },
  cartaz: {
    nome: 'Cartaz',
    descricao: 'Um campo de cor inteiro, letra enorme e um desenho que invade o título.',
    tom: t(1, 2, 1),
    objetivos: ['vender', 'portfolio', 'inscrever'],
    densidade: 'ampla',
    efeito: 'Presença imediata, lembrada depois da visita.',
    concessao: 'Precisa de título curto para funcionar.',
    risco: 'Título longo em letra grande quebra mal no celular.',
  },
  indice: {
    nome: 'Índice',
    descricao: 'As ofertas são o próprio título: uma lista com linhas, nomes e preços.',
    tom: t(-1, 0, 0),
    objetivos: ['vender', 'contato', 'portfolio', 'informar'],
    densidade: 'compacta',
    efeito: 'Rapidez: o que existe aparece antes de qualquer discurso.',
    concessao: 'Dá menos espaço para imagem e história.',
    risco: 'Lista densa exige linhas altas para toque no celular.',
  },
  vitrine: {
    nome: 'Vitrine',
    descricao: 'Um mosaico de tamanhos diferentes, com a oferta principal em destaque.',
    tom: t(1, 1, 1),
    objetivos: ['vender', 'portfolio', 'agendar'],
    densidade: 'media',
    efeito: 'Vontade de explorar e comparar.',
    concessao: 'Depende de boas imagens; até lá usa desenhos originais.',
    risco: 'Texto sobre imagem perde contraste: aqui ele fica sempre em fundo sólido.',
  },
  balcao: {
    nome: 'Balcão',
    descricao: 'O pedido fica ao lado do título, pronto para uso na primeira tela.',
    tom: t(-1, -1, 1),
    objetivos: ['agendar', 'contato', 'inscrever', 'vender'],
    densidade: 'media',
    efeito: 'Segurança: a pessoa sabe o que fazer.',
    concessao: 'Conta menos da história antes de pedir a ação.',
    risco: 'Formulário no topo assusta se tiver muitos campos: aqui são dois.',
  },
  faixa: {
    nome: 'Faixas',
    descricao: 'Faixas de ponta a ponta, com o rótulo fixo à esquerda e o conteúdo à direita.',
    tom: t(0, 1, 0),
    objetivos: ['inscrever', 'contato', 'informar'],
    densidade: 'media',
    efeito: 'Ritmo claro: cada faixa responde a uma pergunta.',
    concessao: 'A página fica mais longa.',
    risco: 'Muitas cores de fundo confundem: só dois fundos se alternam.',
  },
  mapa: {
    nome: 'Mapa',
    descricao: 'Menu fixo na lateral e conteúdo em blocos, como um guia de consulta.',
    tom: t(-1, -1, 1),
    objetivos: ['informar', 'contato', 'inscrever'],
    densidade: 'compacta',
    efeito: 'Orientação: dá para ver onde se está e o que mais existe.',
    concessao: 'É menos dramático na primeira impressão.',
    risco: 'Menu lateral ocupa espaço: no celular vira um menu no topo.',
  },
};

const TOM_COR: Record<EstrategiaCor, Tom> = {
  papel: t(-1, -1, 0),
  campo: t(1, 2, 1),
  noite: t(0, 1, 2),
  duo: t(1, 0, 0),
  giz: t(0, -1, -1),
  mono: t(-1, 0, 1),
};

const FORMAS: Record<Partido, Forma[]> = {
  coluna: ['reta', 'contorno'],
  cartaz: ['reta', 'redonda'],
  indice: ['reta', 'contorno'],
  vitrine: ['redonda', 'suave'],
  balcao: ['suave', 'redonda'],
  faixa: ['contorno', 'suave'],
  mapa: ['suave', 'reta'],
};

const NOMES_FORMA: Record<Forma, string> = {
  reta: 'cantos retos',
  suave: 'cantos levemente arredondados',
  redonda: 'cantos bem arredondados',
  contorno: 'contornos marcados',
};

const proximidade = (a: Tom, b: Tom): number =>
  6 -
  (Math.abs(a.serio_leve - b.serio_leve) +
    Math.abs(a.discreto_ousado - b.discreto_ousado) +
    Math.abs(a.classico_atual - b.classico_atual)) *
    0.8;

/** 0 = iguais; 1 = diferentes em tudo que a pessoa vê. */
export function distancia(a: Direcao, b: Direcao): number {
  const pa = acharPar(a.tipo);
  const pb = acharPar(b.tipo);
  let d = 0;
  if (a.partido !== b.partido) d += 0.35;
  if (a.paleta.estrategia !== b.paleta.estrategia) d += 0.2;
  if (pa.classe !== pb.classe) d += 0.2;
  else if (pa.id !== pb.id) d += 0.1;
  if (a.forma !== b.forma) d += 0.08;
  if (a.motivo !== b.motivo) d += 0.07;
  const dh = Math.abs(a.paleta.matiz - b.paleta.matiz);
  d += (Math.min(dh, 360 - dh) / 180) * 0.1;
  return d;
}

export function explicar(d: Direcao, b: BriefEfetivo): Direcao {
  const p = PARTIDOS[d.partido];
  const par = acharPar(d.tipo);
  const just: string[] = [];
  if (p.objetivos.includes(b.objetivo))
    just.push(`A composição “${p.nome}” ajuda o objetivo: ${p.efeito.charAt(0).toLowerCase()}${p.efeito.slice(1)}`);
  else
    just.push(
      `A composição “${p.nome}” abre um caminho diferente: ${p.efeito.charAt(0).toLowerCase()}${p.efeito.slice(1)}`,
    );
  if (SETORES[b.setor].partidos.includes(d.partido))
    just.push(`Combina com o setor (${SETORES[b.setor].nome}): organiza bem esse tipo de conteúdo.`);
  just.push(`Letra: ${par.porque}.`);
  just.push(
    b.corMarca
      ? `Cor: ${NOMES_COR[d.paleta.estrategia].toLowerCase()}, a partir da cor da marca.`
      : `Cor: ${NOMES_COR[d.paleta.estrategia].toLowerCase()}. O tom é um ponto de partida, não um significado fixo.`,
  );
  if (b.restricoes.leituraReforcada) just.push('Leitura reforçada: texto maior e contraste mais alto.');
  if (b.referencias.some((r) => r.gosto.trim()))
    just.push('As referências foram tratadas como intenção. Nenhuma página foi aberta ou copiada.');

  const riscos = [p.risco];
  if (par.caixaAlta) riscos.push('Título em maiúsculas é mais lento de ler: use até 8 palavras.');
  if (par.classe === 'larga') riscos.push('Letra larga ocupa espaço: prefira palavras curtas no título.');
  if (d.paleta.estrategia === 'noite')
    riscos.push('Texto claro em fundo escuro cansa algumas pessoas em leituras longas.');
  if (d.densidade === 'compacta') riscos.push('Pouco espaço entre blocos: confira a separação no celular.');
  const baixos = medirPaleta(d.paleta).filter((m) => m.valor < m.minimo);
  for (const m of baixos) riscos.push(`Contraste insuficiente em “${m.par}”: ${m.valor.toFixed(1)} de ${m.minimo}.`);

  const tipo = par.nome.split(' + ')[0];
  return {
    ...d,
    nome: `${p.nome} em ${tipo}`,
    justificativa: just,
    efeito: p.efeito,
    concessoes: [p.concessao],
    riscos,
  };
}

const ids = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

/**
 * Propõe direções: pontua combinações pelo briefing e depois escolhe um grupo
 * em que composição, estratégia de cor e classe de letra nunca se repetem.
 */
export function proporDirecoes(b: BriefEfetivo, semente: number, quantas = 4): Direcao[] {
  const r = sorteio(hashTexto(`${b.nome}|${b.oferta}|${b.setor}`) + semente * 7919);
  const setor = SETORES[b.setor];
  const matizMarca = b.corMarca ? Math.round(deHex(b.corMarca).h) : null;
  const usadosPartido = new Set<Partido>();
  const usadasCores = new Set<EstrategiaCor>();
  const usadasClasses = new Set<Par['classe']>();
  const usadosMotivos = new Set<Motivo>();
  const usadasFormas = new Set<Forma>();
  const saida: Direcao[] = [];
  // Um sorteio por peça. Cada pedido de "outras direções" aumenta o peso do acaso.
  const peso = semente === 0 ? 0.6 : 5;
  const acaso = new Map<string, number>();
  for (const k of [...ids(PARTIDOS), ...ids(TOM_COR), ...PARES.map((x) => x.id)]) acaso.set(k, r() * peso);

  for (let n = 0; n < quantas; n++) {
    let melhor: { pontos: number; partido: Partido; cor: EstrategiaCor; par: Par } | null = null;
    for (const partido of ids(PARTIDOS)) {
      if (usadosPartido.has(partido)) continue;
      const dp = PARTIDOS[partido];
      let pp = proximidade(dp.tom, b.tom);
      if (dp.objetivos.includes(b.objetivo)) pp += 3;
      if (setor.partidos.includes(partido)) pp += 2.5;
      for (const cor of ids(TOM_COR)) {
        if (usadasCores.has(cor)) continue;
        for (const par of PARES) {
          if (usadasClasses.has(par.classe)) continue;
          let pontos = pp + proximidade(TOM_COR[cor], b.tom) * 0.8 + proximidade(par.tom, b.tom) * 0.8;
          pontos += proximidade(par.tom, dp.tom) * 0.25;
          if (b.restricoes.leituraReforcada) {
            if (par.classe === 'legivel') pontos += 3;
            if (par.caixaAlta) pontos -= 4;
            if (cor === 'noite') pontos -= 1.5;
          }
          if (partido === 'cartaz' && b.oferta.length > 70) pontos -= 3;
          pontos += (acaso.get(partido) ?? 0) + (acaso.get(cor) ?? 0) + (acaso.get(par.id) ?? 0);
          if (!melhor || pontos > melhor.pontos) melhor = { pontos, partido, cor, par };
        }
      }
    }
    if (!melhor) break;
    const { partido, cor, par, pontos } = melhor;
    const matiz = matizMarca ?? (setor.matizes[(n + semente) % setor.matizes.length] as number);
    const motivo =
      setor.motivos.find((m) => !usadosMotivos.has(m)) ??
      (['fios', 'arcos', 'colinas', 'blocos', 'reticula', 'folhas'] as Motivo[]).find((m) => !usadosMotivos.has(m)) ??
      'fios';
    const forma = FORMAS[partido].find((f) => !usadasFormas.has(f)) ?? (FORMAS[partido][0] as Forma);
    usadosPartido.add(partido);
    usadasCores.add(cor);
    usadasClasses.add(par.classe);
    usadosMotivos.add(motivo);
    usadasFormas.add(forma);
    saida.push(
      explicar(
        {
          id: `d${semente}-${n}-${hashTexto(partido + cor + par.id).toString(36)}`,
          nome: '',
          partido,
          paleta: gerarPaleta(cor, matiz, 1, b.restricoes.leituraReforcada, b.corMarca),
          tipo: par.id,
          escala: b.restricoes.leituraReforcada ? 1.12 : 1,
          forma,
          motivo,
          densidade: PARTIDOS[partido].densidade,
          pontos: Math.round(pontos * 10) / 10,
          justificativa: [],
          efeito: '',
          concessoes: [],
          riscos: [],
          semente: Math.floor(r() * 100000),
        },
        b,
      ),
    );
  }
  return saida.sort((x, y) => y.pontos - x.pontos);
}

/** Junta partes de direções diferentes em uma nova. */
export function combinar(
  partes: { composicao: Direcao; cor: Direcao; letra: Direcao; forma: Direcao },
  b: BriefEfetivo,
): Direcao {
  const nova = explicar(
    {
      ...partes.composicao,
      id: `c-${hashTexto(
        Object.values(partes)
          .map((x) => x.id)
          .join('|'),
      ).toString(36)}`,
      paleta: structuredClone(partes.cor.paleta),
      tipo: partes.letra.tipo,
      escala: partes.letra.escala,
      forma: partes.forma.forma,
      motivo: partes.forma.motivo,
    },
    b,
  );
  return { ...nova, nome: `${nova.nome} (combinada)` };
}

export interface Ajustes {
  matiz?: number;
  croma?: number;
  estrategia?: EstrategiaCor;
  tipo?: string;
  forma?: Forma;
  densidade?: Densidade;
  motivo?: Motivo;
  escala?: number;
}

/** Ajusta uma direção. A paleta é refeita, então o contraste é corrigido de novo. */
export function ajustar(d: Direcao, a: Ajustes, b: BriefEfetivo): Direcao {
  const mexeuCor = a.matiz !== undefined || a.croma !== undefined || a.estrategia !== undefined;
  const { matiz, croma, estrategia, ...resto } = a;
  const paleta = mexeuCor
    ? gerarPaleta(
        estrategia ?? d.paleta.estrategia,
        matiz ?? d.paleta.matiz,
        croma ?? 1,
        b.restricoes.leituraReforcada,
        matiz === undefined ? b.corMarca : '',
      )
    : d.paleta;
  return explicar({ ...d, ...resto, paleta }, b);
}

export const descreverForma = (f: Forma) => NOMES_FORMA[f];

export function compararDirecoes(a: Direcao, b: Direcao): { item: string; a: string; b: string }[] {
  const linhas: [string, (d: Direcao) => string][] = [
    ['Composição', (d) => PARTIDOS[d.partido].descricao],
    ['Cor', (d) => NOMES_COR[d.paleta.estrategia]],
    ['Letra', (d) => acharPar(d.tipo).nome],
    ['Forma', (d) => NOMES_FORMA[d.forma]],
    ['Espaço', (d) => ({ ampla: 'Amplo', media: 'Médio', compacta: 'Compacto' })[d.densidade]],
    ['Efeito', (d) => d.efeito],
    ['O que se perde', (d) => d.concessoes.join(' ')],
    ['Riscos de leitura', (d) => d.riscos.join(' ')],
  ];
  return linhas.map(([item, f]) => ({ item, a: f(a), b: f(b) }));
}
