import type { LinhaDif } from '../audit/estatico.ts';
import type { Achado, Imagem, Projeto } from '../core/tipos.ts';

const meta = (n: string) => document.querySelector<HTMLMetaElement>(`meta[name="${n}"]`)?.content ?? '';
const TOKEN = meta('tl-token');
export const ORIGEM_PREVIA = meta('tl-previa');

export class ErroApi extends Error {
  status: number;
  constructor(m: string, status: number) {
    super(m);
    this.status = status;
  }
}

/** Erro de pedido cancelado pela pessoa (botão Parar). */
export const INTERROMPIDA = 'Revisão interrompida.';

async function pedir(metodo: string, rota: string, dados?: unknown, sinal?: AbortSignal): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(`/api/${rota}`, {
      method: metodo,
      headers: { 'x-tira-linhas': TOKEN, ...(dados ? { 'content-type': 'application/json' } : {}) },
      ...(dados ? { body: JSON.stringify(dados) } : {}),
      ...(sinal ? { signal: sinal } : {}),
    });
  } catch {
    if (sinal?.aborted) throw new ErroApi(INTERROMPIDA, 0);
    throw new ErroApi('O servidor local não respondeu. Confira se o terminal com “npm start” está aberto.', 0);
  }
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { erro?: string };
    throw new ErroApi(e.erro ?? 'Algo falhou.', r.status);
  }
  return r;
}

const json = async <T>(metodo: string, rota: string, dados?: unknown, sinal?: AbortSignal): Promise<T> =>
  (await pedir(metodo, rota, dados, sinal)).json() as Promise<T>;

export interface ResultadoRevisao {
  paginas: string[];
  achados: Achado[];
  limites: string[];
  git: boolean;
  /** Arquivos com mudança ainda fora do Git, lidos do índice sem rodar o git. */
  gitMudados?: string[];
}
export interface AberturaRevisao extends ResultadoRevisao {
  sessao: string | null;
  raiz: string;
  base: string;
}
export interface NaLixeira {
  item: string;
  id: string;
  nome: string;
  excluidoEm: string;
}
export interface Feita {
  id: string;
  arquivo: string;
  copia: string;
  resumo: string;
}

export const api = {
  listar: () => json<{ id: string; nome: string; atualizadoEm: string }[]>('GET', 'projetos'),
  ler: (id: string) => json<Projeto>('GET', `projetos/${id}`),
  gravar: (p: Projeto) => json<Projeto>('PUT', `projetos/${p.id}`, p),
  lixeira: (id: string) => json<{ ok: true }>('DELETE', `projetos/${id}`),
  tirarDaLixeira: (id: string) => json<{ ok: true }>('POST', 'projetos/restaurar', { id }),
  enviarImagem: (nome: string, dados: string) =>
    json<{ arquivo: string; tipo: Imagem['tipo'] }>('POST', 'imagens', { nome, dados }),
  verLixeira: () => json<NaLixeira[]>('GET', 'lixeira'),
  imagensSemUso: () => json<{ itens: { arquivo: string; bytes: number }[]; total: number }>('GET', 'imagens/sem-uso'),
  apagarImagensSemUso: (arquivos: string[]) =>
    json<{ apagadas: string[] }>('POST', 'imagens/sem-uso/apagar', { arquivos, confirmo: true }),
  restaurarItem: (item: string) => json<{ ok: true }>('POST', 'lixeira/restaurar', { item }),
  apagarDeVez: (item: string) => json<{ ok: true }>('POST', 'lixeira/apagar', { item, confirmo: true }),
  previa: (projeto: Projeto) => json<{ base: string; paginas: string[] }>('POST', 'previa', { projeto }),
  exportar: async (projeto: Projeto) => (await pedir('POST', 'exportar', { projeto })).blob(),
  revisarPasta: (pasta: string, sinal?: AbortSignal) =>
    json<AberturaRevisao>('POST', 'revisar/pasta', { pasta }, sinal),
  revisarHtml: (html: string, sinal?: AbortSignal) => json<AberturaRevisao>('POST', 'revisar/html', { html }, sinal),
  revisarDeNovo: (sessao: string, sinal?: AbortSignal) =>
    json<ResultadoRevisao>('POST', 'revisar/de-novo', { sessao }, sinal),
  verCorrecao: (sessao: string, id: string, texto: string) =>
    json<{ dif: LinhaDif[] }>('POST', 'correcao/ver', { sessao, id, texto }),
  aplicar: (sessao: string, id: string, texto: string) =>
    json<{ feita: Feita; revisao: ResultadoRevisao }>('POST', 'correcao/aplicar', {
      sessao,
      id,
      texto,
      autorizo: true,
    }),
  desfazer: (sessao: string, id: string) =>
    json<{ revisao: ResultadoRevisao }>('POST', 'correcao/desfazer', { sessao, id }),
};
