import { readdir, readFile, rm, stat, utimes } from 'node:fs/promises';
import path from 'node:path';
import { conferirImagem, NOME_GUARDADO, nomeGuardado, type TipoImagem } from '../src/core/imagens.ts';
import { DADOS, ErroUsuario, impressao } from './caminhos.ts';
import { gravarInteiro, naFila } from './projetos.ts';

const PASTA = path.join(DADOS, 'imagens');

/** Confere e guarda no disco local. Nada sai do computador. */
export async function guardarImagem(nome: string, base64: string): Promise<{ arquivo: string; tipo: TipoImagem }> {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) throw new ErroUsuario('O envio da imagem veio corrompido.');
  const b = Buffer.from(base64, 'base64');
  const r = conferirImagem(nome, b);
  if (!r.ok) throw new ErroUsuario(r.erro, 415);
  const arquivo = nomeGuardado(impressao(b).slice(0, 32), r.tipo);
  const destino = path.join(PASTA, arquivo);
  if (!(await stat(destino).catch(() => null))) {
    if ((await ocupado()) + b.length > MAX_ARMAZENAMENTO)
      throw new ErroUsuario(
        'As imagens guardadas passam de 500 MB. Na tela inicial, veja as imagens sem uso e apague as que não precisa.',
        507,
      );
    await gravarInteiro(destino, b);
  } else {
    // Já existia (mesmo conteúdo): renova a data, para “Imagens sem uso” não apagar a que acabou de ser usada.
    const agora = new Date();
    await utimes(destino, agora, agora);
  }
  return { arquivo, tipo: r.tipo };
}

export async function lerImagem(arquivo: string): Promise<Buffer> {
  // SVG guardado antes da mudança de regra não é mais servido.
  if (!NOME_GUARDADO.test(arquivo) || arquivo.endsWith('.svg')) throw new ErroUsuario('Imagem não encontrada.', 404);
  return readFile(path.join(PASTA, arquivo)).catch(() => {
    throw new ErroUsuario('Uma imagem do projeto não está mais neste computador. Envie de novo.', 404);
  });
}

/** Soma máxima das imagens guardadas neste computador. Acima disso, o envio é recusado com aviso. */
export const MAX_ARMAZENAMENTO = 500 * 1024 * 1024;
/** Imagem enviada há menos de um dia pode estar num projeto aberto que ainda não foi salvo. */
export const RECENTE_MS = 24 * 60 * 60 * 1000;

export interface ImagemSemUso {
  arquivo: string;
  bytes: number;
}

/**
 * Nomes de imagem citados em qualquer projeto, versão ou item da lixeira. Lê o texto bruto de cada
 * arquivo: um projeto que não abre (inválido) continua protegendo as imagens que cita.
 */
async function imagensCitadas(): Promise<Set<string>> {
  const citadas = new Set<string>();
  for (const pasta of [path.join(DADOS, 'projetos'), path.join(DADOS, 'lixeira')]) {
    const nomes = await readdir(pasta).catch(() => [] as string[]);
    for (const n of nomes) {
      const texto = await readFile(path.join(pasta, n), 'utf8').catch(() => '');
      for (const m of texto.matchAll(/[a-f0-9]{32}\.(?:png|jpg|webp|svg)/g)) citadas.add(m[0]);
    }
  }
  return citadas;
}

/** Imagens que nenhum projeto, versão ou lixeira cita, e que não são recentes. Só lista; não apaga. */
export async function imagensSemUso(agora = Date.now()): Promise<{ itens: ImagemSemUso[]; total: number }> {
  const citadas = await imagensCitadas();
  const nomes = await readdir(PASTA).catch(() => [] as string[]);
  const itens: ImagemSemUso[] = [];
  for (const arquivo of nomes) {
    if (!NOME_GUARDADO.test(arquivo) || citadas.has(arquivo)) continue;
    const s = await stat(path.join(PASTA, arquivo)).catch(() => null);
    if (!s?.isFile() || agora - s.mtimeMs < RECENTE_MS) continue;
    itens.push({ arquivo, bytes: s.size });
  }
  itens.sort((a, b) => a.arquivo.localeCompare(b.arquivo));
  return { itens, total: itens.reduce((t, i) => t + i.bytes, 0) };
}

/**
 * Apaga só as imagens pedidas que continuam sem uso agora (a lista é refeita na hora).
 * Exige confirmo === true. Devolve o que de fato foi apagado.
 */
export async function apagarImagensSemUso(pedidas: unknown, confirmo: unknown, agora = Date.now()): Promise<string[]> {
  if (confirmo !== true) throw new ErroUsuario('Confirme antes de apagar as imagens.', 403);
  if (!Array.isArray(pedidas) || pedidas.length > 5000 || !pedidas.every((x) => typeof x === 'string'))
    throw new ErroUsuario('Lista de imagens inválida.');
  // Na fila dos projetos: um salvamento não entra entre a conferência e o apagar.
  return naFila(async () => {
    const agoraSemUso = new Set((await imagensSemUso(agora)).itens.map((i) => i.arquivo));
    const apagadas: string[] = [];
    for (const a of pedidas as string[]) {
      if (!NOME_GUARDADO.test(a) || !agoraSemUso.has(a)) continue;
      await rm(path.join(PASTA, a), { force: true });
      apagadas.push(a);
    }
    return apagadas;
  });
}

async function ocupado(): Promise<number> {
  let total = 0;
  for (const n of await readdir(PASTA).catch(() => [] as string[]))
    total += (await stat(path.join(PASTA, n)).catch(() => null))?.size ?? 0;
  return total;
}
