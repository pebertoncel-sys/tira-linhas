import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { lerIndice, mudancasGit } from '../../server/git.ts';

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
function indice(versao: number, nomes: string[], estendido = false): Buffer {
  const partes = [Buffer.from('DIRC'), Buffer.alloc(8)];
  partes[1]!.writeUInt32BE(versao, 0);
  partes[1]!.writeUInt32BE(nomes.length, 4);
  for (const n of nomes) {
    const fixo = Buffer.alloc(62 + (estendido ? 2 : 0));
    fixo.writeUInt32BE(3, 36);
    fixo.write('aa'.repeat(20), 40, 'hex');
    fixo.writeUInt16BE((estendido ? 0x4000 : 0) | Math.min(n.length, 0xfff), 60);
    const usado = fixo.length + Buffer.byteLength(n);
    partes.push(fixo, Buffer.from(n), Buffer.alloc(8 - (usado % 8)));
  }
  return Buffer.concat(partes);
}

test('git: índice lido nas versões 2 e 3; outro formato é recusado', () => {
  assert.deepEqual(
    lerIndice(indice(2, ['a.html', 'pasta/um-nome-mais-longo.css']))?.map((e) => e.caminho),
    ['a.html', 'pasta/um-nome-mais-longo.css'],
  );
  assert.deepEqual(
    lerIndice(indice(3, ['x', 'yy'], true))?.map((e) => e.caminho),
    ['x', 'yy'],
  );
  assert.equal(lerIndice(indice(4, ['a'])), null);
  assert.equal(lerIndice(Buffer.from('lixo')), null);
  assert.equal(lerIndice(indice(2, ['a']).subarray(0, 40)), null);
});

test('git: caminho do índice que sai da pasta é ignorado; .git em arquivo só avisa', async () => {
  const d = path.join(tmp, 'forjado');
  await mkdir(path.join(d, '.git'), { recursive: true });
  await writeFile(path.join(tmp, 'fora.txt'), 'fora');
  await writeFile(path.join(d, '.git', 'index'), indice(2, ['../fora.txt', '.env', 'some.html']));
  const m = await mudancasGit(d);
  assert.deepEqual(m.mudados, []);
  assert.deepEqual(m.apagados, ['some.html']);

  const w = path.join(tmp, 'worktree');
  await mkdir(w);
  await writeFile(path.join(w, '.git'), 'gitdir: ../outro');
  assert.match((await mudancasGit(w)).avisos.join(), /worktree/);
  assert.deepEqual(await mudancasGit(path.join(tmp, 'forjado', 'nao-existe')), {
    mudados: [],
    apagados: [],
    avisos: [''],
  });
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
