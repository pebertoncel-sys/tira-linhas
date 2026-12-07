import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import type { Browser, Page } from 'playwright-core';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { PARTIDOS, proporDirecoes } from '../../src/core/direcoes.ts';
import { FONTES, PARES } from '../../src/core/fontes.ts';
import { gerarArquivos } from '../../src/core/paginas.ts';
import { montarSite } from '../../src/core/site.ts';
import type { Partido } from '../../src/core/tipos.ts';
import { abrirNavegador, foto, tmp } from './apoio.ts';

/**
 * Compara só a estrutura: cor, letra, forma, desenho e espaço são iguais em todas.
 * Cada peça tem posição e tamanho. Um sinal difere quando a peça só existe em uma,
 * anda para o lado (5% da tela, ao menos 24px), desce 64px, muda 15% de largura ou
 * 30% de altura, ou quando o título muda 15% de tamanho. Em cada largura, todo par
 * de composições difere em dois sinais. É geometria, não opinião de pessoas.
 */
type Medida = Record<string, number | null>;
const PAGINAS = ['index.html', 'ofertas.html', 'oferta-1.html', 'sobre.html', 'contato.html'];
const LARGURAS = [320, 375, 768, 1280];
const partidos = Object.keys(PARTIDOS) as Partido[];

let nav: Browser;
before(async () => {
  nav = await abrirNavegador();
});
after(() => nav?.close());

const medir = (p: Page): Promise<Medida> =>
  p.evaluate(() => {
    const m: Record<string, number | null> = {};
    const sec = document.querySelector('main > .secao') as HTMLElement;
    const topo = sec.getBoundingClientRect().top;
    const pecas = {
      titulo: 'h1',
      desenho: 'svg.arte',
      imagem: '.img',
      formulario: 'form',
      acao: '.botao',
      item1: 'li',
      item2: 'li + li',
    };
    for (const [k, seletor] of Object.entries(pecas)) {
      const r = sec.querySelector(seletor)?.getBoundingClientRect();
      m[`${k} x`] = r ? r.x : null;
      m[`${k} y`] = r ? r.y - topo : null;
      m[`${k} largura`] = r ? r.width : null;
      if (k !== 'titulo') m[`${k} altura`] = r ? r.height : null;
    }
    m['letra do titulo'] = parseFloat(getComputedStyle(sec.querySelector('h1')!).fontSize);
    return m;
  });

function diferencas(a: Medida, b: Medida, tela: number): string[] {
  return Object.keys(a).filter((k) => {
    const [x, y] = [a[k], b[k]];
    if (x == null || y == null) return x !== y;
    const razao = Math.max(x, y) / Math.max(1, Math.min(x, y));
    if (k.startsWith('letra')) return razao >= 1.15;
    if (k.endsWith(' x')) return Math.abs(x - y) >= Math.max(24, tela * 0.05);
    if (k.endsWith(' y')) return Math.abs(x - y) >= 64;
    if (k.endsWith(' largura')) return razao >= 1.15 && Math.abs(x - y) >= 24;
    return razao >= 1.3 && Math.abs(x - y) >= 48;
  });
}

