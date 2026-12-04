import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Browser, chromium, type Page } from 'playwright-core';

export const tmp = await mkdtemp(path.join(tmpdir(), 'tl-e2e-'));
process.env.TIRA_LINHAS_DADOS = path.join(tmp, 'dados');
export const CAPTURAS = path.resolve('capturas');
await mkdir(CAPTURAS, { recursive: true });

/** Usa o Chrome ou o Edge já instalado; não baixa navegador. TL_NAVEGADOR=msedge força um deles. */
export async function abrirNavegador(): Promise<Browser> {
  const pedido = process.env.TL_NAVEGADOR;
  if (pedido) return chromium.launch({ channel: pedido });
  for (const channel of ['chrome', 'msedge'])
    try {
      return await chromium.launch({ channel });
    } catch {
      /* tenta o próximo */
    }
  return chromium.launch();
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
