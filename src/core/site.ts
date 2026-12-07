import { lerItens, temAfirmacao } from './brief.ts';
import { ACAO, SETORES } from './setores.ts';
import type { BriefEfetivo, Direcao, Partido, Secao, Site, TipoSecao } from './tipos.ts';

export const VARIANTES: Record<TipoSecao, Record<string, string>> = {
  hero: {
    coluna: 'Coluna com nota na margem',
    cartaz: 'Cartaz com desenho',
    indice: 'Lista como título',
    vitrine: 'Mosaico',
    balcao: 'Título com formulário',
    faixa: 'Faixa dividida',
    mapa: 'Painel de orientação',
  },
  ofertas: {
    tabela: 'Lista com linhas',
    mosaico: 'Mosaico desigual',
    cartoes: 'Cartões',
    ziguezague: 'Texto e imagem alternados',
    colunas: 'Colunas de texto',
  },
  processo: { numeros: 'Números grandes', trilha: 'Trilha', colunas: 'Colunas' },
  sobre: { margem: 'Nota na margem', dividido: 'Dividido com desenho', frase: 'Frase grande' },
  perguntas: { abre: 'Abre e fecha', duas: 'Duas colunas' },
  acao: { faixa: 'Faixa de cor', caixa: 'Caixa', linha: 'Linha simples' },
};

export const NOMES_SECAO: Record<TipoSecao, string> = {
  hero: 'Abertura',
  ofertas: 'Ofertas',
  processo: 'Como funciona',
  sobre: 'Sobre',
  perguntas: 'Perguntas',
  acao: 'Chamada final',
};

type Receita = Record<TipoSecao, string> & { ordem: TipoSecao[] };

/** Cada composição tem receita e ordem próprias, para as páginas não saírem iguais. */
const RECEITAS: Record<Partido, Receita> = {
  coluna: {
    hero: 'coluna',
    ofertas: 'colunas',
    processo: 'numeros',
    sobre: 'margem',
    perguntas: 'abre',
    acao: 'linha',
    ordem: ['hero', 'sobre', 'ofertas', 'processo', 'perguntas', 'acao'],
  },
  cartaz: {
    hero: 'cartaz',
    ofertas: 'ziguezague',
    processo: 'trilha',
    sobre: 'frase',
    perguntas: 'duas',
    acao: 'faixa',
    ordem: ['hero', 'sobre', 'ofertas', 'processo', 'perguntas', 'acao'],
  },
  indice: {
    hero: 'indice',
    ofertas: 'tabela',
    processo: 'colunas',
    sobre: 'margem',
    perguntas: 'duas',
    acao: 'linha',
    ordem: ['hero', 'ofertas', 'processo', 'sobre', 'perguntas', 'acao'],
  },
  vitrine: {
    hero: 'vitrine',
    ofertas: 'mosaico',
    processo: 'colunas',
    sobre: 'dividido',
    perguntas: 'abre',
    acao: 'faixa',
    ordem: ['hero', 'ofertas', 'sobre', 'processo', 'perguntas', 'acao'],
  },
  balcao: {
    hero: 'balcao',
    ofertas: 'cartoes',
    processo: 'trilha',
    sobre: 'dividido',
    perguntas: 'abre',
    acao: 'linha',
    ordem: ['hero', 'processo', 'ofertas', 'perguntas', 'sobre', 'acao'],
  },
  faixa: {
    hero: 'faixa',
    ofertas: 'colunas',
    processo: 'numeros',
    sobre: 'dividido',
    perguntas: 'abre',
    acao: 'faixa',
    ordem: ['hero', 'ofertas', 'processo', 'sobre', 'perguntas', 'acao'],
  },
  mapa: {
    hero: 'mapa',
    ofertas: 'cartoes',
    processo: 'colunas',
    sobre: 'margem',
    perguntas: 'abre',
    acao: 'caixa',
    ordem: ['hero', 'ofertas', 'processo', 'perguntas', 'sobre', 'acao'],
  },
};

