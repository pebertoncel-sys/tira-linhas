/**
 * Lista os arquivos já registrados no Git cujo conteúdo na pasta difere do índice: as mudanças
 * ainda não adicionadas com `git add`. Lê `.git/index` como arquivo; não executa o git nem nada
 * da pasta (filtros, hooks, configurações).
 *
 * Não mostra: mudanças já adicionadas (diferença entre índice e último commit), arquivos novos fora
 * do Git, mudança só de permissão e arquivos ocultos (começando com ponto). Quando não dá para
 * conferir um arquivo, ele vai para `naoConferidos`: nunca é tratado como sem mudança.
 */
import { createHash } from 'node:crypto';
import { lstat, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const MAX_INDICE = 32 * 1024 * 1024;
const MAX_CONFERIR = 3000;
/** Um arquivo maior que isto não é lido: vai para "não conferido". */
export const MAX_ARQUIVO_GIT = 64 * 1024 * 1024;
/** Soma do que é lido para comparar conteúdo, numa revisão. */
export const ORCAMENTO_GIT = 256 * 1024 * 1024;
/** Tempo máximo comparando conteúdo; o resto vai para "não conferido". */
export const TEMPO_GIT_MS = 15_000;

const TIPO_LINK = 0o120000;
const TIPO_SUBMODULO = 0o160000;

export interface EntradaIndice {
  caminho: string;
  segundos: number;
  nanos: number;
  tamanho: number;
  sha: string;
  estagio: number;
  modo: number;
  /** skip-worktree: o arquivo fica fora da pasta de propósito (checkout parcial). */
  foraDaPasta: boolean;
}

export interface Indice {
  entradas: EntradaIndice[];
  /** Assinaturas das extensões do índice, como "TREE" ou "link" (índice dividido). */
  extensoes: string[];
}

export interface MudancasGit {
  mudados: string[];
  apagados: string[];
  /** Arquivos que podem ter mudado, mas não foram conferidos (tamanho, orçamento, tempo ou erro). */
  naoConferidos: string[];
  /** Por que a lista pode estar incompleta ou não existe. */
  avisos: string[];
}

/** Lê o índice nas versões 2 e 3, com SHA-1. Devolve null se o formato não for esse ou estiver cortado. */
export function lerIndice(b: Buffer): Indice | null {
  if (b.length < 12 || b.toString('latin1', 0, 4) !== 'DIRC') return null;
  const versao = b.readUInt32BE(4);
  if (versao !== 2 && versao !== 3) return null;
  const total = b.readUInt32BE(8);
  const entradas: EntradaIndice[] = [];
  let p = 12;
  for (let k = 0; k < total; k++) {
    if (p + 62 > b.length) return null;
    const flags = b.readUInt16BE(p + 60);
    const estendido = versao === 3 && (flags & 0x4000) !== 0;
    if (estendido && p + 64 > b.length) return null;
    const flags2 = estendido ? b.readUInt16BE(p + 62) : 0;
    const inicioNome = p + 62 + (estendido ? 2 : 0);
    const fimNome = b.indexOf(0, inicioNome);
    if (fimNome < 0) return null;
    entradas.push({
      caminho: b.toString('utf8', inicioNome, fimNome),
      segundos: b.readUInt32BE(p + 8),
      nanos: b.readUInt32BE(p + 12),
      modo: b.readUInt32BE(p + 24),
      tamanho: b.readUInt32BE(p + 36),
      sha: b.toString('hex', p + 40, p + 60),
      estagio: (flags >> 12) & 3,
      foraDaPasta: (flags2 & 0x4000) !== 0,
    });
    // Cada entrada tem de 1 a 8 bytes nulos no fim, para fechar múltiplo de 8.
    const usado = fimNome - p;
    p += usado + 8 - (usado % 8);
    if (p > b.length) return null;
  }
  // Extensões: assinatura de 4 letras e tamanho; os últimos 20 bytes são o SHA-1 do índice.
  const extensoes: string[] = [];
  while (p + 8 <= b.length - 20) {
    const tam = b.readUInt32BE(p + 4);
    extensoes.push(b.toString('latin1', p, p + 4));
    p += 8 + tam;
  }
  return { entradas, extensoes };
}

const shaDoBlob = (conteudo: Buffer) =>
  createHash('sha1').update(`blob ${conteudo.length}\0`).update(conteudo).digest('hex');

/** O que o Git guarda quando converte CRLF em LF (core.autocrlf). */
const semCrlf = (b: Buffer) =>
  b.includes('\r\n') ? Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1') : b;

/**
 * Caminho do índice que pode ser mostrado: relativo, sem "..", sem barra invertida nem dois-pontos
 * (no Windows, "a\..\..\x" sairia da pasta e "a:b" abriria um fluxo alternativo).
 */
export function caminhoDoIndiceValido(c: string): boolean {
  if (!c || c.length > 4096 || /[\\:\0]/.test(c) || c.startsWith('/')) return false;
  return c.split('/').every((parte) => parte && parte !== '.' && parte !== '..');
}
const oculto = (c: string) => c.split('/').some((parte) => parte.startsWith('.'));

/** Compara o índice com os arquivos da pasta, como o `git status` faz, sem executar nada. */
export interface LimitesGit {
  maxArquivo?: number;
  orcamento?: number;
  tempoMs?: number;
  agora?: () => number;
  sinal?: AbortSignal;
}

export async function mudancasGit(raiz: string, limites: LimitesGit = {}): Promise<MudancasGit> {
  const {
    maxArquivo = MAX_ARQUIVO_GIT,
    orcamento = ORCAMENTO_GIT,
    tempoMs = TEMPO_GIT_MS,
    agora = Date.now,
    sinal,
  } = limites;
  const r: MudancasGit = { mudados: [], apagados: [], naoConferidos: [], avisos: [] };
  const parar = (aviso: string) => ({ ...r, avisos: [aviso] });
  const pastaGit = path.join(raiz, '.git');
  const info = await lstat(pastaGit).catch(() => null);
  if (!info) return r;
  if (!info.isDirectory())
    return parar('Esta pasta é um worktree ou submódulo do Git; a lista de mudanças não foi lida.');
  const config = await readFile(path.join(pastaGit, 'config'), 'utf8').catch(() => '');
  if (/objectformat\s*=\s*sha256/i.test(config))
    return parar('O repositório usa SHA-256; a lista de mudanças não foi lida.');
  const arqIndice = path.join(pastaGit, 'index');
  const infoIndice = await stat(arqIndice).catch(() => null);
  if (!infoIndice) return r;
  if (infoIndice.size > MAX_INDICE) return parar('O índice do Git é grande demais; a lista de mudanças não foi lida.');
  const indice = lerIndice(await readFile(arqIndice));
  if (!indice)
    return parar('Formato do índice do Git não reconhecido (por exemplo, versão 4); a lista de mudanças não foi lida.');
  if (indice.extensoes.includes('link'))
    return parar('O índice do Git está dividido em dois arquivos; a lista de mudanças não foi lida.');

  const validas = indice.entradas.filter((e) => caminhoDoIndiceValido(e.caminho));
  if (validas.length < indice.entradas.length)
    r.avisos.push(`${indice.entradas.length - validas.length} caminho(s) estranhos no índice do Git foram ignorados.`);
  const conflitos = new Set(validas.filter((e) => e.estagio !== 0).map((e) => e.caminho));
  r.mudados.push(...[...conflitos].filter((c) => !oculto(c)));
  const normais = validas.filter((e) => e.estagio === 0 && !conflitos.has(e.caminho));
  const ocultos = normais.filter((e) => oculto(e.caminho)).length;
  if (ocultos) r.avisos.push(`${ocultos} arquivo(s) oculto(s) do Git, começando com ponto, não foram conferidos.`);
  const especiais = normais.filter(
    (e) => !oculto(e.caminho) && ((e.modo & 0o170000) === TIPO_LINK || (e.modo & 0o170000) === TIPO_SUBMODULO),
  ).length;
  if (especiais) r.avisos.push(`${especiais} atalho(s) ou submódulo(s) do Git não foram conferidos.`);
  const alvo = normais.filter(
    (e) =>
      !oculto(e.caminho) &&
      !e.foraDaPasta &&
      (e.modo & 0o170000) !== TIPO_LINK &&
      (e.modo & 0o170000) !== TIPO_SUBMODULO,
  );
  if (alvo.length > MAX_CONFERIR)
    r.avisos.push(`Só os primeiros ${MAX_CONFERIR} de ${alvo.length} arquivos do Git foram conferidos.`);

  const raizReal = path.resolve(raiz);
  const indiceSeg = Math.floor(infoIndice.mtimeMs / 1000);
  const inicio = agora();
  let lidos = 0;
  for (const e of alvo.slice(0, MAX_CONFERIR)) {
    if (sinal?.aborted) throw new Error('interrompida');
    const arq = path.resolve(raizReal, ...e.caminho.split('/'));
    if (!arq.startsWith(raizReal + path.sep)) continue;
    // lstat: atalho na pasta não é seguido para fora dela.
    const s = await lstat(arq, { bigint: true }).catch((x: NodeJS.ErrnoException) => (x.code === 'ENOENT' ? null : x));
    if (s instanceof Error) {
      r.naoConferidos.push(e.caminho);
      continue;
    }
    if (!s) {
      r.apagados.push(e.caminho);
      continue;
    }
    if (!s.isFile()) {
      // Virou pasta ou atalho: mudou de tipo.
      r.mudados.push(e.caminho);
      continue;
    }
    const tamanho = Number(s.size);
    const seg = Number(s.mtimeNs / 1_000_000_000n);
    const nanos = Number(s.mtimeNs % 1_000_000_000n);
    // O índice guarda o tamanho em 32 bits.
    const mesmoTamanho = tamanho % 2 ** 32 === e.tamanho;
    // Data e tamanho iguais bastam, salvo se o arquivo mudou no mesmo segundo em que o índice foi gravado.
    if (mesmoTamanho && seg === e.segundos && (e.nanos === 0 || nanos === e.nanos) && seg < indiceSeg) continue;
    if (tamanho > maxArquivo || lidos + tamanho > orcamento || agora() - inicio > tempoMs) {
      r.naoConferidos.push(e.caminho);
      continue;
    }
    const conteudo = await readFile(arq).catch(() => null);
    if (!conteudo) {
      r.naoConferidos.push(e.caminho);
      continue;
    }
    lidos += conteudo.length;
    if (shaDoBlob(conteudo) !== e.sha && shaDoBlob(semCrlf(conteudo)) !== e.sha) r.mudados.push(e.caminho);
  }
  if (r.naoConferidos.length)
    r.avisos.push(
      `${r.naoConferidos.length} arquivo(s) do Git não foram conferidos (grandes demais, sem acesso ou fora do tempo) e podem ter mudado.`,
    );
  // CRLF já é comparado das duas formas; filtro e outras conversões não dá para imitar sem rodar nada.
  if (r.mudados.length && (await usaFiltro(raizReal, config, indice.entradas)))
    r.avisos.push(
      'A pasta usa filtro do Git (por exemplo, Git LFS); algum arquivo pode aparecer como mudado sem ter mudado.',
    );
  r.mudados.sort();
  r.apagados.sort();
  r.naoConferidos.sort();
  return r;
}

/** Procura filtro na configuração, em .git/info/attributes e em todo .gitattributes registrado no índice. */
async function usaFiltro(raiz: string, config: string, entradas: EntradaIndice[]): Promise<boolean> {
  const regra = /\[filter|filter\s*=|working-tree-encoding|\bident\b/i;
  if (regra.test(config)) return true;
  const arquivos = [
    path.join(raiz, '.git', 'info', 'attributes'),
    ...entradas
      .filter((e) => caminhoDoIndiceValido(e.caminho) && e.caminho.split('/').at(-1) === '.gitattributes')
      .slice(0, 200)
      .map((e) => path.resolve(raiz, ...e.caminho.split('/'))),
  ];
  for (const a of arquivos) {
    if (!a.startsWith(raiz + path.sep)) continue;
    const s = await lstat(a).catch(() => null);
    if (!s?.isFile() || s.size > 1024 * 1024) continue;
    if (regra.test(await readFile(a, 'utf8').catch(() => ''))) return true;
  }
  return false;
}
