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

/** Gravar, mover para a lixeira e restaurar passam por esta fila, um por vez. */
export function naFila<T>(f: () => Promise<T>): Promise<T> {
  const tarefa = fila.then(f);
  fila = tarefa.catch(() => undefined);
  return tarefa;
}

/** Grava um por vez. Recusa se outra janela já salvou uma versão mais nova. */
export function gravarProjeto(id: string, bruto: unknown): Promise<Projeto> {
  return naFila(async () => {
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
    // Já foi gravado antes e o arquivo sumiu: foi para a lixeira em outra janela. Não recria por cima.
    if (!atual && r.projeto.revisao > 0)
      throw new ErroUsuario(
        'Este projeto foi para a lixeira em outra janela. Use “Salvar como cópia” para guardar o que está aqui.',
        409,
      );
    const novo: Projeto = {
      ...r.projeto,
      revisao: (atual?.revisao ?? 0) + 1,
      atualizadoEm: new Date().toISOString(),
    };
    await gravarInteiro(arquivo(id), JSON.stringify(novo));
    return novo;
  });
}

const LIXEIRA = path.join(DADOS, 'lixeira');

/** Nome do arquivo na lixeira, sem ".json": identificador do projeto e o momento da exclusão. */
function itemDaLixeira(item: string): { id: string; quando: number; caminho: string } {
  const m = /^([a-z0-9-]{4,64})-(\d{13})$/.exec(item);
  if (!m) throw new ErroUsuario('Item da lixeira inválido.');
  return { id: m[1]!, quando: Number(m[2]), caminho: path.join(LIXEIRA, `${item}.json`) };
}

/** Não apaga: move para a lixeira local. */
export function moverParaLixeira(id: string): Promise<void> {
  return naFila(async () => {
    await mkdir(LIXEIRA, { recursive: true });
    await rename(arquivo(id), path.join(LIXEIRA, `${id}-${Date.now()}.json`)).catch((e: NodeJS.ErrnoException) => {
      if (e.code === 'ENOENT') throw new ErroUsuario('Projeto não encontrado.', 404);
      throw e;
    });
  });
}

export interface NaLixeira {
  item: string;
  id: string;
  nome: string;
  excluidoEm: string;
}

/** Projetos na lixeira, do mais recente para o mais antigo. */
export async function listarLixeira(): Promise<NaLixeira[]> {
  const nomes = await readdir(LIXEIRA).catch(() => [] as string[]);
  const out: NaLixeira[] = [];
  for (const n of nomes.filter((x) => x.endsWith('.json'))) {
    const item = n.slice(0, -5);
    let dados: { id: string; quando: number };
    try {
      dados = itemDaLixeira(item);
    } catch {
      continue;
    }
    const nome = await readFile(path.join(LIXEIRA, n), 'utf8')
      .then((t) => (JSON.parse(t) as Projeto).nome)
      .catch(() => null);
    out.push({
      item,
      id: dados.id,
      nome: typeof nome === 'string' ? nome : 'Arquivo danificado',
      excluidoEm: new Date(dados.quando).toISOString(),
    });
  }
  return out.sort((a, b) => b.excluidoEm.localeCompare(a.excluidoEm) || b.item.localeCompare(a.item));
}

/** Devolve um item da lixeira, byte a byte. Nunca passa por cima de um projeto que já existe. */
export function restaurarDaLixeira(item: string): Promise<void> {
  const { id, caminho } = itemDaLixeira(item);
  const destino = arquivo(id);
  // Na fila: um salvamento não cria o projeto entre a conferência e a troca.
  return naFila(async () => {
    if (!(await stat(caminho).catch(() => null))) throw new ErroUsuario('Este item não está mais na lixeira.', 404);
    if (await stat(destino).catch(() => null))
      throw new ErroUsuario('Já existe um projeto com este identificador. Mova-o para a lixeira antes.', 409);
    await mkdir(PASTA, { recursive: true });
    await rename(caminho, destino);
  });
}

/** Apaga de vez. Exige a confirmação explícita vinda da tela. */
export async function apagarDaLixeira(item: string, confirmo: unknown): Promise<void> {
  if (confirmo !== true) throw new ErroUsuario('Apagar de vez precisa de confirmação.');
  const { caminho } = itemDaLixeira(item);
  await rm(caminho).catch((e: NodeJS.ErrnoException) => {
    if (e.code === 'ENOENT') throw new ErroUsuario('Este item não está mais na lixeira.', 404);
    throw e;
  });
}

/** Traz de volta a cópia mais nova (o Desfazer logo após mover). */
export async function tirarDaLixeira(id: string): Promise<void> {
  arquivo(id);
  const ultimo = (await listarLixeira()).find((x) => x.id === id);
  if (!ultimo) throw new ErroUsuario('Este projeto não está na lixeira.', 404);
  await restaurarDaLixeira(ultimo.item);
}
