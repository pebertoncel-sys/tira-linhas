import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import {
  type ArquivoLido,
  aplicarTrocas,
  diferenca,
  type LinhaDif,
  limitarTotal,
  revisarArquivosAosPoucos,
} from '../src/audit/estatico.ts';
import { FONTE } from '../src/audit/fontes.ts';
import type { Achado, Correcao } from '../src/core/tipos.ts';
import { caminhoSeguro, DADOS, ErroUsuario, impressao } from './caminhos.ts';
import { mudancasGit } from './git.ts';
import { gravarInteiro } from './projetos.ts';

const PULAR = new Set(['node_modules', 'dist', 'build', 'vendor', 'coverage']);
const MAX_ARQUIVOS = 300;
const MAX_TAMANHO = 1_500_000;
const MAX_TOTAL = 20_000;
/** Pastas visitadas na listagem: protege contra árvores enormes com poucos arquivos. */
const MAX_PASTAS = 5_000;
const MAX_PROFUNDIDADE = 40;
/** Soma dos arquivos lidos para revisão. Medido em docs/AVALIACAO.md. */
export const ORCAMENTO_LEITURA = 48 * 1024 * 1024;
/** Tempo para listar e ler; depois disso, o que foi lido é revisado e o resto fica no aviso. */
export const TEMPO_LEITURA_MS = 30_000;

export interface OpcoesRevisao {
  /** Cancela a leitura quando a pessoa para ou fecha a conexão. */
  sinal?: AbortSignal;
  orcamento?: number;
  tempoMs?: number;
  agora?: () => number;
}

export interface Revisao {
  paginas: string[];
  achados: Achado[];
  limites: string[];
  git: boolean;
  gitMudados?: string[];
}

export interface Feita {
  id: string;
  arquivo: string;
  hashDepois: string;
  copia: string;
  resumo: string;
}

export interface Sessao {
  raiz: string;
  achados: Achado[];
  feitas: Feita[];
  /** Conta as revisões desta sessão: só a mais nova grava o resultado. */
  vez?: number;
}

export const INTERROMPIDA = 'Revisão interrompida.';
function conferirSinal(sinal?: AbortSignal) {
  if (sinal?.aborted) throw new ErroUsuario(INTERROMPIDA, 499);
}

interface Listagem {
  todos: string[];
  pulados: string[];
  atalhos: number;
  parou: string;
}

async function listar(raiz: string, sinal: AbortSignal | undefined, venceu: () => boolean): Promise<Listagem> {
  const l: Listagem = { todos: [], pulados: [], atalhos: 0, parou: '' };
  let pastas = 0;
  const ir = async (rel: string, nivel: number): Promise<void> => {
    conferirSinal(sinal);
    if (l.parou) return;
    if (++pastas > MAX_PASTAS) l.parou = `a pasta tem mais de ${MAX_PASTAS} subpastas`;
    else if (venceu()) l.parou = 'o tempo de leitura acabou';
    if (l.parou) return;
    const itens = await readdir(path.join(raiz, rel), { withFileTypes: true }).catch((e: NodeJS.ErrnoException) => {
      const motivo = ['EACCES', 'EPERM'].includes(e.code ?? '') ? 'sem permissão' : 'não pôde ser lida';
      l.pulados.push(`${rel || 'pasta principal'} (${motivo})`);
      return [];
    });
    for (const d of itens) {
      if (l.todos.length >= MAX_TOTAL) return;
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.name.startsWith('.')) continue;
      // Atalhos e junções não são seguidos: podem apontar para fora da pasta.
      if (d.isSymbolicLink()) {
        l.atalhos++;
        continue;
      }
      if (d.isDirectory()) {
        if (PULAR.has(d.name)) l.pulados.push(r);
        else if (nivel >= MAX_PROFUNDIDADE) l.pulados.push(`${r} (fundo demais)`);
        else await ir(r, nivel + 1);
      } else if (d.isFile()) l.todos.push(r);
    }
  };
  await ir('', 0);
  return l;
}

/** Caminho de rede (\\servidor\pasta, //servidor/pasta, \\?\UNC\…): abrir faria acesso pela rede. */
const deRede = (c: string) => /^[\\/]{2}/.test(c);
const NA_REDE = 'Esta é uma pasta na rede. O Tira-linhas só lê pastas deste computador: copie o site para cá.';

export async function abrirPasta(caminho: string): Promise<string> {
  const limpo = caminho.trim().replace(/^"|"$/g, '');
  // Antes de qualquer acesso ao disco: nem o realpath pode tocar a rede.
  if (deRede(limpo)) throw new ErroUsuario(NA_REDE);
  if (!path.isAbsolute(limpo))
    throw new ErroUsuario('Escreva o caminho completo da pasta, por exemplo C:\\sites\\meu-site.');
  const real = await realpath(limpo).catch(() => {
    throw new ErroUsuario('Pasta não encontrada. Confira o caminho.', 404);
  });
  // Atalho ou junção local que leva a uma pasta na rede: nada é lido dali.
  if (deRede(real)) throw new ErroUsuario(NA_REDE);
  if (!(await stat(real)).isDirectory()) throw new ErroUsuario('O caminho é de um arquivo. Informe a pasta.');
  if (path.parse(real).root === real) throw new ErroUsuario('Informe a pasta do site, não o disco inteiro.');
  return real;
}