for (const pagina of PAGINAS)
  test(`distinção: ${pagina} muda a estrutura em todo par de composições, de 320 a 1280px`, {
    timeout: 180_000,
  }, async () => {
    const e = analisarBrief({ ...briefVazio(), nome: 'Ateliê Conceição', setor: 'loja' }).efetivo;
    const base = proporDirecoes(e, 0)[0]!;
    const p = await nav.newPage();
    for (const partido of partidos) {
      const d = { ...base, partido };
      const pasta = path.join(tmp, `d-${pagina}-${partido}`);
      await mkdir(pasta, { recursive: true });
      for (const [n, t] of Object.entries(gerarArquivos(e, d, montarSite(e, d, null, false))))
        await writeFile(path.join(pasta, n), t);
    }
    const iguais: string[] = [];
    const problemas: string[] = [];
    for (const tela of LARGURAS) {
      await p.setViewportSize({ width: tela, height: 800 });
      const medidas = new Map<Partido, Medida>();
      for (const partido of partidos) {
        await p.goto(pathToFileURL(path.join(tmp, `d-${pagina}-${partido}`, pagina)).href);
        const m = await medir(p);
        medidas.set(partido, m);
        const largura = m['titulo largura'] ?? 0;
        // No celular o título perde no máximo recuo e painel; em duas colunas, metade da tela.
        if (largura < (tela < 720 ? tela * 0.7 : tela < 940 ? 200 : 280))
          problemas.push(`${tela}px ${partido}: título espremido em ${largura}px`);
        const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (sobra > 0) problemas.push(`${tela}px ${partido}: rolagem lateral de ${sobra}px`);
      }
      for (const [i, a] of partidos.entries())
        for (const b of partidos.slice(i + 1)) {
          const dif = diferencas(medidas.get(a)!, medidas.get(b)!, tela);
          if (dif.length < 2) iguais.push(`${tela}px ${a} e ${b} (${dif.join(', ') || 'nada muda'})`);
        }
    }
    await p.close();
    assert.deepEqual([...problemas, ...iguais], []);
  });

test('títulos internos: nenhuma palavra é partida, em toda composição e letra', { timeout: 180_000 }, async () => {
  const e = analisarBrief({ ...briefVazio(), nome: 'Ateliê Conceição', setor: 'educacao' }).efetivo;
  const base = proporDirecoes(e, 0)[0]!;
  const p = await nav.newPage();
  const pasta = path.join(tmp, 'd-letras');
  await mkdir(path.join(pasta, 'fontes'), { recursive: true });
  for (const x of Object.values(FONTES))
    await writeFile(path.join(pasta, 'fontes', x.arquivo), readFileSync(`node_modules/${x.pacote}/files/${x.arquivo}`));
  const partidas: string[] = [];
  for (const partido of partidos)
    for (const par of PARES) {
      const d = { ...base, partido, tipo: par.id };
      for (const [n, t] of Object.entries(gerarArquivos(e, d, montarSite(e, d, null))))
        await writeFile(path.join(pasta, n), t);
      for (const pagina of PAGINAS.slice(1)) {
        await p.goto(pathToFileURL(path.join(pasta, pagina)).href);
        await p.evaluate(() => document.fonts.ready);
        for (const largura of [320, 375, 768, 1280]) {
          await p.setViewportSize({ width: largura, height: 800 });
          const sobra = await p.evaluate(() => {
            const h = document.querySelector('h1')!;
            const tem = h.getBoundingClientRect().width;
            h.style.cssText = 'width:min-content;overflow-wrap:normal';
            const quer = h.getBoundingClientRect().width;
            h.style.cssText = '';
            return quer - tem;
          });
          if (sobra > 1) partidas.push(`${partido} ${par.id} ${pagina} ${largura}px: ${Math.round(sobra)}`);
        }
      }
    }
  assert.deepEqual(partidas, []);
  await p.close();
});

