import { execFile } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { type ArquivoLido, aplicarTrocas, diferenca, type LinhaDif, revisarArquivos } from '../src/audit/estatico.ts';
import type { Achado, Correcao } from '../src/core/tipos.ts';
import { caminhoSeguro, DADOS, ErroUsuario, impressao } from './caminhos.ts';
import { gravarInteiro } from './projetos.ts';

const PULAR = new Set(['node_modules', 'dist', 'build', 'vendor', 'coverage']);
const MAX_ARQUIVOS = 300;
const MAX_TAMANHO = 1_500_000;
const MAX_TOTAL = 20_000;

export interface Revisao {
  paginas: string[];
  achados: Achado[];
  limites: string[];
  alterados: string[];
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
}

async function listar(raiz: string): Promise<{ todos: string[]; pulados: Set<string> }> {
  const todos: string[] = [];
  const pulados = new Set<string>();
  const ir = async (rel: string): Promise<void> => {
    const itens = await readdir(path.join(raiz, rel), { withFileTypes: true }).catch(() => {
      pulados.add(`${rel} (sem permissão)`);
      return [];
    });
    for (const d of itens) {
      if (todos.length >= MAX_TOTAL) return;
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.name.startsWith('.') || d.isSymbolicLink()) continue;
      if (d.isDirectory()) {
        if (PULAR.has(d.name)) pulados.add(r);
        else await ir(r);
      } else if (d.isFile()) todos.push(r);
    }
  };
  await ir('');
  return { todos, pulados };
}

/** Arquivos com mudanças ainda não guardadas no Git. Só consulta, não altera. */
function alteradosNoGit(raiz: string): Promise<string[]> {
  return new Promise((ok) => {
    execFile(
      'git',
      ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', raiz, 'status', '--porcelain', '-z', '--', '.'],
      { timeout: 5000, windowsHide: true },
      (erro, saida) =>
        ok(
          erro
            ? []
            : saida
                .split('\0')
                .filter((l) => l.length > 3)
                .map((l) => l.slice(3)),
        ),
    );
  });
}

export async function abrirPasta(caminho: string): Promise<string> {
  const limpo = caminho.trim().replace(/^"|"$/g, '');
  if (!path.isAbsolute(limpo))
    throw new ErroUsuario('Escreva o caminho completo da pasta, por exemplo C:\\sites\\meu-site.');
  const real = await realpath(limpo).catch(() => {
    throw new ErroUsuario('Pasta não encontrada. Confira o caminho.', 404);
  });
  if (!(await stat(real)).isDirectory()) throw new ErroUsuario('O caminho é de um arquivo. Informe a pasta.');
  if (path.parse(real).root === real) throw new ErroUsuario('Informe a pasta do site, não o disco inteiro.');
  return real;
}

export async function revisarPasta(s: Sessao): Promise<Revisao> {
  const { todos, pulados } = await listar(s.raiz);
  const limites: string[] = [];
  const alvo = todos.filter((f) => /\.(html?|css)$/i.test(f));
  if (todos.length >= MAX_TOTAL)
    limites.push(`A pasta tem mais de ${MAX_TOTAL} arquivos; a leitura parou nesse ponto.`);
  if (alvo.length > MAX_ARQUIVOS)
    limites.push(`Só os primeiros ${MAX_ARQUIVOS} de ${alvo.length} arquivos HTML e CSS foram lidos.`);
  if (!alvo.length) limites.push('Nenhum arquivo HTML ou CSS foi encontrado nesta pasta.');
  const lidos: ArquivoLido[] = [];
  for (const f of alvo.slice(0, MAX_ARQUIVOS)) {
    const real = await caminhoSeguro(s.raiz, f);
    if ((await stat(real)).size > MAX_TAMANHO) {
      limites.push(`${f} não foi lido: passa de 1,5 MB.`);
      continue;
    }
    const b = await readFile(real);
    lidos.push({ caminho: f, texto: b.toString('utf8'), hash: impressao(b) });
  }
  const fonte = todos.filter((f) => /\.(jsx|tsx|vue|svelte|astro|php|ejs|hbs|scss|less)$/i.test(f)).length;
  if (fonte)
    limites.push(
      `${fonte} arquivo(s) de outros formatos (JSX, Vue, PHP, SCSS…) não foram revisados. Revise também o HTML gerado.`,
    );
  if (pulados.size) limites.push(`Pastas puladas: ${[...pulados].slice(0, 6).join(', ')}.`);
  limites.push('Scripts não são analisados por dentro. Menus e telas abertos por script pedem revisão manual.');
  s.achados = revisarArquivos(lidos, new Set(todos));
  return {
    paginas: lidos.filter((a) => /\.html?$/i.test(a.caminho)).map((a) => a.caminho),
    achados: s.achados,
    limites,
    alterados: await alteradosNoGit(s.raiz),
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

export async function verCorrecao(
  s: Sessao,
  id: string,
  texto: string,
): Promise<{ dif: LinhaDif[]; alterado: boolean }> {
  const { c, antes, depois } = await preparar(s, id, texto);
  const alterados = await alteradosNoGit(s.raiz);
  return {
    dif: diferenca(antes, depois),
    alterado: alterados.some((a) => a === c.arquivo || a.endsWith(`/${c.arquivo}`)),
  };
}

export async function fazerCorrecao(s: Sessao, id: string, texto: string): Promise<Feita> {
  const { real, c, depois } = await preparar(s, id, texto);
  const marca = `${Date.now()}-${c.hash.slice(0, 8)}`;
  const copia = path.join(DADOS, 'copias', marca, path.basename(real));
  await mkdir(path.dirname(copia), { recursive: true });
  await copyFile(real, copia);
  await gravarInteiro(real, depois);
  const feita: Feita = { id: marca, arquivo: c.arquivo, hashDepois: impressao(depois), copia, resumo: c.resumo };
  s.feitas.push(feita);
  return feita;
}

export async function desfazerCorrecao(s: Sessao, id: string): Promise<void> {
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
