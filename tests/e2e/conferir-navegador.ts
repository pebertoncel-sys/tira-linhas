/**
 * Roda antes da suíte E2E. Se o navegador não abrir, a suíte para aqui com uma mensagem só,
 * em vez de cada teste falhar com o mesmo erro.
 */
import { rm } from 'node:fs/promises';
import { abrirNavegador, navegadorAberto, tmp } from './apoio.ts';

try {
  const b = await abrirNavegador();
  console.log(`Navegador dos testes: ${navegadorAberto()} ${b.version()}`);
  await b.close();
} catch (e) {
  console.error(`\nOs testes de navegador não rodaram. ${(e as Error).message}\n`);
  process.exitCode = 1;
} finally {
  await rm(tmp, { recursive: true, force: true });
}
