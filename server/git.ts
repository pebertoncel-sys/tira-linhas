/**
 * Lista os arquivos que mudaram desde o último `git add`/commit, lendo o índice do Git como arquivo.
 * Não executa o git nem nada da pasta: filtros, hooks e configurações dela nunca rodam.
 * Por isso a lista é aproximada quando há filtro ou conversão de fim de linha.
 */
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const MAX_INDICE = 32 * 1024 * 1024;
const MAX_CONFERIR = 3000;
const MAX_HASH = 1.5 * 1024 * 1024;

export interface EntradaIndice {
  caminho: string;
  segundos: number;
  nanos: number;
  tamanho: number;
  sha: string;
  estagio: number;
}

export interface MudancasGit {
  mudados: string[];
  apagados: string[];
  /** Por que a lista pode estar incompleta ou não existe. */
  avisos: string[];
}

/** Lê o índice nas versões 2 e 3, com SHA-1. Devolve null se o formato não for esse. */
export function lerIndice(b: Buffer): EntradaIndice[] | null {
  if (b.length < 12 || b.toString('latin1', 0, 4) !== 'DIRC') return null;
  const versao = b.readUInt32BE(4);
  if (versao !== 2 && versao !== 3) return null;
  const total = b.readUInt32BE(8);
  const entradas: EntradaIndice[] = [];
  let p = 12;
  for (let k = 0; k < total; k++) {
    if (p + 62 > b.length) return null;
    const segundos = b.readUInt32BE(p + 8);
    const nanos = b.readUInt32BE(p + 12);
    const tamanho = b.readUInt32BE(p + 36);
    const sha = b.toString('hex', p + 40, p + 60);
    const flags = b.readUInt16BE(p + 60);
    const estendido = versao === 3 && (flags & 0x4000) !== 0;
    const inicioNome = p + 62 + (estendido ? 2 : 0);
    const fimNome = b.indexOf(0, inicioNome);
    if (fimNome < 0) return null;
    entradas.push({
      caminho: b.toString('utf8', inicioNome, fimNome),
      segundos,
      nanos,
      tamanho,
      sha,
      estagio: (flags >> 12) & 3,
    });
    // Cada entrada tem de 1 a 8 bytes nulos no fim, para fechar múltiplo de 8.
    const usado = fimNome - p;
    p += usado + 8 - (usado % 8);
  }
  return entradas;
}

const shaDoBlob = (conteudo: Buffer) =>
  createHash('sha1').update(`blob ${conteudo.length}\0`).update(conteudo).digest('hex');

/** Compara o índice com os arquivos da pasta, como o `git status` faz, sem executar nada. */
export async function mudancasGit(raiz: string): Promise<MudancasGit> {
  const vazio = (aviso: string): MudancasGit => ({ mudados: [], apagados: [], avisos: [aviso] });
  const pastaGit = path.join(raiz, '.git');
  const info = await stat(pastaGit).catch(() => null);
  if (!info) return vazio('');
  if (!info.isDirectory()) return vazio('Esta pasta é um worktree ou submódulo do Git; a lista de mudanças não foi lida.');
  const config = await readFile(path.join(pastaGit, 'config'), 'utf8').catch(() => '');
  if (/objectformat\s*=\s*sha256/i.test(config))
    return vazio('O repositório usa SHA-256; a lista de mudanças não foi lida.');
  const arqIndice = path.join(pastaGit, 'index');
  const infoIndice = await stat(arqIndice).catch(() => null);
  if (!infoIndice) return vazio('');
  if (infoIndice.size > MAX_INDICE) return vazio('O índice do Git é grande demais; a lista de mudanças não foi lida.');
  const entradas = lerIndice(await readFile(arqIndice));
  if (!entradas) return vazio('Formato do índice do Git não reconhecido; a lista de mudanças não foi lida.');

  const r: MudancasGit = { mudados: [], apagados: [], avisos: [] };
  const indiceSeg = Math.floor(infoIndice.mtimeMs / 1000);
  const conflitos = new Set(entradas.filter((e) => e.estagio !== 0).map((e) => e.caminho));
  r.mudados.push(...conflitos);
  const normais = entradas.filter((e) => e.estagio === 0 && !conflitos.has(e.caminho));
  if (normais.length > MAX_CONFERIR)
    r.avisos.push(`Só os primeiros ${MAX_CONFERIR} de ${normais.length} arquivos do Git foram conferidos.`);
  for (const e of normais.slice(0, MAX_CONFERIR)) {
    // Caminho do índice nunca sai da pasta nem entra em pasta oculta.
    if (e.caminho.split('/').some((parte) => parte === '..' || parte.startsWith('.') || !parte)) continue;
    const arq = path.join(raiz, ...e.caminho.split('/'));
    const s = await stat(arq, { bigint: true }).catch(() => null);
    if (!s?.isFile()) {
      if (!s) r.apagados.push(e.caminho);
      continue;
    }
    const seg = Number(s.mtimeNs / 1_000_000_000n);
    const nanos = Number(s.mtimeNs % 1_000_000_000n);
    const mesmoTamanho = Number(s.size) === e.tamanho;
    // Data e tamanho iguais bastam, salvo se o arquivo mudou no mesmo segundo em que o índice foi gravado.
    if (mesmoTamanho && seg === e.segundos && (e.nanos === 0 || nanos === e.nanos) && seg < indiceSeg) continue;
    if (Number(s.size) > MAX_HASH) {
      if (!mesmoTamanho) r.mudados.push(e.caminho);
      continue;
    }
    const conteudo = await readFile(arq).catch(() => null);
    if (conteudo && shaDoBlob(conteudo) !== e.sha && shaDoBlob(semCrlf(conteudo)) !== e.sha)
      r.mudados.push(e.caminho);
  }
  // CRLF já é comparado das duas formas; filtro e outras conversões não dá para imitar sem rodar nada.
  const regras = config + (await gitattributes(raiz));
  if (r.mudados.length && /\[filter|filter\s*=|working-tree-encoding|\bident\b/i.test(regras))
    r.avisos.push('A pasta usa filtro do Git; algum arquivo pode aparecer como mudado sem ter mudado.');
  r.mudados.sort();
  r.apagados.sort();
  return r;
}

/** O que o Git guarda quando converte CRLF em LF (core.autocrlf). */
const semCrlf = (b: Buffer) =>
  b.includes('\r\n') ? Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1') : b;

const gitattributes = (raiz: string) => readFile(path.join(raiz, '.gitattributes'), 'utf8').catch(() => '');