/** Mais perto da raiz primeiro e HTML antes do resto: o index.html da raiz nunca fica de fora. */
const ordemDeLeitura = (a: string, b: string) =>
  a.split('/').length - b.split('/').length ||
  Number(!/\.html?$/i.test(a)) - Number(!/\.html?$/i.test(b)) ||
  a.localeCompare(b);

const utf8 = new TextDecoder('utf-8', { fatal: true });
const ehUtf8 = (b: Buffer) => {
  try {
    utf8.decode(b);
    return true;
  } catch {
    return false;
  }
};

export async function revisarPasta(s: Sessao, opcoes: OpcoesRevisao = {}): Promise<Revisao> {
  const { sinal, orcamento = ORCAMENTO_LEITURA, tempoMs = TEMPO_LEITURA_MS, agora = Date.now } = opcoes;
  const inicio = agora();
  const venceu = () => agora() - inicio > tempoMs;
  const { todos, pulados, atalhos, parou } = await listar(s.raiz, sinal, venceu);
  const limites: string[] = [];
  if (parou) limites.push(`A listagem parou porque ${parou}; parte da pasta não foi vista.`);
  const alvo = todos.filter((f) => /\.(html?|css|jsx|tsx|vue|scss|less)$/i.test(f)).sort(ordemDeLeitura);
  if (todos.length >= MAX_TOTAL)
    limites.push(`A pasta tem mais de ${MAX_TOTAL} arquivos; a leitura parou nesse ponto.`);
  if (alvo.length > MAX_ARQUIVOS)
    limites.push(`Só os primeiros ${MAX_ARQUIVOS} de ${alvo.length} arquivos HTML, CSS e de código-fonte foram lidos.`);
  if (!alvo.length) limites.push('Nenhum arquivo HTML ou CSS foi encontrado nesta pasta.');
  const lidos: ArquivoLido[] = [];
  const naoUtf8 = new Set<string>();
  const falhas: string[] = [];
  let usados = 0;
  let semOrcamento = 0;
  for (const f of alvo.slice(0, MAX_ARQUIVOS)) {
    conferirSinal(sinal);
    if (venceu()) {
      limites.push(`O tempo de leitura acabou; ${alvo.length - lidos.length} arquivo(s) não foram lidos.`);
      break;
    }
    try {
      const real = await caminhoSeguro(s.raiz, f);
      const tam = (await stat(real)).size;
      if (tam > MAX_TAMANHO) {
        limites.push(`${f} não foi lido: passa de 1,5 MB.`);
        continue;
      }
      if (usados + tam > orcamento) {
        semOrcamento++;
        continue;
      }
      const b = await readFile(real);
      usados += b.length;
      if (!ehUtf8(b)) naoUtf8.add(f);
      lidos.push({ caminho: f, texto: b.toString('utf8'), hash: impressao(b) });
    } catch {
      // Arquivo em uso, apagado no meio da leitura ou sem permissão: segue com os outros.
      falhas.push(f);
    }
  }
  if (semOrcamento)
    limites.push(
      `${semOrcamento} arquivo(s) não foram lidos para não passar de ${Math.round(orcamento / 1024 / 1024)} MB por revisão.`,
    );
  if (falhas.length)
    limites.push(
      `${falhas.length} arquivo(s) não puderam ser lidos (em uso ou sem permissão): ${falhas.slice(0, 5).join(', ')}${falhas.length > 5 ? '…' : ''}.`,
    );
  if (naoUtf8.size)
    limites.push(
      `${naoUtf8.size} arquivo(s) não estão em UTF-8 e não recebem correção automática, para não estragar os acentos.`,
    );
  const fonte = todos.filter((f) => /\.(svelte|astro|php|ejs|hbs)$/i.test(f)).length;
  if (fonte)
    limites.push(
      `${fonte} arquivo(s) Svelte, Astro, PHP, EJS ou Handlebars não foram revisados. Revise também o HTML gerado.`,
    );
  if (lidos.some((a) => FONTE.test(a.caminho)))
    limites.push('JSX, Vue, SCSS e LESS foram lidos antes de compilar: o que aparece deles é hipótese, sem correção.');
  if (pulados.length)
    limites.push(
      `Pastas puladas: ${pulados.slice(0, 6).join(', ')}${pulados.length > 6 ? ` e mais ${pulados.length - 6}` : ''}.`,
    );
  if (atalhos) limites.push(`${atalhos} atalho(s) ou junção(ões) não foram seguidos.`);
  limites.push('Scripts não são analisados por dentro. Menus e telas abertos por script pedem revisão manual.');
  conferirSinal(sinal);
  const vez = (s.vez ?? 0) + 1;
  s.vez = vez;
  // Um arquivo por vez, cedendo a vez ao servidor entre eles: Parar e outros pedidos são atendidos no meio.
  const brutos = await revisarArquivosAosPoucos(lidos, new Set(todos), async () => {
    await new Promise((ok) => setImmediate(ok));
    conferirSinal(sinal);
  });
  const corte = limitarTotal(brutos);
  if (corte.resumidas)
    limites.push(
      `Foram listados ${corte.listados} de ${corte.ocorrencias} achados; o resto aparece resumido por regra, no fim da lista.`,
    );
  const achados = corte.achados.map((a) => {
    if (!naoUtf8.has(a.arquivo) || !a.correcao) return a;
    const { correcao: _, ...sem } = a;
    return sem;
  });
  // Lê o índice do Git como arquivo. Rodar o git aqui poderia executar comandos configurados na pasta.
  const g = await mudancasGit(s.raiz, { sinal }).catch((e) => {
    if (sinal?.aborted) throw e;
    return { mudados: [], apagados: [], naoConferidos: [], avisos: ['A lista de mudanças do Git não pôde ser lida.'] };
  });
  conferirSinal(sinal);
  limites.push(...g.avisos.filter(Boolean));
  // Uma revisão mais nova da mesma sessão já começou: esta não grava por cima dela.
  if (s.vez === vez) s.achados = achados;
  return {
    paginas: lidos.filter((a) => /\.html?$/i.test(a.caminho)).map((a) => a.caminho),
    achados,
    limites,
    git: await stat(path.join(s.raiz, '.git')).then(
      () => true,
      () => false,
    ),
    gitMudados: [
      ...g.mudados,
      ...g.apagados.map((a) => `${a} (apagado)`),
      ...g.naoConferidos.map((a) => `${a} (não conferido)`),
    ],
  };
}

