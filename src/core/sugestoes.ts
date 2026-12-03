import { PARTIDOS } from './direcoes.ts';
import { acharPar } from './fontes.ts';
import { gerarPaleta, medirPaleta } from './paleta.ts';
import { ACAO } from './setores.ts';
import { mudarSecao, NOMES_SECAO } from './site.ts';
import type { BriefEfetivo, Direcao, Prioridade, Site } from './tipos.ts';

export interface Sugestao {
  id: string;
  prioridade: Prioridade;
  titulo: string;
  porque: string;
  concessao: string;
  /** Ausente quando só a pessoa pode resolver. */
  aplicar?: () => { site: Site; direcao: Direcao };
}

const ORDEM: Record<Prioridade, number> = { imprescindivel: 0, recomendada: 1, opcional: 2 };

/** Sugestões sobre o protótipo. Nenhuma reduz contraste, tamanho de texto ou área de toque. */
export function sugerir(b: BriefEfetivo, d: Direcao, site: Site): Sugestao[] {
  const s: Sugestao[] = [];
  const hero = site.secoes.find((x) => x.tipo === 'hero');
  const acao = site.secoes.find((x) => x.tipo === 'acao');
  const par = acharPar(d.tipo);
  const ruins = medirPaleta(d.paleta).filter((m) => m.valor < m.minimo);

  if (ruins.length)
    s.push({
      id: 'contraste',
      prioridade: 'imprescindivel',
      titulo: 'Corrigir pares de cor com pouco contraste',
      porque: `${ruins.map((m) => `${m.par}: ${m.valor.toFixed(1)}, mínimo ${m.minimo}`).join('; ')}.`,
      concessao: 'Algumas cores ficam mais claras ou mais escuras.',
      aplicar: () => ({
        site,
        direcao: { ...d, paleta: gerarPaleta(d.paleta.estrategia, d.paleta.matiz, 1, b.restricoes.leituraReforcada) },
      }),
    });
  if (hero && !hero.titulo.trim())
    s.push({
      id: 'titulo-vazio',
      prioridade: 'imprescindivel',
      titulo: 'Escrever o título da abertura',
      porque: 'Sem título, a página não diz o que oferece e leitores de tela perdem o ponto de partida.',
      concessao: 'Nenhuma.',
      aplicar: () => ({ site: mudarSecao(site, hero.id, { titulo: b.oferta }), direcao: d }),
    });
  if (acao?.oculta)
    s.push({
      id: 'acao-oculta',
      prioridade: 'imprescindivel',
      titulo: 'Mostrar a chamada final',
      porque: `O objetivo do site depende da ação “${ACAO[b.objetivo].botao}”.`,
      concessao: 'A página fica um pouco mais longa.',
      aplicar: () => ({ site: mudarSecao(site, acao.id, { oculta: false }), direcao: d }),
    });
  if (hero && hero.titulo.length > 70)
    s.push({
      id: 'titulo-longo',
      prioridade: par.caixaAlta || d.partido === 'cartaz' ? 'imprescindivel' : 'recomendada',
      titulo: 'Encurtar o título da abertura',
      porque: `Ele tem ${hero.titulo.length} letras. Em letra grande, ocupa quase toda a tela do celular.`,
      concessao: 'O detalhe vai para o texto de apoio.',
    });
  if (b.restricoes.leituraReforcada && par.caixaAlta)
    s.push({
      id: 'maiusculas',
      prioridade: 'recomendada',
      titulo: 'Trocar a letra em maiúsculas',
      porque: 'O briefing pede leitura reforçada, e maiúsculas são mais lentas de ler.',
      concessao: 'O título perde um pouco de impacto.',
      aplicar: () => ({ site, direcao: { ...d, tipo: 'claro' } }),
    });
  const exemplos = site.secoes.filter((x) => x.exemplo && !x.oculta);
  if (exemplos.length)
    s.push({
      id: 'exemplos',
      prioridade: 'recomendada',
      titulo: 'Trocar os textos de exemplo',
      porque: `Ainda são exemplos: ${exemplos.map((x) => NOMES_SECAO[x.tipo]).join(', ')}.`,
      concessao: 'Exige tempo de escrita e conferência.',
    });
  if (!b.contato.trim())
    s.push({
      id: 'contato',
      prioridade: 'recomendada',
      titulo: 'Informar um contato verdadeiro',
      porque: 'O visitante precisa de um caminho além do formulário.',
      concessao: 'Nenhuma.',
    });
  const perguntas = site.secoes.find((x) => x.tipo === 'perguntas');
  if (perguntas?.oculta && (b.objetivo === 'agendar' || b.objetivo === 'inscrever'))
    s.push({
      id: 'perguntas',
      prioridade: 'recomendada',
      titulo: 'Mostrar as perguntas comuns',
      porque: 'Quem vai se comprometer com data ou inscrição costuma ter dúvidas antes.',
      concessao: 'A página fica mais longa.',
      aplicar: () => ({ site: mudarSecao(site, perguntas.id, { oculta: false }), direcao: d }),
    });
  if (!PARTIDOS[d.partido].objetivos.includes(b.objetivo))
    s.push({
      id: 'composicao',
      prioridade: 'opcional',
      titulo: 'Testar uma composição mais próxima do objetivo',
      porque: `“${PARTIDOS[d.partido].nome}” não é a mais direta para este objetivo. Pode ser uma escolha consciente.`,
      concessao: 'Você troca personalidade por rapidez, ou o contrário.',
    });
  if (d.densidade === 'compacta')
    s.push({
      id: 'espaco',
      prioridade: 'opcional',
      titulo: 'Dar mais espaço entre blocos',
      porque: 'O espaço atual é compacto.',
      concessao: 'Cabe menos conteúdo por tela.',
      aplicar: () => ({ site, direcao: { ...d, densidade: 'media' } }),
    });
  return s.sort((x, y) => ORDEM[x.prioridade] - ORDEM[y.prioridade]);
}
