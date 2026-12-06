/** Modelo de dados. Nada aqui depende de navegador, servidor ou interface. */

export type Setor =
  | 'alimentacao'
  | 'saude'
  | 'educacao'
  | 'profissional'
  | 'loja'
  | 'cultura'
  | 'tecnologia'
  | 'comunidade'
  | 'hospedagem'
  | 'outro';

export type Objetivo = 'vender' | 'contato' | 'agendar' | 'informar' | 'portfolio' | 'inscrever';

/** Cada eixo vai de -2 (primeira palavra) a 2 (segunda palavra). */
export interface Tom {
  serio_leve: number;
  discreto_ousado: number;
  classico_atual: number;
}

export interface Referencia {
  nome: string;
  gosto: string;
}

export interface Restricoes {
  leituraReforcada: boolean;
  semMovimento: boolean;
  paginaUnica: boolean;
  tecnicas: string;
}

export interface Brief {
  nome: string;
  oferta: string;
  objetivo: Objetivo | '';
  setor: Setor | '';
  publico: string;
  conteudo: string;
  contato: string;
  corMarca: string;
  notasMarca: string;
  tom: Tom;
  referencias: Referencia[];
  restricoes: Restricoes;
  metrica: string;
}

export interface Premissa {
  campo: keyof Brief;
  valor: string;
  motivo: string;
}

export interface Alerta {
  tipo: 'contradicao' | 'copia' | 'afirmacao' | 'dados' | 'ativo';
  texto: string;
  sugestao: string;
}

export interface Pergunta {
  campo: keyof Brief;
  texto: string;
  porque: string;
}

export type BriefEfetivo = Brief & { objetivo: Objetivo; setor: Setor };

export interface AnaliseBrief {
  premissas: Premissa[];
  perguntas: Pergunta[];
  alertas: Alerta[];
  materiais: string[];
  completo: number;
  efetivo: BriefEfetivo;
}

export type Partido = 'coluna' | 'cartaz' | 'indice' | 'vitrine' | 'balcao' | 'faixa' | 'mapa';
export type EstrategiaCor = 'papel' | 'campo' | 'noite' | 'duo' | 'giz' | 'mono';
export type Motivo = 'fios' | 'arcos' | 'colinas' | 'blocos' | 'reticula' | 'folhas';
export type Forma = 'reta' | 'suave' | 'redonda' | 'contorno';
export type Densidade = 'ampla' | 'media' | 'compacta';

export interface Paleta {
  estrategia: EstrategiaCor;
  matiz: number;
  esquema: 'light' | 'dark';
  fundo: string;
  superficie: string;
  texto: string;
  textoSuave: string;
  linha: string;
  borda: string;
  acao: string;
  acaoHover: string;
  sobreAcao: string;
  destaque: string;
  campo: string;
  sobreCampo: string;
  erro: string;
  sucesso: string;
  arte: [string, string, string];
}

export interface Direcao {
  id: string;
  nome: string;
  partido: Partido;
  paleta: Paleta;
  tipo: string;
  /** Multiplica o tamanho base do texto: 1 = 17px. */
  escala: number;
  forma: Forma;
  motivo: Motivo;
  densidade: Densidade;
  pontos: number;
  justificativa: string[];
  efeito: string;
  concessoes: string[];
  riscos: string[];
  semente: number;
}

export type TipoSecao = 'hero' | 'ofertas' | 'processo' | 'sobre' | 'perguntas' | 'acao';

export interface ItemSecao {
  titulo: string;
  texto: string;
  preco?: string;
}

export interface Secao {
  id: string;
  tipo: TipoSecao;
  variante: string;
  titulo: string;
  texto: string;
  itens: ItemSecao[];
  travada: boolean;
  oculta: boolean;
  /** Verdadeiro enquanto o conteúdo for de exemplo. */
  exemplo: boolean;
  /** O briefing mudou enquanto a seção estava travada; o texto ainda é o automático antigo. */
  desatualizada?: true;
}

export interface Site {
  secoes: Secao[];
}

export interface Versao {
  id: string;
  nome: string;
  criadaEm: string;
  /** Criada pelo programa antes de uma mudança grande. */
  automatica?: true;
  direcao: Direcao;
  site: Site;
}

export interface Projeto {
  esquema: 1;
  id: string;
  nome: string;
  revisao: number;
  atualizadoEm: string;
  brief: Brief;
  direcoes: Direcao[];
  salvas: Direcao[];
  escolhida: Direcao | null;
  site: Site | null;
  versoes: Versao[];
  semente: number;
  /** Imagens da própria pessoa. O arquivo fica em dados/imagens; aqui só os dados. */
  imagens?: Imagem[];
  /** Nome da marca que o texto do protótipo usa. Se o nome mudar, o programa procura o antigo. */
  marcaNoTexto?: string;
}

export interface Imagem {
  id: string;
  /** Nome guardado: resumo do conteúdo e extensão. */
  arquivo: string;
  tipo: 'png' | 'jpg' | 'webp' | 'svg';
  /** Nome original, só para a pessoa reconhecer. */
  nome: string;
  alt: string;
  /** Enfeite: entra com alt vazio. */
  decorativa: boolean;
  licenca: string;
  /** abertura, sobre, oferta-N ou nenhum. */
  lugar: string;
}

export type Arquivos = Record<string, string>;

/* ---------- Revisão de sites ---------- */

export type Prioridade = 'imprescindivel' | 'recomendada' | 'opcional';
export type Area =
  | 'acessibilidade'
  | 'responsividade'
  | 'navegacao'
  | 'estados'
  | 'hierarquia'
  | 'consistencia'
  | 'conteudo'
  | 'desempenho'
  | 'manutencao';

export interface Achado {
  id: string;
  regra: string;
  titulo: string;
  area: Area;
  prioridade: Prioridade;
  situacao: 'confirmado' | 'hipotese';
  confianca: 'alta' | 'media' | 'baixa';
  arquivo: string;
  linha: number | null;
  evidencia: string;
  impacto: string;
  recomendacao: string;
  origem: 'codigo' | 'navegador';
  largura?: number;
  correcao?: Correcao;
}

export interface Troca {
  inicio: number;
  fim: number;
  antes: string;
  depois: string;
}

export interface Correcao {
  id: string;
  arquivo: string;
  /** Impressão digital do arquivo lido. Se mudar, a correção é recusada. */
  hash: string;
  resumo: string;
  /** O que mais pode mudar junto. */
  alcance: string;
  risco: 'baixo' | 'medio';
  trocas: Troca[];
  /** A pessoa precisa escrever um texto antes de aplicar. */
  pedeTexto?: { rotulo: string; sugestao: string };
}
