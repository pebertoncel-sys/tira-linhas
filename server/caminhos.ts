import { createHash } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DADOS = path.resolve(process.env.TIRA_LINHAS_DADOS ?? path.join(RAIZ, 'dados'));

export const impressao = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/** Erro com mensagem feita para a pessoa ler. */
export class ErroUsuario extends Error {
  status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

const dentro = (raiz: string, alvo: string) => {
  const r = path.relative(raiz, alvo);
  return r === '' || (!r.startsWith('..') && !path.isAbsolute(r));
};

/** Caminho real dentro da raiz. Recusa "..", atalhos para fora e arquivos ocultos. */
export async function caminhoSeguro(raiz: string, relativo: string): Promise<string> {
  if (relativo.includes('\0')) throw new ErroUsuario('Caminho inválido.');
  const partes = relativo.split(/[\\/]/).filter(Boolean);
  if (partes.some((p) => p.startsWith('.') || p.includes(':') || p === 'node_modules'))
    throw new ErroUsuario('Arquivo fora do alcance da revisão.', 403);
  const alvo = path.resolve(raiz, ...partes);
  if (!dentro(raiz, alvo)) throw new ErroUsuario('Caminho fora da pasta.', 403);
  const real = await realpath(alvo).catch(() => {
    throw new ErroUsuario('Arquivo não encontrado.', 404);
  });
  if (!dentro(await realpath(raiz), real)) throw new ErroUsuario('O atalho aponta para fora da pasta.', 403);
  return real;
}
