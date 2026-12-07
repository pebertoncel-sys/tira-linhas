/**
 * Mede a revisão de pasta em cenários controlados: tempo e pico de memória.
 * Uso: node --expose-gc scripts/medir-revisao.ts
 * Cria as pastas num diretório temporário e apaga no fim. Não usa rede.
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { revisarPasta } from '../server/pasta.ts';

const tmp = await mkdtemp(path.join(tmpdir(), 'tl-medir-'));
const pagina = (kb: number) => {
  const bloco =
    '<section><h2>Título</h2><p>Texto de exemplo com <a href="#">link</a>.</p><img src="x.png"></section>\n';
  return `<!doctype html><html lang="pt-BR"><title>t</title><body>${bloco.repeat(Math.ceil((kb * 1024) / bloco.length))}</body></html>`;
};

async function cenario(nome: string, montar: (d: string) => Promise<void>) {
  const d = path.join(tmp, nome);
  await mkdir(d, { recursive: true });
  await montar(d);
  return d;
}

const cenarios: [string, string][] = [
  [
    '300 páginas de 1,4 MB',
    await cenario('grandes', async (d) => {
      const t = pagina(1400);
      for (let i = 0; i < 300; i++) await writeFile(path.join(d, `p${i}.html`), t);
    }),
  ],
  [
    '20 000 arquivos pequenos',
    await cenario('muitos', async (d) => {
      for (let p = 0; p < 100; p++) {
        await mkdir(path.join(d, `p${p}`));
        for (let i = 0; i < 200; i++) await writeFile(path.join(d, `p${p}`, `a${i}.txt`), 'x');
      }
      await writeFile(path.join(d, 'index.html'), pagina(10));
    }),
  ],
  [
    '6 000 pastas vazias',
    await cenario('pastas', async (d) => {
      for (let i = 0; i < 6000; i++) await mkdir(path.join(d, `d${i}`));
      await writeFile(path.join(d, 'index.html'), pagina(10));
    }),
  ],
];

const gc = (globalThis as { gc?: () => void }).gc;
console.log(`Node ${process.version}, ${process.platform}`);
for (const [nome, d] of cenarios)
  for (const [rotulo, orcamento] of [
    ['sem orçamento (como antes)', Number.POSITIVE_INFINITY],
    ['orçamento padrão', undefined],
  ] as const) {
    gc?.();
    const base = process.memoryUsage().rss;
    let pico = base;
    const relogio = setInterval(() => {
      pico = Math.max(pico, process.memoryUsage().rss);
    }, 5);
    const t0 = performance.now();
    const r = await revisarPasta({ raiz: d, achados: [], feitas: [] }, orcamento ? { orcamento } : {});
    const ms = performance.now() - t0;
    clearInterval(relogio);
    pico = Math.max(pico, process.memoryUsage().rss);
    console.log(
      `${nome} | ${rotulo}: ${Math.round(ms)} ms, pico +${Math.round((pico - base) / 1024 / 1024)} MB, ` +
        `${r.paginas.length} páginas, ${r.achados.length} achados`,
    );
  }
await rm(tmp, { recursive: true, force: true });
