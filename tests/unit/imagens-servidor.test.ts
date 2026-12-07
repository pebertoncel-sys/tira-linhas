import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm, truncate, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-img-'));
process.env.TIRA_LINHAS_DADOS = tmp;
const { apagarImagensSemUso, imagensSemUso, guardarImagem, lerImagem } = await import('../../server/imagens.ts');
after(() => rm(tmp, { recursive: true, force: true }));

const PASTA = path.join(tmp, 'imagens');
const nome = (c: string, tipo = 'png') => `${c.repeat(32)}.${tipo}`;
const ontem = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

async function guardar(arquivo: string, recente = false) {
  await mkdir(PASTA, { recursive: true });
  await writeFile(path.join(PASTA, arquivo), Buffer.alloc(1000));
  if (!recente) await utimes(path.join(PASTA, arquivo), ontem, ontem);
}

test('imagens sem uso: só lista o que nenhum projeto, versão ou lixeira cita, e não as recentes', async () => {
  await mkdir(path.join(tmp, 'projetos'), { recursive: true });
  await mkdir(path.join(tmp, 'lixeira'), { recursive: true });
  for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) await guardar(nome(c));
  await guardar(nome('9'), true);
  await writeFile(path.join(tmp, 'projetos', 'p-1.json'), JSON.stringify({ imagens: [{ arquivo: nome('a') }] }));
  // Projeto que não abre continua protegendo as imagens que cita.
  await writeFile(path.join(tmp, 'projetos', 'p-ruim.json'), `{ quebrado ${nome('b')}`);
  await writeFile(path.join(tmp, 'projetos', 'p-2.json'), JSON.stringify({ versoes: [{ imagens: [nome('c')] }] }));
  await writeFile(path.join(tmp, 'lixeira', 'p-3-1700000000000.json'), JSON.stringify({ x: nome('d') }));
  const r = await imagensSemUso();
  assert.deepEqual(
    r.itens.map((i) => i.arquivo),
    [nome('e'), nome('f')],
  );
  assert.equal(r.total, 2000);
});

test('imagens sem uso: apagar pede confirmação e refaz a lista na hora', async () => {
  await assert.rejects(apagarImagensSemUso([nome('e')], undefined), /Confirme/);
  await assert.rejects(apagarImagensSemUso('tudo', true), /inválida/);
  // "f" voltou a ser usada entre a lista e a confirmação: fica.
  await writeFile(path.join(tmp, 'projetos', 'p-4.json'), JSON.stringify({ imagens: [{ arquivo: nome('f') }] }));
  const apagadas = await apagarImagensSemUso([nome('e'), nome('f'), nome('a'), '../projetos/p-1.json'], true);
  assert.deepEqual(apagadas, [nome('e')]);
  const restam = await readdir(PASTA);
  for (const c of ['a', 'b', 'c', 'd', 'f', '9']) assert.ok(restam.includes(nome(c)), c);
  assert.ok(!restam.includes(nome('e')));
  assert.deepEqual(await readdir(path.join(tmp, 'projetos')), ['p-1.json', 'p-2.json', 'p-4.json', 'p-ruim.json']);
});

test('imagens sem uso: enviar de novo uma imagem antiga renova a data e ela não é apagada', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  const { arquivo } = await guardarImagem('a.png', png.toString('base64'));
  await utimes(path.join(PASTA, arquivo), ontem, ontem);
  assert.ok(
    (await imagensSemUso()).itens.some((i) => i.arquivo === arquivo),
    'antiga e sem uso: aparece',
  );
  // A pessoa envia a mesma foto num projeto aberto, ainda não salvo.
  assert.equal((await guardarImagem('de-novo.png', png.toString('base64'))).arquivo, arquivo);
  assert.ok(!(await imagensSemUso()).itens.some((i) => i.arquivo === arquivo), 'recente: some da lista');
  assert.deepEqual(await apagarImagensSemUso([arquivo], true), []);
  assert.ok((await readdir(PASTA)).includes(arquivo));
});

test('imagens: SVG guardado antes da mudança não é mais servido', async () => {
  await guardar(nome('7', 'svg'));
  await assert.rejects(lerImagem(nome('7', 'svg')), /não encontrada/);
});

test('imagens: envio recusado quando o total guardado passaria do limite', async () => {
  // truncate cria o arquivo grande sem escrever 500 MB no disco.
  await writeFile(path.join(PASTA, nome('8')), '');
  await truncate(path.join(PASTA, nome('8')), 500 * 1024 * 1024 - 5000);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  const grande = Buffer.concat([png, Buffer.alloc(10_000)]);
  await assert.rejects(guardarImagem('a.png', grande.toString('base64')), /passam de 500 MB/);
  await rm(path.join(PASTA, nome('8')));
});
