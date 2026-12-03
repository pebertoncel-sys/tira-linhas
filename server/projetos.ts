import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { conferirProjeto } from '../src/core/projeto.ts';
import type { Projeto } from '../src/core/tipos.ts';
import { DADOS, ErroUsuario } from './caminhos.ts';

const PASTA = path.join(DADOS, 'projetos');

function arquivo(id: string): string {
  if (!/^[a-z0-9-]{4,64}$/.test(id)) throw new ErroUsuario('Identificador inválido.');
  return path.join(PASTA, `${id}.json`);
}

/** Grava em arquivo temporário e troca de uma vez, para nunca deixar metade. */
export async function gravarInteiro(destino: string, conteudo: string | Buffer): Promise<void> {
  await mkdir(path.dirname(destino), { recursive: true });
  const tmp = `${destino}.${randomUUID()}.tmp`;
  try {
    await writeFile(tmp, conteudo);
    // No Windows, outro programa lendo o arquivo bloqueia a troca por instantes.
    for (let n = 1; ; n++)
      try {
        await rename(tmp, destino);
        break;
      } catch (e) {
        if (n >= 6 || !['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e;
        await new Promise((ok) => setTimeout(ok, 30 * n));
      }
  } catch (e) {
    await rm(tmp, { force: true });
    throw e;
  }
}

export async function listarProjetos(): Promise<{ id: string; nome: string; atualizadoEm: string }[]> {
  const nomes = await readdir(PASTA).catch(() => [] as string[]);
  const out: { id: string; nome: string; atualizadoEm: string }[] = [];
  for (const n of nomes.filter((x) => x.endsWith('.json'))) {
    const id = n.replace(/\.json$/, '');
    try {
      const p = JSON.parse(await readFile(path.join(PASTA, n), 'utf8')) as Projeto;
      if (typeof p.nome !== 'string') throw new Error('sem nome');
      out.push({ id, nome: p.nome, atualizadoEm: String(p.atualizadoEm ?? '') });
    } catch {
      out.push({ id, nome: 'Arquivo danificado', atualizadoEm: '' });
    }
  }
  return out.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}

export async function lerProjeto(id: string): Promise<Projeto> {
  const texto = await readFile(arquivo(id), 'utf8').catch(() => {
    throw new ErroUsuario('Projeto não encontrado.', 404);
  });
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new ErroUsuario('O arquivo do projeto está danificado.', 422);
  }
  const r = conferirProjeto(bruto);
  if (!r.ok) throw new ErroUsuario(r.erro, 422);
  return r.projeto;
}

let fila: Promise<unknown> = Promise.resolve();

/** Grava um por vez. Recusa se outra janela já salvou uma versão mais nova. */
export function gravarProjeto(id: string, bruto: unknown): Promise<Projeto> {
  const tarefa = fila.then(async () => {
    const r = conferirProjeto(bruto);
    if (!r.ok) throw new ErroUsuario(r.erro, 422);
    if (r.projeto.id !== id) throw new ErroUsuario('O identificador não combina com o endereço.');
    const textoAtual = await readFile(arquivo(id), 'utf8').catch((e: NodeJS.ErrnoException) => {
      if (e.code === 'ENOENT') return null;
      throw e;
    });
    let atual: Projeto | null = null;
    if (textoAtual !== null)
      try {
        atual = JSON.parse(textoAtual) as Projeto;
      } catch {
        throw new ErroUsuario('O arquivo salvo está danificado. Nada foi substituído.', 422);
      }
    if (atual && atual.revisao !== r.projeto.revisao)
      throw new ErroUsuario('Outra janela salvou este projeto. Recarregue para não perder aquele trabalho.', 409);
    const novo: Projeto = {
      ...r.projeto,
      revisao: (atual?.revisao ?? 0) + 1,
      atualizadoEm: new Date().toISOString(),
    };
    await gravarInteiro(arquivo(id), JSON.stringify(novo));
    return novo;
  });
  fila = tarefa.catch(() => undefined);
  return tarefa;
}

/** Não apaga: move para a lixeira local. */
export async function moverParaLixeira(id: string): Promise<void> {
  const lixeira = path.join(DADOS, 'lixeira');
  await mkdir(lixeira, { recursive: true });
  await rename(arquivo(id), path.join(lixeira, `${id}-${Date.now()}.json`)).catch((e: NodeJS.ErrnoException) => {
    if (e.code === 'ENOENT') throw new ErroUsuario('Projeto não encontrado.', 404);
    throw e;
  });
}

/** Traz de volta a cópia mais nova. Nunca passa por cima de um projeto que já existe. */
export async function tirarDaLixeira(id: string): Promise<void> {
  const destino = arquivo(id);
  const lixeira = path.join(DADOS, 'lixeira');
  const nomes = await readdir(lixeira).catch(() => [] as string[]);
  const ultimo = nomes
    .filter((n) => n.startsWith(`${id}-`) && /^\d+\.json$/.test(n.slice(id.length + 1)))
    .sort()
    .at(-1);
  if (!ultimo) throw new ErroUsuario('Este projeto não está na lixeira.', 404);
  if (await stat(destino).catch(() => null)) throw new ErroUsuario('Já existe um projeto com este identificador.', 409);
  await rename(path.join(lixeira, ultimo), destino);
}
