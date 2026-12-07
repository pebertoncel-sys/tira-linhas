import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { caminhoDoIndiceValido, lerIndice, mudancasGit } from '../../server/git.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-git-'));
after(() => rm(tmp, { recursive: true, force: true }));

/** O git só roda aqui no teste, para montar o repositório; o código testado nunca o chama. */
const git = (d: string, ...a: string[]) =>
  execFileSync('git', ['-C', d, '-c', 'core.autocrlf=false', ...a], { encoding: 'utf8' });

async function repo(nome: string, arquivos: Record<string, string>) {
  const d = path.join(tmp, nome);
  await mkdir(d, { recursive: true });
  git(d, 'init', '-q');
  git(d, 'config', 'core.autocrlf', 'false');
  for (const [n, t] of Object.entries(arquivos)) {
    await mkdir(path.dirname(path.join(d, n)), { recursive: true });
    await writeFile(path.join(d, n), t);
  }
  git(d, 'add', '.');
  return d;
}

test('git: o código não tem como executar programa', async () => {
  for (const f of ['server/git.ts', 'server/pasta.ts']) {
    const fonte = await readFile(f, 'utf8');
    assert.doesNotMatch(fonte, /child_process|spawn|exec(File)?\(|\bWorker\b|process\.binding/, f);
    const modulos = [...fonte.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    assert.ok(
      modulos.every((m) => /^node:(crypto|fs\/promises|path)$/.test(m!) || m!.startsWith('.')),
      modulos.join(),
    );
  }
});

test('git: a lista bate com o git status', async () => {
  const d = await repo('igual', {
    'a.html': '<p>a</p>',
    'b/c.css': 'p { color: red; }',
    'd.txt': 'apagar',
    'e.html': '<p>e</p>',
    'f.html': '<p>f</p>',
  });
  await writeFile(path.join(d, 'a.html'), '<p>aaa</p>');
  await writeFile(path.join(d, 'b/c.css'), 'p { color: blu; }');
  await rm(path.join(d, 'd.txt'));
  // Só a data mudou: não é mudança.
  const depois = new Date(Date.now() + 5000);
  await utimes(path.join(d, 'e.html'), depois, depois);
  await writeFile(path.join(d, 'novo.html'), 'fora do git');
  const m = await mudancasGit(d);
  const status = git(d, 'status', '--porcelain', '--untracked-files=no')
    .split('\n')
    .filter(Boolean)
    .map((l) => [l[1], l.slice(3)] as const); // Segunda coluna: diferença entre o índice e a pasta.
  assert.deepEqual(
    m.mudados,
    status.filter(([s]) => s === 'M').map(([, n]) => n),
  );
  assert.deepEqual(
    m.apagados,
    status.filter(([s]) => s === 'D').map(([, n]) => n),
  );
  assert.deepEqual(m.mudados, ['a.html', 'b/c.css']);
  assert.deepEqual(m.apagados, ['d.txt']);
  assert.deepEqual(m.avisos, []);
});

test('git: filtro da pasta nunca roda, e a lista avisa que pode errar', async () => {
  const d = await repo('hostil', { 'index.html': '<p>a</p>' });
  await writeFile(path.join(d, '.gitattributes'), '*.html filter=x\n');
  git(d, 'config', 'filter.x.clean', 'echo EXECUTADO > PROVA.txt; cat');
  git(d, 'config', 'filter.x.smudge', 'echo EXECUTADO > PROVA.txt; cat');
  git(d, 'config', 'core.fsmonitor', 'echo EXECUTADO > PROVA.txt');
  await writeFile(path.join(d, 'index.html'), '<p>bb</p>');
  const m = await mudancasGit(d);
  assert.ok(!(await readdir(d)).includes('PROVA.txt'), 'nenhum comando da pasta rodou');
  assert.deepEqual(m.mudados, ['index.html']);
  assert.match(m.avisos.join(), /filtro/);
});

/** Monta um índice à mão, para testar formatos e caminhos estranhos. */
function indice(
  versao: number,
  nomes: string[],
  opcoes: { estendido?: boolean; foraDaPasta?: boolean; extensao?: string } = {},
): Buffer {
  const { estendido = false, foraDaPasta = false, extensao } = opcoes;
  const partes = [Buffer.from('DIRC'), Buffer.alloc(8)];
  partes[1]!.writeUInt32BE(versao, 0);
  partes[1]!.writeUInt32BE(nomes.length, 4);
  for (const n of nomes) {
    const fixo = Buffer.alloc(62 + (estendido ? 2 : 0));
    fixo.writeUInt32BE(0o100644, 24);
    fixo.writeUInt32BE(3, 36);
    fixo.write('aa'.repeat(20), 40, 'hex');
    fixo.writeUInt16BE((estendido ? 0x4000 : 0) | Math.min(n.length, 0xfff), 60);
    if (estendido && foraDaPasta) fixo.writeUInt16BE(0x4000, 62);
    const usado = fixo.length + Buffer.byteLength(n);
    partes.push(fixo, Buffer.from(n), Buffer.alloc(8 - (usado % 8)));
  }
  if (extensao) {
    const cab = Buffer.alloc(8);
    cab.write(extensao, 0, 'latin1');
    cab.writeUInt32BE(4, 4);
    partes.push(cab, Buffer.alloc(4));
  }
  partes.push(Buffer.alloc(20));
  return Buffer.concat(partes);
}
const nomes = (b: Buffer) => lerIndice(b)?.entradas.map((e) => e.caminho);

test('git: índice lido nas versões 2 e 3; outro formato é recusado', () => {
  assert.deepEqual(nomes(indice(2, ['a.html', 'pasta/um-nome-mais-longo.css'])), [
    'a.html',
    'pasta/um-nome-mais-longo.css',
  ]);
  assert.deepEqual(nomes(indice(3, ['x', 'yy'], { estendido: true })), ['x', 'yy']);
  assert.equal(lerIndice(indice(3, ['x'], { estendido: true, foraDaPasta: true }))?.entradas[0]?.foraDaPasta, true);
  assert.deepEqual(lerIndice(indice(2, ['a'], { extensao: 'link' }))?.extensoes, ['link']);
  assert.equal(lerIndice(indice(4, ['a'])), null);
  assert.equal(lerIndice(Buffer.from('lixo')), null);
  assert.equal(lerIndice(indice(2, ['a']).subarray(0, 40)), null);
});

test('git: caminho do índice que sai da pasta é ignorado, também com barra invertida', async () => {
  for (const c of ['../fora.txt', 'a\\..\\..\\fora.txt', 'a\\.git\\config', 'x:y', '/abs', 'a//b', 'a/./b'])
    assert.equal(caminhoDoIndiceValido(c), false, c);
  assert.equal(caminhoDoIndiceValido('pasta/a.html'), true);
  const d = path.join(tmp, 'forjado');
  await mkdir(path.join(d, '.git'), { recursive: true });
  await writeFile(path.join(tmp, 'fora.txt'), 'fora');
  await writeFile(
    path.join(d, '.git', 'index'),
    indice(2, ['../fora.txt', 'a\\..\\..\\fora.txt', 'x:y', '.env', 'some.html']),
  );
  const m = await mudancasGit(d);
  assert.deepEqual(m.mudados, []);
  assert.deepEqual(m.apagados, ['some.html']);
  assert.match(m.avisos.join(), /3 caminho\(s\) estranhos/);
  assert.match(m.avisos.join(), /1 arquivo\(s\) oculto/);
});

test('git: .git em arquivo, índice dividido e checkout parcial só avisam, sem inventar mudança', async () => {
  const w = path.join(tmp, 'worktree');
  await mkdir(w);
  await writeFile(path.join(w, '.git'), 'gitdir: ../outro');
  assert.match((await mudancasGit(w)).avisos.join(), /worktree/);
  assert.deepEqual(await mudancasGit(path.join(tmp, 'nao-existe')), {
    mudados: [],
    apagados: [],
    naoConferidos: [],
    avisos: [],
  });
  const dividido = path.join(tmp, 'dividido');
  await mkdir(path.join(dividido, '.git'), { recursive: true });
  await writeFile(path.join(dividido, '.git', 'index'), indice(2, ['a.html'], { extensao: 'link' }));
  assert.match((await mudancasGit(dividido)).avisos.join(), /dividido/);
  const parcial = path.join(tmp, 'parcial');
  await mkdir(path.join(parcial, '.git'), { recursive: true });
  await writeFile(
    path.join(parcial, '.git', 'index'),
    indice(3, ['fora-de-proposito.html'], { estendido: true, foraDaPasta: true }),
  );
  assert.deepEqual((await mudancasGit(parcial)).apagados, []);
});

test('git: arquivo grande com o mesmo tamanho e conteúdo novo aparece como mudado', async () => {
  const grande = Buffer.alloc(2 * 1024 * 1024, 'a');
  const d = await repo('grande', { 'grande.bin': grande.toString('latin1') });
  grande[1000] = 'b'.charCodeAt(0);
  await writeFile(path.join(d, 'grande.bin'), grande);
  const depois = new Date(Date.now() + 5000);
  await utimes(path.join(d, 'grande.bin'), depois, depois);
  assert.deepEqual((await mudancasGit(d)).mudados, ['grande.bin']);
});

test('git: o que passa do limite vira “não conferido”, nunca “sem mudança”', async () => {
  const d = await repo('limites', { 'a.html': '<p>a</p>', 'b.html': '<p>b</p>', 'c.html': '<p>c</p>' });
  for (const n of ['a.html', 'b.html', 'c.html']) await writeFile(path.join(d, n), '<p>zz</p>');
  const porTamanho = await mudancasGit(d, { maxArquivo: 4 });
  assert.deepEqual(porTamanho.mudados, []);
  assert.deepEqual(porTamanho.naoConferidos, ['a.html', 'b.html', 'c.html']);
  assert.match(porTamanho.avisos.join(), /3 arquivo\(s\) do Git não foram conferidos/);
  assert.equal((await mudancasGit(d, { orcamento: 10 })).naoConferidos.length, 2);
  let t = 0;
  const porTempo = await mudancasGit(d, { tempoMs: 5, agora: () => (t += 10) });
  assert.deepEqual(porTempo.mudados, []);
  assert.equal(porTempo.naoConferidos.length, 3);
});

test('git: mudança já adicionada e arquivo novo não aparecem (limite documentado)', async () => {
  const d = await repo('semantica', { 'a.html': '<p>a</p>' });
  await writeFile(path.join(d, 'a.html'), '<p>preparado</p>');
  git(d, 'add', 'a.html');
  await writeFile(path.join(d, 'novo.html'), '<p>novo</p>');
  const m = await mudancasGit(d);
  assert.deepEqual([m.mudados, m.apagados, m.naoConferidos], [[], [], []]);
});

test('git: filtro num .gitattributes de subpasta também gera aviso', async () => {
  const d = await repo('lfs', { 'sub/.gitattributes': '*.bin filter=lfs\n', 'sub/a.bin': 'x' });
  await writeFile(path.join(d, 'sub', 'a.bin'), 'y');
  const m = await mudancasGit(d);
  assert.deepEqual(m.mudados, ['sub/a.bin']);
  assert.match(m.avisos.join(), /filtro do Git/);
});

test('git: atalho na pasta não é seguido para fora dela', async (t) => {
  const d = await repo('atalho', { 'a.html': '<p>a</p>' });
  await writeFile(path.join(tmp, 'alvo-fora.html'), '<p>fora</p>');
  await rm(path.join(d, 'a.html'));
  try {
    await symlink(path.join(tmp, 'alvo-fora.html'), path.join(d, 'a.html'), 'file');
  } catch {
    t.diagnostic('sem permissão para criar atalho neste Windows');
    return;
  }
  const m = await mudancasGit(d);
  // O arquivo virou atalho: mudou de tipo. O conteúdo de fora não é lido.
  assert.deepEqual(m.mudados, ['a.html']);
});

test('git: CRLF na pasta e LF no Git não contam como mudança', async () => {
  const d = path.join(tmp, 'crlf');
  await mkdir(d);
  git(d, 'init', '-q');
  git(d, 'config', 'core.autocrlf', 'true');
  await writeFile(path.join(d, 'a.html'), '<p>a</p>\r\n<p>b</p>\r\n');
  await writeFile(path.join(d, 'b.html'), '<p>a</p>\r\n');
  execFileSync('git', ['-C', d, 'add', '.']);
  const depois = new Date(Date.now() + 5000);
  await utimes(path.join(d, 'a.html'), depois, depois);
  await writeFile(path.join(d, 'b.html'), '<p>x</p>\r\n');
  assert.deepEqual((await mudancasGit(d)).mudados, ['b.html']);
});
