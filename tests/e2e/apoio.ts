import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Browser, chromium, firefox, type Page } from 'playwright-core';

export const tmp = await mkdtemp(path.join(tmpdir(), 'tl-e2e-'));
process.env.TIRA_LINHAS_DADOS = path.join(tmp, 'dados');
export const CAPTURAS = path.resolve('capturas');
await mkdir(CAPTURAS, { recursive: true });

const NOMES: Record<string, string> = {
  chrome: 'o Chrome',
  msedge: 'o Edge',
  firefox: 'o Firefox do Playwright',
  chromium: 'o Chromium do Playwright',
};
const nome = (qual: string) => NOMES[qual] ?? `o navegador “${qual}”`;
const primeiraLinha = (e: unknown) =>
  String((e as Error)?.message ?? e)
    .split('\n')[0]
    ?.trim() ?? '';
export const ESPERA_NOVA_TENTATIVA = 4000;
let aberto = '';
/** Nome do navegador que abriu por último, para o relatório. */
export const navegadorAberto = () => aberto;

function lancar(qual: string): Promise<Browser> {
  if (qual === 'firefox') return firefox.launch();
  if (qual === 'chromium') return chromium.launch();
  return chromium.launch({ channel: qual });
}

/** Tenta os navegadores na ordem; se nenhum abrir, espera e tenta de novo uma única vez. */
async function primeiroQueAbre(opcoes: string[], espera: number): Promise<Browser> {
  const falhas: string[] = [];
  for (const rodada of [1, 2]) {
    if (rodada === 2) await new Promise((ok) => setTimeout(ok, espera));
    falhas.length = 0;
    for (const qual of opcoes)
      try {
        const b = await lancar(qual);
        aberto = nome(qual).replace(/^o /, '');
        return b;
      } catch (e) {
        falhas.push(`${nome(qual)} não abriu: ${primeiraLinha(e)}`);
      }
  }
  throw new Error(`${falhas.join('. ')}. Tentei duas vezes, com ${espera / 1000} s de intervalo.`);
}

/**
 * Usa o Chrome ou o Edge já instalado; não baixa navegador. TL_NAVEGADOR escolhe um:
 * chrome, msedge, firefox ou chromium (os dois últimos precisam do navegador do Playwright instalado à parte).
 */
export function abrirNavegador(espera = ESPERA_NOVA_TENTATIVA): Promise<Browser> {
  const pedido = process.env.TL_NAVEGADOR;
  return primeiroQueAbre(pedido ? [pedido] : ['chrome', 'msedge', 'chromium'], espera);
}

/** Junta erros de console da página. */
export function vigiar(p: Page): string[] {
  const erros: string[] = [];
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  p.on('pageerror', (e) => erros.push(String(e)));
  return erros;
}

export const foto = (p: Page, nome: string, inteira = false) =>
  p.screenshot({ path: path.join(CAPTURAS, `${nome}.png`), fullPage: inteira });