function conteudo(tipo: TipoSecao, b: BriefEfetivo, ofertaInformada: boolean): Omit<Secao, 'variante'> {
  const s = SETORES[b.setor];
  const doCliente = lerItens(b.conteudo).filter((i) => !temAfirmacao(`${i.titulo} ${i.texto}`));
  const itens = doCliente.length ? doCliente : s.itens;
  const nomes = itens.slice(0, 3).map((i) => i.titulo);
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : (nomes[0] ?? '');
  const base = { id: tipo, tipo, itens: [], travada: false, oculta: false, exemplo: false };
  switch (tipo) {
    case 'hero':
      return { ...base, titulo: b.oferta, texto: `${lista}.`, exemplo: !ofertaInformada };
    case 'ofertas':
      return { ...base, titulo: s.ofertasTitulo, texto: '', itens, exemplo: !doCliente.length };
    case 'processo':
      return { ...base, titulo: 'Como funciona', texto: '', itens: s.processo, exemplo: true };
    case 'sobre':
      return {
        ...base,
        titulo: `Sobre ${b.nome}`,
        texto:
          'Aqui entra a história verdadeira: quem faz, onde e por quê. Escolha um fato que o visitante possa conferir.',
        exemplo: true,
      };
    case 'perguntas':
      return { ...base, titulo: 'Perguntas comuns', texto: '', itens: s.perguntas, exemplo: true };
    case 'acao':
      return { ...base, titulo: ACAO[b.objetivo].titulo, texto: ACAO[b.objetivo].texto };
  }
}

/**
 * Variação dentro da composição: as seções de baixo trocam de formato conforme a semente da direção.
 * A abertura e as ofertas ficam fixas: são o que distingue uma composição da outra, e as páginas
 * internas repetem as ofertas. As opções são só as que combinam com o caráter de cada composição.
 */
export const ALTERNATIVAS: Record<Partido, Partial<Record<TipoSecao, string[]>>> = {
  coluna: { processo: ['numeros', 'colunas'], sobre: ['margem', 'frase'], acao: ['linha', 'caixa'] },
  cartaz: { processo: ['trilha', 'numeros'], sobre: ['frase', 'margem'], perguntas: ['duas', 'abre'] },
  indice: {
    processo: ['colunas', 'numeros'],
    sobre: ['margem', 'frase'],
    perguntas: ['duas', 'abre'],
    acao: ['linha', 'caixa'],
  },
  vitrine: {
    processo: ['colunas', 'trilha'],
    sobre: ['dividido', 'frase'],
    perguntas: ['abre', 'duas'],
    acao: ['faixa', 'caixa'],
  },
  balcao: {
    processo: ['trilha', 'numeros'],
    sobre: ['dividido', 'margem'],
    perguntas: ['abre', 'duas'],
    acao: ['linha', 'caixa'],
  },
  faixa: { processo: ['numeros', 'trilha'], sobre: ['dividido', 'frase'], perguntas: ['abre', 'duas'] },
  mapa: {
    processo: ['colunas', 'trilha'],
    sobre: ['margem', 'dividido'],
    perguntas: ['abre', 'duas'],
    acao: ['caixa', 'linha'],
  },
};
/** Cada tipo de seção usa um "dígito" diferente da semente, para as escolhas não andarem juntas. */
const DIGITO: Partial<Record<TipoSecao, number>> = { processo: 1, sobre: 2, perguntas: 4, acao: 8 };

export function varianteDa(d: Direcao, tipo: TipoSecao): string {
  const r = RECEITAS[d.partido];
  const alt = ALTERNATIVAS[d.partido][tipo];
  if (!alt?.length) return r[tipo];
  return alt[Math.floor(Math.abs(d.semente) / (DIGITO[tipo] ?? 1)) % alt.length] ?? r[tipo];
}

/**
 * Monta as seções. Seções travadas ficam como estão. Textos já editados
 * (exemplo = false e diferentes do padrão) também são mantidos.
 */
export function montarSite(b: BriefEfetivo, d: Direcao, anterior: Site | null, ofertaInformada = true): Site {
  const r = RECEITAS[d.partido];
  const novas = r.ordem.map((tipo): Secao => {
    const velha = anterior?.secoes.find((s) => s.tipo === tipo);
    if (velha?.travada) return velha;
    const c = conteudo(tipo, b, ofertaInformada);
    const variante = varianteDa(d, tipo);
    return velha ? { ...velha, variante } : { ...c, variante };
  });
  // Seções que a nova composição não usa continuam, para não perder trabalho.
  const sobras = (anterior?.secoes ?? []).filter((s) => !r.ordem.includes(s.tipo));
  if (sobras.length) novas.splice(-1, 0, ...sobras);
  return { secoes: novas };
}

type Texto = Pick<Secao, 'titulo' | 'texto' | 'itens'>;
const mesmoTexto = (a: Texto, b: Texto) =>
  a.titulo === b.titulo && a.texto === b.texto && JSON.stringify(a.itens) === JSON.stringify(b.itens);

