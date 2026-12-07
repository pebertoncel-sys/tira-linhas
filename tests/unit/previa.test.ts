import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import {
  criarServidorPrevia,
  MAX_PREVIAS,
  ORCAMENTO_PREVIAS,
  pesoPrevia,
  previasVivas,
  registrarPrevia,
} from '../../server/previa.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-previa-'));
let servidor: Server;
let base = '';
before(async () => {
  servidor = criarServidorPrevia(() => ['http://127.0.0.1:1']);
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(async () => {
  await new Promise((ok) => servidor.close(ok));
  await rm(tmp, { recursive: true, force: true });
});

const pagina = (texto: string) => ({ memoria: { 'index.html': texto } });
const status = async (codigo: string, arquivo = '') => (await fetch(`${base}/${codigo}/${arquivo}`)).status;

test('prévias: o orçamento em bytes tira as mais antigas, mesmo abaixo do limite de quantidade', async () => {
  // Três códigos colados de 6 milhões de caracteres: cerca de 12 MB estimados cada, 36 MB juntos.
  const grande = () => pagina('x'.repeat(6_000_000));
  const [a, b, c] = [registrarPrevia(grande()), registrarPrevia(grande()), registrarPrevia(grande())];
  assert.equal(await status(a!), 404, 'a mais antiga saiu');
  assert.equal(await status(b!), 200);
  assert.equal(await status(c!), 200);
  assert.ok(previasVivas().bytes <= ORCAMENTO_PREVIAS, `${previasVivas().bytes} bytes estimados`);
});

test('prévias: sai a menos usada, não a primeira registrada', async () => {
  const orcamento = 3 * pesoPrevia(pagina('y'.repeat(1000)));
  const a = registrarPrevia(pagina('y'.repeat(1000)), orcamento);
  const b = registrarPrevia(pagina('y'.repeat(1000)), orcamento);
  const c = registrarPrevia(pagina('y'.repeat(1000)), orcamento);
  assert.equal(await status(a), 200, 'usar a prévia a renova');
  const d = registrarPrevia(pagina('y'.repeat(1000)), orcamento);
  assert.equal(await status(b), 404, 'a menos usada saiu');
  for (const x of [a, c, d]) assert.equal(await status(x), 200);
  assert.deepEqual(previasVivas(), { quantidade: 3, bytes: orcamento });
});

test('prévias: o limite de quantidade continua valendo', async () => {
  const codigos = [...Array(MAX_PREVIAS + 1)].map((_, i) => registrarPrevia(pagina(`p${i}`)));
  assert.equal(await status(codigos[0]!), 404);
  assert.equal(await status(codigos[1]!), 200);
  assert.equal(previasVivas().quantidade, MAX_PREVIAS);
});

test('prévias: uma prévia maior que o orçamento é recusada com mensagem, sem endereço e sem tirar as outras', async () => {
  const fica = registrarPrevia(pagina('z'));
  const antes = previasVivas();
  assert.throws(() => registrarPrevia(pagina('z'.repeat(10_000)), 5_000), {
    status: 413,
    message: /grande demais para a prévia/,
  });
  assert.deepEqual(previasVivas(), antes);
  assert.equal(await status(fica), 200);
});

test('prévias: prévia de pasta conta só o caminho, não o que há na pasta', async () => {
  await writeFile(path.join(tmp, 'index.html'), `<p>${'w'.repeat(3_000_000)}</p>`);
  const o = { raiz: tmp };
  assert.ok(pesoPrevia(o) < 2_000, `${pesoPrevia(o)} bytes estimados`);
  const codigo = registrarPrevia(o);
  const r = await fetch(`${base}/${codigo}/`);
  assert.equal(r.status, 200);
  assert.ok((await r.text()).length > 3_000_000);
});

test('prévias: pedido em andamento quando a prévia sai termina, e ela não volta', async () => {
  const orcamento = 2 * pesoPrevia({ raiz: tmp });
  const codigo = registrarPrevia({ raiz: tmp }, orcamento);
  const pedido = fetch(`${base}/${codigo}/`).then(async (r) => ({
    status: r.status,
    tamanho: (await r.text()).length,
  }));
  // O evento "request" roda logo depois da parte síncrona do servidor, que já achou a prévia e espera a leitura.
  // Nesse momento, duas prévias novas tiram a do pedido.
  servidor.once('request', () => {
    registrarPrevia({ raiz: tmp }, orcamento);
    registrarPrevia({ raiz: tmp }, orcamento);
  });
  const r = await pedido;
  // O HTML servido leva também o script de medição da prévia.
  assert.ok(r.status === 200 && r.tamanho > 3_000_007, `o pedido em andamento termina inteiro: ${JSON.stringify(r)}`);
  assert.equal(await status(codigo), 404, 'a prévia que saiu não volta');
  assert.deepEqual(previasVivas(), { quantidade: 2, bytes: orcamento });
});
