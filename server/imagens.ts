import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { conferirImagem, NOME_GUARDADO, nomeGuardado, type TipoImagem } from '../src/core/imagens.ts';
import { DADOS, ErroUsuario, impressao } from './caminhos.ts';
import { gravarInteiro } from './projetos.ts';

const PASTA = path.join(DADOS, 'imagens');

/** Confere e guarda no disco local. Nada sai do computador. */
export async function guardarImagem(nome: string, base64: string): Promise<{ arquivo: string; tipo: TipoImagem }> {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) throw new ErroUsuario('O envio da imagem veio corrompido.');
  const b = Buffer.from(base64, 'base64');
  const r = conferirImagem(nome, b);
  if (!r.ok) throw new ErroUsuario(r.erro, 415);
  const arquivo = nomeGuardado(impressao(b).slice(0, 32), r.tipo);
  const destino = path.join(PASTA, arquivo);
  if (!(await stat(destino).catch(() => null))) await gravarInteiro(destino, b);
  return { arquivo, tipo: r.tipo };
}

export async function lerImagem(arquivo: string): Promise<Buffer> {
  if (!NOME_GUARDADO.test(arquivo)) throw new ErroUsuario('Imagem não encontrada.', 404);
  return readFile(path.join(PASTA, arquivo)).catch(() => {
    throw new ErroUsuario('Uma imagem do projeto não está mais neste computador. Envie de novo.', 404);
  });
}