/** Atualiza só conteúdo ainda de exemplo quando o briefing muda. */
export function atualizarConteudo(site: Site, b: BriefEfetivo, antigo: BriefEfetivo, ofertaInformada: boolean): Site {
  return {
    secoes: site.secoes.map((s) => {
      if (s.travada && s.desatualizada) return s;
      const antes = conteudo(s.tipo, antigo, ofertaInformada);
      const depois = conteudo(s.tipo, b, ofertaInformada);
      const intacta = mesmoTexto(s, antes);
      if (s.travada) return intacta && !mesmoTexto(antes, depois) ? { ...s, desatualizada: true as const } : s;
      return intacta
        ? { ...s, titulo: depois.titulo, texto: depois.texto, itens: depois.itens, exemplo: depois.exemplo }
        : s;
    }),
  };
}

export function mudarSecao(site: Site, id: string, mudanca: Partial<Secao>): Site {
  return {
    secoes: site.secoes.map((s) => {
      if (s.id !== id) return s;
      const { desatualizada, ...nova } = { ...s, ...mudanca };
      // Texto editado pela pessoa deixa de ser automático: nunca é trocado ao destravar.
      return desatualizada && mesmoTexto(s, nova) ? { ...nova, desatualizada } : nova;
    }),
  };
}

/** Destrava. Se o texto automático ficou para trás do briefing, atualiza. */
export function destravarSecao(site: Site, id: string, b: BriefEfetivo, ofertaInformada: boolean): Site {
  return {
    secoes: site.secoes.map((s) => {
      if (s.id !== id) return s;
      const { desatualizada, ...solta } = { ...s, travada: false };
      if (!desatualizada) return solta;
      const { titulo, texto, itens, exemplo } = conteudo(s.tipo, b, ofertaInformada);
      return { ...solta, titulo, texto, itens, exemplo };
    }),
  };
}

export function moverSecao(site: Site, id: string, passo: -1 | 1): Site {
  const i = site.secoes.findIndex((s) => s.id === id);
  const j = i + passo;
  if (i < 0 || j < 1 || j >= site.secoes.length || i === 0) return site;
  const secoes = [...site.secoes];
  const [s] = secoes.splice(i, 1);
  if (s) secoes.splice(j, 0, s);
  return { secoes };
}

export interface Mudanca {
  onde: string;
  antes: string;
  depois: string;
}

export function compararVersoes(a: { direcao: Direcao; site: Site }, b: { direcao: Direcao; site: Site }): Mudanca[] {
  const m: Mudanca[] = [];
  const add = (onde: string, antes: unknown, depois: unknown) => {
    if (antes !== depois) m.push({ onde, antes: String(antes), depois: String(depois) });
  };
  add('Composição', a.direcao.partido, b.direcao.partido);
  add('Letra', a.direcao.tipo, b.direcao.tipo);
  add('Forma', a.direcao.forma, b.direcao.forma);
  add('Desenho', a.direcao.motivo, b.direcao.motivo);
  add('Espaço', a.direcao.densidade, b.direcao.densidade);
  add('Tamanho do texto', a.direcao.escala, b.direcao.escala);
  for (const k of ['fundo', 'texto', 'acao', 'campo'] as const)
    add(`Cor: ${k}`, a.direcao.paleta[k], b.direcao.paleta[k]);
  add('Ordem', a.site.secoes.map((s) => s.id).join(' > '), b.site.secoes.map((s) => s.id).join(' > '));
  for (const s of b.site.secoes) {
    const v = a.site.secoes.find((x) => x.id === s.id);
    const nome = NOMES_SECAO[s.tipo];
    if (!v) {
      m.push({ onde: nome, antes: 'não existia', depois: 'criada' });
      continue;
    }
    add(`${nome}: formato`, VARIANTES[s.tipo][v.variante], VARIANTES[s.tipo][s.variante]);
    add(`${nome}: título`, v.titulo, s.titulo);
    add(`${nome}: texto`, v.texto, s.texto);
    add(`${nome}: visível`, v.oculta ? 'não' : 'sim', s.oculta ? 'não' : 'sim');
    if (JSON.stringify(v.itens) !== JSON.stringify(s.itens))
      m.push({
        onde: `${nome}: itens`,
        antes: `${v.itens.length} itens`,
        depois: `${s.itens.length} itens (texto mudou)`,
      });
  }
  return m;
}
