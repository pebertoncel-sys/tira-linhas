import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, test } from 'node:test';
import type { Browser } from 'playwright-core';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { ajustar, PARTIDOS, proporDirecoes } from '../../src/core/direcoes.ts';
import { FONTES, PARES } from '../../src/core/fontes.ts';
import { gerarArquivos } from '../../src/core/paginas.ts';
import { NOMES_COR } from '../../src/core/paleta.ts';
import { montarSite, VARIANTES } from '../../src/core/site.ts';
import type { Direcao, EstrategiaCor, Partido, Setor, TipoSecao } from '../../src/core/tipos.ts';
import { abrirNavegador, foto, tmp, vigiar } from './apoio.ts';

const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let nav: Browser;
before(async () => {
  nav = await abrirNavegador();
});
after(() => nav?.close());

const SETOR: Record<Partido, Setor> = {
  coluna: 'saude',
  cartaz: 'cultura',
  indice: 'profissional',
  vitrine: 'loja',
  balcao: 'educacao',
  faixa: 'comunidade',
  mapa: 'tecnologia',
};

async function gravar(pasta: string, arq: Record<string, string>) {
  await mkdir(path.join(pasta, 'fontes'), { recursive: true });
  for (const [n, t] of Object.entries(arq)) await writeFile(path.join(pasta, n), t);
  for (const f of Object.values(FONTES))
    await writeFile(path.join(pasta, 'fontes', f.arquivo), readFileSync(`node_modules/${f.pacote}/files/${f.arquivo}`));
}

const partidos = Object.keys(PARTIDOS) as Partido[];
for (const [k, partido] of partidos.entries())
  test(`composição ${partido}: páginas em 320, 375, 768 e 1280px`, { timeout: 120_000 }, async () => {
    const b = { ...briefVazio(), nome: 'Ateliê Conceição', setor: SETOR[partido], contato: 'Rua das Flores, 10' };
    if (k % 2)
      b.conteudo =
        'Restauração de móveis antigos e contemporâneos — madeira maciça — R$ 1.250,00\nEncadernação — A partir de R$ 90';
    const e = analisarBrief(b).efetivo;
    let d: Direcao | undefined;
    for (let s = 0; s < 80 && !d; s++) d = proporDirecoes(e, s).find((x) => x.partido === partido);
    assert.ok(d);
    d = ajustar(
      d,
      { estrategia: (Object.keys(NOMES_COR) as EstrategiaCor[])[k % 6]!, tipo: PARES[(k * 3) % PARES.length]!.id },
      e,
    );
    const site = montarSite(e, d, null, false);
    const arq = gerarArquivos(e, d, site);
    const pasta = path.join(tmp, `p-${partido}`);
    await gravar(pasta, arq);
    for (const l of [320, 375, 768, 1280]) {
      const c = await nav.newContext({ viewport: { width: l, height: 800 } });
      const p = await c.newPage();
      const erros = vigiar(p);
      for (const n of ['index.html', 'ofertas.html', 'oferta-1.html', 'sobre.html', 'contato.html']) {
        await p.goto(pathToFileURL(path.join(pasta, n)).href);
        await p.evaluate(() => document.fonts.ready);
        const r = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        assert.ok(r[0]! <= r[1]! + 1, `${partido} ${n} ${l}px: ${r}`);
        await p.evaluate(AXE);
        const v = await p.evaluate(async () => {
          const x = await (window as any).axe.run({ preload: false });
          return x.violations.map((y: any) => `${y.id}: ${y.nodes.map((m: any) => m.target.join(' ')).join(', ')}`);
        });
        assert.deepEqual(v, [], `${partido} ${n} ${l}px`);
        if (n === 'index.html' && l !== 320 && l !== 768) await foto(p, `site-${partido}-${l}`, true);
      }
      assert.deepEqual(erros, []);
      await c.close();
    }
  });

test('toda variação de seção em toda composição cabe em 320px e passa no axe', { timeout: 180_000 }, async () => {
  const c = await nav.newContext({ viewport: { width: 320, height: 800 } });
  const p = await c.newPage();
  const e = analisarBrief({ ...briefVazio(), nome: 'Teste', setor: 'loja' }).efetivo;
  const base = proporDirecoes(e, 0)[0]!;
  let n = 0;
  for (const partido of partidos) {
    const d = { ...base, partido };
    const site = montarSite(e, d, null);
    for (const tipo of Object.keys(VARIANTES) as TipoSecao[])
      for (const variante of Object.keys(VARIANTES[tipo])) {
        const s2 = { secoes: site.secoes.map((s) => (s.tipo === tipo ? { ...s, variante } : s)) };
        const pasta = path.join(tmp, 'var');
        if (!n) await gravar(pasta, {});
        for (const [k, t] of Object.entries(gerarArquivos(e, d, s2))) await writeFile(path.join(pasta, k), t);
        await p.setViewportSize({ width: n % 2 ? 320 : 1100, height: 800 });
        await p.goto(pathToFileURL(path.join(pasta, 'index.html')).href);
        const r = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        assert.ok(r[0]! <= r[1]! + 1, `${partido} ${tipo} ${variante}: ${r}`);
        await p.evaluate(AXE);
        const v = await p.evaluate(async () =>
          (await (window as any).axe.run({ preload: false })).violations.map(
            (y: any) => `${y.id} ${y.nodes[0].target}`,
          ),
        );
        assert.deepEqual(v, [], `${partido} ${tipo} ${variante}`);
        n++;
      }
  }
  assert.ok(n >= 140);
  await c.close();
});