interface Preparada {
  real: string;
  c: Correcao;
  antes: string;
  depois: string;
}

async function preparar(s: Sessao, id: string, textoPessoa: string): Promise<Preparada> {
  const c = s.achados.find((a) => a.id === id)?.correcao;
  if (!c) throw new ErroUsuario('Esta correção não existe mais. Revise de novo.', 404);
  const real = await caminhoSeguro(s.raiz, c.arquivo);
  const b = await readFile(real);
  if (impressao(b) !== c.hash)
    throw new ErroUsuario(`“${c.arquivo}” mudou desde a revisão. Nada foi alterado. Revise de novo.`, 409);
  const antes = b.toString('utf8');
  const obrigatorio = c.pedeTexto && !c.pedeTexto.rotulo.includes('vazio');
  if (obrigatorio && !textoPessoa.trim()) throw new ErroUsuario(`Preencha: ${c.pedeTexto?.rotulo}.`);
  return { real, c, antes, depois: aplicarTrocas(antes, c, textoPessoa.trim()) };
}

export async function verCorrecao(s: Sessao, id: string, texto: string): Promise<{ dif: LinhaDif[] }> {
  const { antes, depois } = await preparar(s, id, texto);
  return { dif: diferenca(antes, depois) };
}

let fila: Promise<unknown> = Promise.resolve();
/** Uma gravação por vez, para duas correções no mesmo arquivo não se perderem. */
function umaPorVez<T>(f: () => Promise<T>): Promise<T> {
  const t = fila.then(f);
  fila = t.catch(() => undefined);
  return t;
}

export const fazerCorrecao = (s: Sessao, id: string, texto: string): Promise<Feita> =>
  umaPorVez(() => gravarCorrecao(s, id, texto));

export const desfazerCorrecao = (s: Sessao, id: string): Promise<void> => umaPorVez(() => voltarCorrecao(s, id));

async function gravarCorrecao(s: Sessao, id: string, texto: string): Promise<Feita> {
  const { real, c, depois } = await preparar(s, id, texto);
  const marca = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const copia = path.join(DADOS, 'copias', marca, path.basename(real));
  await mkdir(path.dirname(copia), { recursive: true });
  await copyFile(real, copia);
  await gravarInteiro(real, depois);
  const feita: Feita = { id: marca, arquivo: c.arquivo, hashDepois: impressao(depois), copia, resumo: c.resumo };
  s.feitas.push(feita);
  return feita;
}

async function voltarCorrecao(s: Sessao, id: string): Promise<void> {
  const f = s.feitas.find((x) => x.id === id);
  if (!f) throw new ErroUsuario('Correção não encontrada nesta sessão.', 404);
  const real = await caminhoSeguro(s.raiz, f.arquivo);
  if (impressao(await readFile(real)) !== f.hashDepois)
    throw new ErroUsuario(
      `“${f.arquivo}” mudou depois desta correção. Desfaça primeiro as mais novas. Cópia guardada em ${f.copia}`,
      409,
    );
  await gravarInteiro(real, await readFile(f.copia));
  s.feitas = s.feitas.filter((x) => x !== f);
}