test('páginas internas: axe sem violação e controles dentro da tela, em toda composição', {
  timeout: 240_000,
}, async () => {
  const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  const e = analisarBrief({ ...briefVazio(), nome: 'Ateliê Conceição', setor: 'loja' }).efetivo;
  const base = proporDirecoes(e, 0)[0]!;
  const p = await nav.newPage();
  const achados: string[] = [];
  for (const partido of partidos) {
    const d = { ...base, partido };
    const pasta = path.join(tmp, `d-axe-${partido}`);
    await mkdir(pasta, { recursive: true });
    for (const [n, t] of Object.entries(gerarArquivos(e, d, montarSite(e, d, null, false))))
      await writeFile(path.join(pasta, n), t);
    for (const tela of [320, 768, 1280]) {
      await p.setViewportSize({ width: tela, height: 800 });
      for (const pagina of PAGINAS.slice(1)) {
        await p.goto(pathToFileURL(path.join(pasta, pagina)).href);
        await p.evaluate(AXE);
        const v: string[] = await p.evaluate(async () => {
          const r = await (window as any).axe.run(document, {
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
          });
          return r.violations.map((x: any) => `${x.id}: ${x.nodes.map((n: any) => n.target.join(' ')).join(', ')}`);
        });
        achados.push(...v.map((x) => `${partido} ${pagina} ${tela}px ${x}`));
        // Todo controle do conteúdo cabe na largura da tela.
        const fora: string[] = await p.evaluate(() =>
          [...document.querySelectorAll('main :is(h1, a, button, input, textarea, select)')]
            .filter((x) => {
              const r = x.getBoundingClientRect();
              return r.width > 0 && (r.left < 0 || r.right > innerWidth);
            })
            .map((x) => x.outerHTML.slice(0, 60)),
        );
        achados.push(...fora.map((x) => `${partido} ${pagina} ${tela}px fora da tela: ${x}`));
        // Na Coluna, abaixo de 940px, todas as seções da página interna começam na mesma margem.
        if (partido === 'coluna' && tela < 940) {
          const margens: number[] = await p.evaluate(() =>
            [...document.querySelectorAll('main > .secao > .miolo')].map((m) =>
              Math.round(m.getBoundingClientRect().left),
            ),
          );
          if (new Set(margens).size > 1)
            achados.push(`coluna ${pagina} ${tela}px margens diferentes: ${margens.join(', ')}`);
        }
        // Capturas para a revisão visual, nas quatro larguras do teste de distinção.
        for (const l of tela === 320 ? [320, 375] : [tela]) {
          await p.setViewportSize({ width: l, height: 800 });
          await foto(p, `interna-${partido}-${pagina.replace('.html', '')}-${l}`, true);
        }
        await p.setViewportSize({ width: tela, height: 800 });
      }
    }
  }
  await p.close();
  assert.deepEqual(achados, []);
});

test('variação: cada combinação das seções de baixo passa no axe e cabe na tela, em toda composição', {
  timeout: 300_000,
}, async () => {
  const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  const e = analisarBrief({ ...briefVazio(), nome: 'Ateliê Conceição', setor: 'loja' }).efetivo;
  const base = proporDirecoes(e, 0)[0]!;
  const p = await nav.newPage();
  const achados: string[] = [];
  for (const partido of partidos) {
    const vistas = new Set<string>();
    // As sementes de 0 a 15 cobrem todas as combinações de até quatro seções com duas opções.
    for (let semente = 0; semente < 16; semente++) {
      const d = { ...base, partido, semente };
      const site = montarSite(e, d, null);
      const chave = site.secoes.map((s) => s.variante).join(',');
      if (vistas.has(chave) && semente !== 15) continue;
      vistas.add(chave);
      const pasta = path.join(tmp, `d-var-${partido}-${semente}`);
      await mkdir(pasta, { recursive: true });
      for (const [n, t] of Object.entries(gerarArquivos(e, d, site))) await writeFile(path.join(pasta, n), t);
      await p.goto(pathToFileURL(path.join(pasta, 'index.html')).href);
      for (const tela of [320, 1280]) {
        await p.setViewportSize({ width: tela, height: 800 });
        await p.evaluate(AXE);
        const v: string[] = await p.evaluate(async () => {
          const r = await (window as any).axe.run(document, {
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
          });
          return r.violations.map((x: any) => `${x.id}: ${x.nodes.map((n: any) => n.target.join(' ')).join(', ')}`);
        });
        achados.push(...v.map((x) => `${partido} ${chave} ${tela}px ${x}`));
        const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (sobra > 0) achados.push(`${partido} ${chave} ${tela}px: rolagem lateral de ${sobra}px`);
        if (semente === 15) await foto(p, `variacao-${partido}-${tela}`, true);
      }
    }
    if (vistas.size < 4) achados.push(`${partido}: só ${vistas.size} combinações`);
  }
  await p.close();
  assert.deepEqual(achados, []);
});
