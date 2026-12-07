import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { unzipSync } from 'fflate';
import type { Browser, Page } from 'playwright-core';
import { novoProjeto } from '../../src/core/projeto.ts';
import { abrirNavegador, foto, tmp, vigiar } from './apoio.ts';

const { iniciar } = await import('../../server/app.ts');
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let app: Awaited<ReturnType<typeof iniciar>>;
let nav: Browser;

before(async () => {
  app = await iniciar(0);
  nav = await abrirNavegador();
});
after(async () => {
  await nav?.close();
  await app?.fechar();
  await rm(tmp, { recursive: true, force: true });
});

async function pagina(largura = 1366, altura = 850): Promise<{ p: Page; erros: string[] }> {
  const c = await nav.newContext({
    viewport: { width: largura, height: altura },
    acceptDownloads: true,
    bypassCSP: true,
  });
  const p = await c.newPage();
  const erros = vigiar(p);
  await p.goto(app.url);
  return { p, erros };
}

async function axe(p: Page, onde: string) {
  await p.evaluate(AXE);
  const v = await p.evaluate(async () => {
    const r = await (window as any).axe.run(document, {
      iframes: false,
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    });
    return r.violations.map((x: any) => `${x.id}: ${x.nodes.map((n: any) => n.target.join(' ')).join(', ')}`);
  });
  assert.deepEqual(v, [], `axe em ${onde}`);
}

/** Jargão que não deve aparecer na tela, nem em rótulos para leitor de tela. */
async function semJargao(p: Page, onde: string) {
  const achados = await p.evaluate(() => {
    const textos = [document.body.innerText];
    for (const el of document.querySelectorAll('[aria-label], [title], [placeholder], [alt]'))
      for (const a of ['aria-label', 'title', 'placeholder', 'alt']) textos.push(el.getAttribute(a) ?? '');
    return textos.join('\n').match(/\b(briefing|tokens?)\b/gi) ?? [];
  });
  assert.deepEqual(achados, [], `jargão em ${onde}`);
}

const semRolagem = async (p: Page, onde: string) =>
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
    `rolagem lateral em ${onde}`,
  );

async function ateDirecoes(p: Page) {
  await p.getByRole('button', { name: 'Novo projeto' }).click();
  await p.getByLabel('Nome', { exact: true }).fill('Padaria Aurora');
  await p.getByLabel('O que a pessoa encontra aqui').fill('Pão de fermentação natural, todo dia às 7h');
  await p.getByLabel('Quem visita e com qual dúvida').fill('Vizinhos que querem saber o que saiu do forno');
  await p
    .getByLabel('Ofertas')
    .fill(
      'Pão de casa — 800 g, casca firme — R$ 18\nFocaccia — alecrim e sal grosso — R$ 22\nBrioche — manteiga e ovos',
    );
  await p.getByLabel('Contato', { exact: true }).fill('Rua das Flores, 10');
  await p.getByRole('button', { name: 'Propor direções' }).click();
  await p.getByRole('heading', { name: 'Direções visuais' }).waitFor();
}
const previa = (p: Page) => p.frameLocator('iframe[title="Prévia do protótipo"]');

test('fluxo completo: briefing, direções, protótipo, versões e entrega', { timeout: 120_000 }, async () => {
  const { p, erros } = await pagina();
  await foto(p, '01-inicio');
  await axe(p, 'início');
  await ateDirecoes(p);
  await p.waitForFunction(() => document.querySelectorAll('.direcao iframe').length === 4);
  await p.waitForTimeout(1500);
  await axe(p, 'direções');
  // Tela alta só para a captura: na captura de página inteira, o Chrome deixa em branco as miniaturas fora da vista.
  await p.setViewportSize({ width: 1366, height: 2200 });
  await p.waitForTimeout(800);
  await foto(p, '03-direcoes', true);
  await p.setViewportSize({ width: 1366, height: 850 });
  assert.equal(await p.locator('.direcao').count(), 4);
  assert.equal(await p.locator('.etiqueta.azul').count(), 1);

  // Guardar, comparar e combinar
  await p
    .getByRole('button', { name: /^Guardar: / })
    .first()
    .click();
  await p
    .getByRole('button', { name: /^Comparar: / })
    .nth(0)
    .click();
  await p
    .getByRole('button', { name: /^Comparar: / })
    .nth(1)
    .click();
  await p.getByRole('button', { name: 'Comparar 2/2' }).click();
  await p.waitForTimeout(1200);
  await axe(p, 'comparar');
  await foto(p, '04-comparar');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Combinar', exact: true }).click();
  await p.getByRole('button', { name: 'Guardar combinação' }).click();
  assert.equal(await p.locator('.direcao').count(), 5);
  await p.getByRole('button', { name: 'Outras direções' }).click();
  assert.equal(await p.locator('.direcao').count(), 6, 'as guardadas ficam');

  // Protótipo navegável
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await previa(p).getByRole('heading', { level: 1 }).waitFor();
  await axe(p, 'protótipo');
  await foto(p, '05-prototipo');
  await previa(p).getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Contato' }).click();
  await previa(p).getByLabel('Seu nome').waitFor();
  await p.waitForFunction(
    () => (document.querySelector('.em-linha select') as HTMLSelectElement).value === 'contato.html',
  );
  // Estados do formulário
  const env = previa(p).locator('form button');
  await env.click();
  assert.ok(await previa(p).getByText('Preencha este campo: seu nome.').isVisible());
  await previa(p).getByLabel('Seu nome').fill('Ana');
  await previa(p).getByLabel('Telefone ou e-mail').fill('1');
  await previa(p).getByLabel('O que você precisa').fill('Pão');
  await previa(p).getByLabel('Estado do protótipo').selectOption('erro');
  await env.click();
  await previa(p).getByText('O envio falhou nesta simulação').waitFor();
  assert.equal(await previa(p).getByLabel('Seu nome').inputValue(), 'Ana');
  await previa(p).getByLabel('Estado do protótipo').selectOption('sucesso');
  await env.click();
  await previa(p).getByText('Simulação concluída').waitFor();
  // Busca e estados da lista
  await p.locator('.em-linha select').selectOption('ofertas.html');
  await previa(p).getByLabel('Buscar nas ofertas').fill('zzz');
  assert.ok(await previa(p).getByText('Nada encontrado').isVisible());
  await previa(p).getByLabel('Buscar nas ofertas').fill('focaccia');
  assert.ok(await previa(p).getByText('1 oferta encontrada').isVisible());

  // Editar uma seção, guardar versão, voltar
  await p.locator('.em-linha select').selectOption('index.html');
  await p.locator('.secao-item summary').first().click();
  await p.locator('.secao-item').first().getByLabel('Título').fill('Pão quente às sete');
  await previa(p).getByRole('heading', { name: 'Pão quente às sete' }).waitFor();
  await p.getByRole('button', { name: /^Versões/ }).click();
  await p.getByLabel('Nome da versão').fill('Primeira');
  await p.getByRole('button', { name: 'Guardar versão' }).click();
  await p.getByRole('button', { name: 'Seções' }).click();
  await p.locator('.secao-item summary').first().click();
  await p.locator('.secao-item').first().getByLabel('Título').fill('Outro título');
  await p.getByRole('button', { name: /^Versões/ }).click();
  await p.getByRole('button', { name: 'Comparar Primeira com o atual' }).click();
  await p.getByRole('cell', { name: 'Outro título' }).waitFor();
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Voltar para Primeira' }).click();
  await previa(p).getByRole('heading', { name: 'Pão quente às sete' }).waitFor();
  await p.getByRole('button', { name: 'Desfazer' }).click();
  await previa(p).getByRole('heading', { name: 'Outro título' }).waitFor();

  // Entrega
  await p.getByRole('button', { name: 'Entrega' }).click();
  await axe(p, 'entrega');
  await foto(p, '07-entrega');
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Baixar site (.zip)' }).click(),
  ]);
  assert.equal(d.suggestedFilename(), 'padaria-aurora.zip');
  const z = unzipSync(new Uint8Array(await readFile(await d.path())));
  const pasta = path.join(tmp, 'zip');
  for (const [n, b] of Object.entries(z)) {
    await cp(await d.path(), path.join(pasta, n)).catch(() => undefined);
    await writeFile(path.join(pasta, n), b);
  }
  // O site exportado abre sozinho, direto do disco
  const c2 = await nav.newContext();
  const s = await c2.newPage();
  const errosSite = vigiar(s);
  await s.goto(pathToFileURL(path.join(pasta, 'index.html')).href);
  await s.getByRole('heading', { name: 'Outro título' }).waitFor();
  assert.ok(
    await s.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some((f) => f.status === 'loaded');
    }),
  );
  await s.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ofertas' }).click();
  await s.getByLabel('Buscar nas ofertas').waitFor();
  assert.deepEqual(errosSite, []);
  await c2.close();

  // Salva e reabre
  await p.getByText('Salvo', { exact: true }).waitFor();
  await p.reload();
  await p
    .getByRole('button', { name: /Padaria Aurora \(?\d?/ })
    .first()
    .click();
  await previa(p).getByRole('heading', { name: 'Outro título' }).waitFor();
  assert.deepEqual(erros, []);
  await p.context().close();
});

test('revisão de pasta: mede, mostra a mudança, aplica e desfaz', { timeout: 120_000 }, async () => {
  const site = path.join(tmp, 'site');
  await cp('tests/fixtures/site-com-problemas', site, { recursive: true });
  const original = await readFile(path.join(site, 'estilo.css'));
  const { p, erros } = await pagina();
  await p.getByRole('button', { name: 'Revisar um site existente' }).click();
  await p.getByLabel('Caminho da pasta').fill(site);
  await p.getByRole('button', { name: 'Revisar', exact: true }).click();
  await p.getByRole('heading', { name: 'Resultado', exact: true }).waitFor({ timeout: 60_000 });
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '', null, { timeout: 60_000 });
  const textos = await p.locator('.achado h3').allTextContents();
  for (const t of [
    'A página passa da largura da tela',
    'Contraste insuficiente no texto',
    'Foco do teclado não muda a aparência',
    'Imagem sem texto alternativo',
  ])
    assert.ok(textos.includes(t), `${t}\n${textos.join('\n')}`);
  await axe(p, 'revisão');
  await foto(p, '06-revisao');
  const antes = textos.filter((t) => t === 'Largura fixa grande').length;
  await p.getByRole('button', { name: /^Ver correção: Largura fixa grande/ }).click();
  await p.locator('.dif .entra').getByText('max-width: 100%').waitFor();
  await axe(p, 'correção');
  await foto(p, '06b-correcao');
  assert.deepEqual(await readFile(path.join(site, 'estilo.css')), original, 'ver não altera');
  await p.getByRole('button', { name: /^Autorizo/ }).click();
  await p.getByRole('heading', { name: 'Correções feitas' }).waitFor();
  assert.ok((await readFile(path.join(site, 'estilo.css'), 'utf8')).includes('max-width: 100%'));
  await p.getByRole('button', { name: 'Revisar de novo' }).click();
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '', null, { timeout: 60_000 });
  const depois = await p.locator('.achado h3').allTextContents();
  assert.ok(!depois.includes('A página passa da largura da tela'), 'a rolagem lateral sumiu na medição');
  assert.equal(depois.filter((t) => t === 'Largura fixa grande').length, antes - 1);
  await p.getByRole('button', { name: /^Desfazer:/ }).click();
  await p.waitForFunction(() => !document.querySelector('[aria-label="Correções feitas"]'));
  assert.deepEqual(await readFile(path.join(site, 'estilo.css')), original);
  assert.deepEqual(
    erros.filter((e) => !/Content Security|404/.test(e)),
    [],
  );
  await p.context().close();
});

test('teclado: pular para o conteúdo, etapas e janela com Esc', { timeout: 60_000 }, async () => {
  const { p } = await pagina();
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.textContent?.trim()), 'Ir para o conteúdo');
  await p.keyboard.press('Enter');
  for (let i = 0; i < 4; i++) {
    await p.keyboard.press('Tab');
    if ((await p.evaluate(() => document.activeElement?.textContent)) === 'Novo projeto') break;
  }
  await p.keyboard.press('Enter');
  await p.getByRole('heading', { name: 'O que este site precisa fazer?' }).waitFor();
  await p.getByLabel('Nome', { exact: true }).focus();
  await p.keyboard.type('Teste');
  await p.getByRole('button', { name: 'Propor direções' }).focus();
  await p.keyboard.press('Enter');
  await p.getByRole('heading', { name: 'Direções visuais' }).waitFor();
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'conteudo');
  const b = p.getByRole('button', { name: /^Ajustar: / }).first();
  await b.focus();
  await p.keyboard.press('Enter');
  await p.getByRole('dialog').waitFor();
  await axe(p, 'ajustar');
  await p.keyboard.press('Escape');
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  assert.ok(await b.evaluate((e) => e === document.activeElement), 'foco volta ao botão');
  await p.context().close();
});

for (const [l, a] of [
  [360, 740],
  [768, 1024],
  [1366, 850],
] as const)
  test(`telas da aplicação em ${l}px: sem rolagem lateral e sem falha do axe`, { timeout: 90_000 }, async () => {
    const { p, erros } = await pagina(l, a);
    await semRolagem(p, 'início');
    await semJargao(p, 'início');
    await ateDirecoes(p);
    await p.getByRole('button', { name: 'Pedido' }).click();
    await semRolagem(p, 'briefing');
    await axe(p, 'briefing');
    await semJargao(p, 'pedido');
    await foto(p, `02-briefing-${l}`);
    for (const t of ['Direções', 'Protótipo', 'Revisão', 'Entrega']) {
      if (t === 'Protótipo') {
        await p
          .getByRole('button', { name: /^Usar esta: / })
          .first()
          .click();
        await p.waitForTimeout(1000);
      } else await p.getByRole('button', { name: t, exact: true }).click();
      await semRolagem(p, t);
      await axe(p, t);
      await semJargao(p, t);
      await foto(p, `tela-${t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}-${l}`);
    }
    assert.deepEqual(erros, []);
    await p.context().close();
  });

test('falhas: servidor fora do ar e conflito não perdem trabalho', { timeout: 60_000 }, async () => {
  const { p } = await pagina();
  await p.getByRole('button', { name: 'Novo projeto' }).click();
  await p.route('**/api/**', (r) => r.abort());
  await p.getByLabel('Nome', { exact: true }).fill('Sem rede');
  await p.getByText('O projeto não foi salvo.').waitFor();
  assert.equal(await p.getByLabel('Nome', { exact: true }).inputValue(), 'Sem rede');
  await p.unroute('**/api/**');
  await p.getByRole('button', { name: 'Tentar de novo' }).click();
  await p.getByText('Salvo', { exact: true }).waitFor();
  // Outra janela salva o mesmo projeto
  const q = await p.context().newPage();
  await q.goto(app.url);
  await q.getByRole('button', { name: /^Sem rede/ }).click();
  const gravou = q.waitForResponse((r) => r.request().method() === 'PUT');
  await q.getByLabel('Contato', { exact: true }).fill('da outra janela');
  await gravou;
  await p.getByLabel('Contato', { exact: true }).fill('desta janela');
  await p.getByText('Outra janela salvou este projeto').waitFor();
  await p.getByRole('button', { name: 'Salvar como cópia' }).click();
  await p.getByText('Salvo', { exact: true }).waitFor();
  assert.equal(await p.getByLabel('Contato', { exact: true }).inputValue(), 'desta janela');
  // Exportação com erro
  await p.getByRole('button', { name: 'Direções', exact: true }).click();
  await p.getByRole('button', { name: 'Propor direções' }).click();
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await p.getByRole('button', { name: 'Entrega' }).click();
  await p.route('**/api/exportar', (r) => r.fulfill({ status: 500, json: { erro: 'Disco cheio.' } }));
  await p.getByRole('button', { name: 'Baixar site (.zip)' }).click();
  await p.getByText('A exportação falhou.').waitFor();
  await p.context().close();
});

test('foco e retorno: janela, item removido, lixeira; cópia não apaga a outra janela', {
  timeout: 90_000,
}, async () => {
  const { p, erros } = await pagina();
  const ativo = () => p.evaluate(() => document.activeElement?.tagName);
  await p.getByRole('button', { name: 'Novo projeto' }).click();
  await p.getByRole('heading', { name: 'O que este site precisa fazer?' }).waitFor();
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'conteudo', 'foco ao abrir projeto');
  await p.getByLabel('Nome', { exact: true }).fill('Foco');
  await p.getByRole('button', { name: 'Propor direções' }).click();
  const combinar = p.getByRole('button', { name: 'Combinar' });
  await combinar.click();
  await p.getByRole('button', { name: 'Guardar combinação' }).click();
  await p.getByText('Combinação guardada').waitFor();
  assert.ok(await combinar.evaluate((e) => e === document.activeElement), 'foco volta após guardar');
  // Briefing novo avisa que as direções são antigas
  await p.getByRole('button', { name: 'Pedido' }).click();
  await p.getByLabel('Setor').selectOption('saude');
  await p.getByRole('button', { name: 'Ver direções' }).click();
  await p.getByRole('button', { name: 'Atualizar direções' }).click();
  await p.getByText('O pedido mudou desde').waitFor({ state: 'detached' });
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await p.locator('.secao-item summary', { hasText: 'Ofertas' }).click();
  await p
    .getByRole('button', { name: /^Remover item .* de Ofertas/ })
    .last()
    .click();
  await p.waitForTimeout(200);
  assert.notEqual(await ativo(), 'BODY', 'foco após remover item');
  const descer = p.getByRole('button', { name: 'Descer Ofertas' });
  while (await descer.isEnabled()) await descer.click();
  await p.waitForTimeout(200);
  assert.notEqual(await ativo(), 'BODY', 'foco após botão desativado');
  // Editar e desfazer depressa volta a "Salvo"
  await p.getByText('Salvo', { exact: true }).waitFor();
  await p.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await p.getByRole('button', { name: 'Refazer', exact: true }).click();
  await p.getByText('Salvo', { exact: true }).waitFor();
  // Conflito: a cópia não pode desfazer até o projeto original
  const q = await p.context().newPage();
  await q.goto(app.url);
  await q.getByRole('button', { name: /^Foco/ }).click();
  await q.getByRole('button', { name: 'Pedido' }).click();
  const gravou = q.waitForResponse((r) => r.request().method() === 'PUT');
  await q.getByLabel('Contato', { exact: true }).fill('janela B');
  await gravou;
  await p.getByRole('button', { name: 'Pedido' }).click();
  await p.getByLabel('Contato', { exact: true }).fill('janela A');
  await p.getByRole('button', { name: 'Salvar como cópia' }).click();
  await p.getByText('Salvo', { exact: true }).waitFor();
  assert.ok(await p.getByRole('button', { name: 'Desfazer', exact: true }).isDisabled());
  await q.close();
  await p.getByRole('button', { name: 'Tira-linhas, ir para o início' }).click();
  await p.getByRole('button', { name: 'Mover para a lixeira: Foco (cópia)' }).click();
  await p.getByText('foi para a lixeira', { exact: false }).first().waitFor();
  await p.waitForTimeout(300);
  assert.notEqual(await ativo(), 'BODY', 'foco após lixeira');
  await p.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await p.getByRole('button', { name: 'Mover para a lixeira: Foco (cópia)' }).waitFor();
  // Só o conflito provocado aparece no console
  assert.deepEqual(
    erros.filter((e) => !/409/.test(e)),
    [],
  );
  await p.context().close();
});

test('tela baixa e zoom: a barra fixa não cobre o campo em foco', { timeout: 60_000 }, async () => {
  for (const [w, h] of [
    [360, 740],
    [683, 384],
    [320, 256],
  ] as const) {
    const { p } = await pagina();
    await p.setViewportSize({ width: w, height: h });
    await p.getByRole('button', { name: 'Novo projeto' }).click();
    await p.getByLabel('Nome', { exact: true }).focus();
    for (let i = 0; i < 12; i++) {
      const coberto = await p.evaluate(() => {
        const a = document.activeElement as HTMLElement;
        const barra = document.querySelector('.acoes.fixas') as HTMLElement;
        if (barra.contains(a) || a === document.body) return false;
        const x = a.getBoundingClientRect();
        const y = barra.getBoundingClientRect();
        return x.top >= y.top - 2 && x.bottom <= y.bottom + 2 && x.height > 0;
      });
      assert.equal(coberto, false, `${w}x${h}, parada ${i}`);
      await p.keyboard.press('Tab');
    }
    await p.context().close();
  }
});

test('destravar pelo teclado atualiza o nome antigo, avisa e pode ser desfeito', { timeout: 60_000 }, async () => {
  const { p, erros } = await pagina();
  await ateDirecoes(p);
  // Ao trocar de tela, o app leva o foco para o conteúdo logo depois do clique (2 a 6 ms medidos). Uma tecla enviada
  // antes disso cai no conteúdo, não no resumo, e a seção não abre: foi a falha do CI em f61bc22.
  const focoAssentado = () => p.waitForFunction(() => document.activeElement?.id === 'conteudo');
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await p.getByRole('heading', { name: 'Protótipo' }).waitFor();
  await focoAssentado();
  const item = () => p.locator('.secao-item').filter({ has: p.locator('summary strong', { hasText: /^Sobre$/ }) });
  const trava = () => item().getByLabel(/^Travar/);
  // A caixa só existe para o teclado com a seção aberta; se não abriu, a falha diz isso.
  const abertaComCaixa = () => trava().waitFor({ state: 'visible', timeout: 5000 });
  await item().locator('summary').press('Enter');
  await abertaComCaixa();
  await trava().press('Space');
  await p.getByRole('button', { name: 'Pedido' }).click();
  await focoAssentado();
  await p.getByLabel('Nome', { exact: true }).fill('Forno Novo');
  await p.getByRole('button', { name: 'Protótipo' }).click();
  await focoAssentado();
  await item().locator('summary', { hasText: 'texto do pedido antigo' }).press('Enter');
  await abertaComCaixa();
  assert.equal(await item().getByLabel('Título').inputValue(), 'Sobre Padaria Aurora');
  await axe(p, 'seção com texto antigo');
  await trava().press('Space');
  assert.equal(await item().getByLabel('Título').inputValue(), 'Sobre Forno Novo');
  assert.ok(await trava().evaluate((x) => x === document.activeElement), 'o foco fica na caixa');
  await p.getByText('Texto atualizado pelo pedido').waitFor({ state: 'attached' });
  await previa(p).getByRole('heading', { name: 'Sobre Forno Novo' }).first().waitFor();
  await p.getByRole('button', { name: 'Desfazer' }).click();
  assert.equal(await item().getByLabel('Título').inputValue(), 'Sobre Padaria Aurora');
  assert.deepEqual(erros, []);
});

test('nome antigo no texto editado: lista, troca um, troca todos e desfaz', { timeout: 60_000 }, async () => {
  const { p, erros } = await pagina();
  await ateDirecoes(p);
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await p.getByRole('heading', { name: 'Protótipo' }).waitFor();
  const item = () =>
    p.locator('.secao-item').filter({ has: p.locator('summary strong', { hasText: /^Chamada final$/ }) });
  await item().locator('summary').click();
  await item().getByLabel('Texto').fill('Na Padaria Aurora o pão sai às 7h. A PADARIA AURORA fecha às 19h.');
  await p.getByRole('button', { name: 'Pedido' }).click();
  await p.getByLabel('Nome', { exact: true }).fill('Forno Novo');
  await p.getByRole('button', { name: 'Protótipo' }).click();
  const aviso = p.locator('.aviso', { hasText: 'O nome mudou para “Forno Novo”' });
  await aviso.getByText('ainda aparece em 2 lugares').waitFor();
  await axe(p, 'aviso do nome antigo');
  await aviso
    .getByRole('button', { name: /^Trocar em / })
    .nth(1)
    .click();
  await aviso.getByText('ainda aparece em 1 lugar').waitFor();
  assert.equal(
    await item().getByLabel('Texto').inputValue(),
    'Na Padaria Aurora o pão sai às 7h. A Forno Novo fecha às 19h.',
  );
  await aviso.getByRole('button', { name: 'Trocar todos' }).click();
  await aviso.waitFor({ state: 'detached' });
  assert.equal(
    await item().getByLabel('Texto').inputValue(),
    'Na Forno Novo o pão sai às 7h. A Forno Novo fecha às 19h.',
  );
  await previa(p).getByText('Na Forno Novo o pão sai às 7h').first().waitFor();
  await p.getByRole('button', { name: 'Desfazer' }).click();
  await aviso.getByText('ainda aparece em 1 lugar').waitFor();
  assert.deepEqual(erros, []);
});

test('lixeira na tela: lista, restaura idêntico e apaga de vez com confirmação, só pelo teclado', {
  timeout: 60_000,
}, async () => {
  const arq = path.join(tmp, 'dados', 'projetos', 'p-lixeira.json');
  const original = JSON.stringify({ ...novoProjeto('p-lixeira', new Date().toISOString()), nome: 'Projeto Lixo' });
  await mkdir(path.dirname(arq), { recursive: true });
  await writeFile(arq, original);
  const { p, erros } = await pagina();
  // Tempo curto por passo: se algo travar, a falha diz qual passo foi, em vez de estourar os 30 s padrão.
  p.setDefaultTimeout(10_000);
  const tecla = async (nome: string | RegExp, k = 'Enter') => {
    const b = p.getByRole('button', { name: nome });
    await b.focus();
    await b.press(k);
  };
  await tecla('Mover para a lixeira: Projeto Lixo');
  const secao = p.locator('section[aria-labelledby="titulo-lixeira"]');
  const ver = secao.locator('summary');
  const aberta = () =>
    p.waitForFunction(() =>
      document.querySelector('section[aria-labelledby="titulo-lixeira"] details')?.hasAttribute('open'),
    );
  const focoNoTitulo = async (passo: string) => {
    try {
      await p.waitForFunction(() => document.activeElement?.id === 'titulo-lixeira');
    } catch {
      const onde = await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
      assert.fail(`${passo}: o foco ficou em ${onde}`);
    }
  };
  await ver.waitFor();
  await ver.focus();
  await ver.press('Enter');
  await aberta();
  const item = secao.locator('li', { hasText: 'Projeto Lixo' });
  await item.getByText(/^Excluído em \d{2}\/\d{2}\/\d{4}/).waitFor();
  await axe(p, 'lixeira aberta');
  await tecla(/^Restaurar Projeto Lixo/);
  await item.waitFor({ state: 'detached' });
  await p.getByRole('button', { name: 'Mover para a lixeira: Projeto Lixo' }).waitFor();
  assert.equal(await readFile(arq, 'utf8'), original, 'volta idêntico');
  await focoNoTitulo('depois de restaurar');

  await tecla('Mover para a lixeira: Projeto Lixo');
  await ver.waitFor();
  if (!(await secao.locator('details').evaluate((d) => (d as HTMLDetailsElement).open))) {
    await ver.focus();
    await ver.press('Enter');
  }
  await aberta();
  await tecla(/^Apagar de vez Projeto Lixo/);
  const janela = p.getByRole('dialog', { name: 'Apagar “Projeto Lixo” de vez?' });
  await janela.waitFor();
  await axe(p, 'confirmação de apagar');
  await p.keyboard.press('Escape');
  await janela.waitFor({ state: 'detached' });
  await item.waitFor();
  await tecla(/^Apagar de vez Projeto Lixo/);
  const confirmar = janela.getByRole('button', { name: 'Apagar de vez' });
  await confirmar.focus();
  await confirmar.press('Enter');
  await item.waitFor({ state: 'detached' });
  await focoNoTitulo('depois de apagar de vez');
  const restos = await readdir(path.join(tmp, 'dados', 'lixeira'));
  assert.ok(!restos.some((n) => n.startsWith('p-lixeira-')), 'arquivo apagado');
  assert.deepEqual(erros, []);
  await p.context().close();
});

test('imagens próprias: envio, texto alternativo, uso na prévia, ZIP com créditos e recusas', {
  timeout: 90_000,
}, async () => {
  const { p, erros } = await pagina();
  await ateDirecoes(p);
  await p
    .getByRole('button', { name: /^Usar esta: / })
    .first()
    .click();
  await p.getByRole('heading', { name: 'Protótipo' }).waitFor();
  await p.getByRole('button', { name: /^Imagens/ }).click();
  const arquivo = p.locator('.imagens input[type=file]');
  // PNG de 1x1 pixel, válido.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  await arquivo.setInputFiles({ name: 'falso.png', mimeType: 'image/png', buffer: Buffer.from('<html>oi</html>') });
  await p.getByText('A imagem não foi aceita.').waitFor();
  await p.getByText(/não é uma imagem conhecida/).waitFor();
  await arquivo.setInputFiles({
    name: 'perigo.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  });
  await p.getByText(/SVG não é aceito, por segurança/).waitFor();
  await arquivo.setInputFiles({ name: 'forno.png', mimeType: 'image/png', buffer: png });
  const item = p.locator('.imagem-item', { hasText: 'forno.png' });
  await item.waitFor();
  await item.getByText('Sem texto alternativo, a imagem não entra no site.').waitFor();
  await item.getByText('A licença está em branco.', { exact: false }).waitFor();
  // A mesma imagem de novo é recusada, com o nome da que já está no projeto.
  await arquivo.setInputFiles({ name: 'repetida.png', mimeType: 'image/png', buffer: png });
  await p.getByText('Esta imagem já está no projeto (forno.png).').waitFor();
  assert.equal(await p.locator('.imagem-item').count(), 1);
  await axe(p, 'aba de imagens');
  await item.getByLabel('Onde entra').selectOption('oferta-1');
  await item.getByLabel('Texto alternativo (obrigatório)').fill('Forno de lenha aceso');
  await item.getByText('Sem texto alternativo').waitFor({ state: 'detached' });
  await p.getByLabel('Página').selectOption('oferta-1.html');
  const foto1 = previa(p).locator('img[alt="Forno de lenha aceso"]');
  await foto1.waitFor({ state: 'attached' });
  await foto1.evaluate((i) => i.scrollIntoView());
  await previa(p)
    .locator('img[alt="Forno de lenha aceso"]')
    .evaluate((i) => new Promise((ok) => ((i as HTMLImageElement).complete ? ok(0) : i.addEventListener('load', ok))));
  assert.equal(await foto1.evaluate((i) => (i as HTMLImageElement).naturalWidth), 1, 'a imagem carregou na prévia');

  await p.getByRole('button', { name: 'Entrega', exact: true }).click();
  await p.getByText('A imagem “forno.png” está sem licença informada.').waitFor();
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Baixar site (.zip)' }).click(),
  ]);
  const z = unzipSync(new Uint8Array(await readFile((await d.path())!)));
  const nome = Object.keys(z).find((n) => /^imagens\/[a-f0-9]{32}\.png$/.test(n));
  assert.ok(nome, 'imagem no ZIP');
  assert.deepEqual(Buffer.from(z[nome]!), png);
  assert.match(new TextDecoder().decode(z['CREDITOS-IMAGENS.md']), /forno\.png.*NÃO INFORMADA/);
  assert.match(
    new TextDecoder().decode(z['oferta-1.html']),
    /<img src="imagens\/[a-f0-9]{32}\.png" alt="Forno de lenha aceso"/,
  );
  assert.deepEqual(
    erros.filter((e) => !/415/.test(e)),
    [],
  );
  await p.context().close();
});

test('lista do Git: mostra o arquivo mudado depois do git add, sem rodar o git pela tela', {
  timeout: 90_000,
}, async (t) => {
  const site = path.join(tmp, 'site-git');
  await mkdir(site, { recursive: true });
  await writeFile(path.join(site, 'index.html'), '<!doctype html><html lang="pt"><title>Git</title><p>um</p></html>\n');
  await writeFile(
    path.join(site, 'outro.html'),
    '<!doctype html><html lang="pt"><title>Outro</title><p>a</p></html>\n',
  );
  try {
    const git = (...a: string[]) =>
      execFileSync('git', ['-c', 'core.autocrlf=false', ...a], { cwd: site, stdio: 'pipe' });
    git('init', '-q');
    git('add', '.');
  } catch {
    t.skip('git não está disponível para montar o repositório do teste');
    return;
  }
  // Mesmo tamanho, conteúdo diferente: o caso que a versão antiga deixava passar.
  await writeFile(path.join(site, 'index.html'), '<!doctype html><html lang="pt"><title>Git</title><p>do</p></html>\n');
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  await p.getByRole('button', { name: 'Revisar um site existente' }).click();
  await p.getByLabel('Caminho da pasta').fill(site);
  await p.getByRole('button', { name: 'Revisar', exact: true }).click();
  await p.getByRole('heading', { name: 'Resultado', exact: true }).waitFor({ timeout: 60_000 });
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '', null, { timeout: 60_000 });
  const resumo = p.locator('.git-mudados summary');
  assert.equal((await resumo.textContent())?.trim(), 'Arquivos do Git alterados e ainda não adicionados (1)');
  await resumo.focus();
  await resumo.press('Enter');
  assert.deepEqual(await p.locator('.git-mudados li').allTextContents(), ['index.html']);
  await p
    .locator('.git-mudados')
    .getByText(/sem rodar o git/)
    .waitFor();
  await axe(p, 'lista do Git');
  await foto(p, '06c-lista-git');
  assert.deepEqual(
    erros.filter((e) => !/Content Security|404/.test(e)),
    [],
  );
  await p.context().close();
});

test('parar: interrompe de verdade, volta o foco e a revisão antiga não sobrescreve a nova', {
  timeout: 120_000,
}, async () => {
  const lenta = path.join(tmp, 'site-lento');
  const rapida = path.join(tmp, 'site-rapido');
  await mkdir(lenta, { recursive: true });
  await mkdir(rapida, { recursive: true });
  for (let i = 0; i < 8; i++)
    await writeFile(
      path.join(lenta, `antiga-${i}.html`),
      `<!doctype html><html lang="pt"><title>A${i}</title><img src="a${i}.png"></html>`,
    );
  await writeFile(
    path.join(rapida, 'nova.html'),
    '<!doctype html><html lang="pt"><title>Nova</title><img src="n.png"></html>',
  );
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  const andamento = p.locator('.andamento');
  const revisar = p.getByRole('button', { name: 'Revisar', exact: true });
  const anuncio = () => p.locator('#anuncio').textContent();
  await p.getByRole('button', { name: 'Revisar um site existente' }).click();
  const campo = p.getByLabel('Caminho da pasta');

  // 1. Parar durante a medição.
  await campo.fill(lenta);
  await revisar.click();
  await p.waitForFunction(() => /^Medindo/.test(document.querySelector('.andamento')?.textContent ?? ''), null, {
    timeout: 60_000,
  });
  await p.getByRole('button', { name: 'Parar' }).click();
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '');
  await p.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Revisar');
  await p.waitForFunction(() => /Revisão interrompida/.test(document.getElementById('anuncio')?.textContent ?? ''));
  assert.match((await anuncio()) ?? '', /Nada foi alterado/);
  // A medição antiga não continua escondida: o andamento fica vazio.
  await p.waitForTimeout(1500);
  assert.equal(await andamento.textContent(), '');
  assert.equal(await p.getByRole('button', { name: 'Parar' }).count(), 0);

  // 2. Recomeçar com outra pasta: só ela aparece.
  await campo.fill(rapida);
  await revisar.click();
  await p.getByRole('heading', { name: 'Resultado', exact: true }).waitFor({ timeout: 60_000 });
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '', null, { timeout: 60_000 });
  const texto = () => p.locator('main').innerText();
  assert.match(await texto(), /nova\.html/);
  assert.doesNotMatch(await texto(), /antiga-\d\.html/);

  // 3. Revisar de novo e parar: o resultado que está na tela continua sendo o da pasta nova.
  await p.getByRole('button', { name: 'Revisar de novo' }).click();
  await p.getByRole('button', { name: 'Parar' }).click();
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '');
  await p.waitForTimeout(1500);
  assert.doesNotMatch(await texto(), /antiga-\d\.html/);
  await axe(p, 'revisão parada');
  assert.deepEqual(
    erros.filter((e) => !/Content Security|404/.test(e)),
    [],
  );
  await p.context().close();
});

test('imagens sem uso: lista com tamanho, pede confirmação e só então apaga', { timeout: 60_000 }, async () => {
  const pasta = path.join(tmp, 'dados', 'imagens');
  await mkdir(pasta, { recursive: true });
  const velha = path.join(pasta, `${'e'.repeat(32)}.png`);
  await writeFile(velha, Buffer.alloc(300_000));
  const ontem = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  await utimes(velha, ontem, ontem);
  // Um projeto próprio do teste, para não depender dos testes anteriores (o hover abaixo precisa de um).
  await mkdir(path.join(tmp, 'dados', 'projetos'), { recursive: true });
  await writeFile(
    path.join(tmp, 'dados', 'projetos', 'sem-uso-1.json'),
    JSON.stringify({ ...novoProjeto('sem-uso-1', new Date().toISOString()), nome: 'Projeto do teste', revisao: 1 }),
  );
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  const secao = p.locator('section[aria-labelledby="titulo-imagens-sem-uso"]');
  await secao.getByRole('button', { name: 'Procurar imagens sem uso' }).click();
  const resumo = secao.locator('summary');
  assert.equal((await resumo.textContent())?.trim(), '1 imagem(ns) sem uso, 0,3 MB');
  await resumo.click();
  await secao.locator('li', { hasText: `${'e'.repeat(32)}.png` }).waitFor();
  await axe(p, 'imagens sem uso');
  await secao.getByRole('button', { name: 'Apagar imagens sem uso' }).click();
  const janela = p.getByRole('dialog');
  await janela.getByText(/não podem ser recuperados/).waitFor();
  // Cancelar não apaga nada.
  await janela.getByRole('button', { name: 'Cancelar' }).click();
  await janela.waitFor({ state: 'detached' });
  assert.ok((await readdir(pasta)).includes(path.basename(velha)));
  await secao.getByRole('button', { name: 'Apagar imagens sem uso' }).click();
  await janela.getByRole('button', { name: 'Apagar de vez' }).click();
  await secao.getByText('Nenhuma imagem sem uso.').waitFor();
  await p.waitForFunction(() => document.activeElement?.id === 'titulo-imagens-sem-uso');
  assert.ok(!(await readdir(pasta)).includes(path.basename(velha)));
  await axe(p, 'imagens sem uso apagadas');
  // Com o mouse sobre um projeto, o texto cinza do botão continua legível (antes o hover usava transparência).
  await p.locator('.projetos .projeto').first().hover();
  await axe(p, 'projeto com o mouse em cima');
  assert.deepEqual(erros, []);
  await p.context().close();
});

test('abrir arquivo: o projeto importado é gravado e aparece na lista ao voltar', { timeout: 60_000 }, async () => {
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  const projeto = { ...novoProjeto('importado-1', new Date().toISOString()), nome: 'Projeto Importado' };
  const entrada = p.locator('.botao-arquivo input[type=file]');
  await entrada.setInputFiles({
    name: 'projeto.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(projeto)),
  });
  await p.getByRole('heading', { name: 'O que este site precisa fazer?' }).waitFor();
  // Gravado com outro id, sem esperar a pessoa editar.
  const pasta = path.join(tmp, 'dados', 'projetos');
  const gravados = await Promise.all(
    (await readdir(pasta)).filter((n) => n.endsWith('.json')).map((n) => readFile(path.join(pasta, n), 'utf8')),
  );
  assert.ok(
    gravados.some((t) => JSON.parse(t).nome === 'Projeto Importado' && JSON.parse(t).id !== 'importado-1'),
    'o projeto importado está no disco',
  );
  await p.goto(app.url);
  await p.locator('.projetos .projeto', { hasText: 'Projeto Importado' }).waitFor();
  // O mesmo arquivo pode ser escolhido de novo: o campo é limpo depois de cada escolha.
  assert.equal(await entrada.evaluate((i) => (i as HTMLInputElement).value), '');
  assert.deepEqual(erros, []);
  await p.context().close();
});

test('correção: Autorizo só vale para a mudança que está na tela; a revisão anuncia o fim', {
  timeout: 90_000,
}, async () => {
  const site = path.join(tmp, 'site-texto');
  await cp('tests/fixtures/site-com-problemas', site, { recursive: true });
  const original = await readFile(path.join(site, 'index.html'));
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  await p.getByRole('button', { name: 'Revisar um site existente' }).click();
  await p.getByLabel('Caminho da pasta').fill(site);
  await p.getByRole('button', { name: 'Revisar', exact: true }).click();
  await p.waitForFunction(() => /Revisão concluída/.test(document.getElementById('anuncio')?.textContent ?? ''), null, {
    timeout: 60_000,
  });
  assert.equal(await p.locator('.andamento').textContent(), '');
  await p.getByRole('button', { name: /^Ver correção: Página sem título, index\.html/ }).click();
  const janela = p.getByRole('dialog');
  const autorizo = janela.getByRole('button', { name: /^Autorizo/ });
  await janela.locator('.dif').waitFor();
  await janela.getByLabel('Título da página').fill('Oficina Nova');
  // Logo depois de digitar, a mudança antiga some e não pode ser autorizada.
  assert.equal(await janela.locator('.dif').count(), 0);
  assert.ok(await autorizo.isDisabled());
  await janela.locator('.dif .entra', { hasText: 'Oficina Nova' }).waitFor();
  assert.ok(await autorizo.isEnabled());
  await janela.getByRole('button', { name: 'Cancelar' }).click();
  assert.deepEqual(await readFile(path.join(site, 'index.html')), original, 'ver e cancelar não alteram');
  assert.deepEqual(
    erros.filter((e) => !/Content Security|404/.test(e)),
    [],
  );
  await p.context().close();
});

test('muitos achados: 200 por vez, “Mostrar mais” leva o foco ao primeiro novo, filtro volta ao começo', {
  timeout: 120_000,
}, async () => {
  const pasta = path.join(tmp, 'site-muitos');
  await mkdir(pasta, { recursive: true });
  const corpo = [...Array(20)].map((_, i) => `<img src="${i}.png"><a href="#">ver</a>`).join('\n');
  for (let i = 0; i < 8; i++)
    await writeFile(
      path.join(pasta, `p${i}.html`),
      `<!doctype html><html lang="pt"><title>P${i}</title>\n${corpo}</html>`,
    );
  const { p, erros } = await pagina();
  p.setDefaultTimeout(15_000);
  await p.getByRole('button', { name: 'Revisar um site existente' }).click();
  await p.getByLabel('Caminho da pasta').fill(pasta);
  await p.getByRole('button', { name: 'Revisar', exact: true }).click();
  await p.getByRole('heading', { name: 'Resultado', exact: true }).waitFor({ timeout: 60_000 });
  await p.waitForFunction(() => document.querySelector('.andamento')?.textContent === '', null, { timeout: 90_000 });
  const itens = p.locator('.achado');
  assert.equal(await itens.count(), 200);
  const status = p.locator('p[role="status"]', { hasText: 'achados na lista' });
  assert.match((await status.textContent()) ?? '', /^(\d+) de \1 achados na lista\. Mostrando os primeiros 200\.$/);
  const total = Number(/^(\d+)/.exec((await status.textContent()) ?? '')![1]);
  assert.ok(total > 200, `${total} achados`);
  await p.getByRole('button', { name: /^Mostrar mais/ }).click();
  await p.waitForFunction(() => document.activeElement === document.querySelectorAll('.achado h3')[200]);
  assert.equal(await itens.count(), Math.min(400, total));
  await axe(p, 'muitos achados');
  // Trocar o filtro volta ao primeiro bloco; voltar para “Todas” é rápido.
  const area = p.getByLabel('Área');
  await area.selectOption({ index: 1 });
  assert.ok((await itens.count()) <= 200);
  const inicio = Date.now();
  await area.selectOption('');
  await p.waitForFunction(() => document.querySelectorAll('.achado').length === 200);
  assert.ok(Date.now() - inicio < 2000, `“Todas” levou ${Date.now() - inicio} ms`);
  assert.deepEqual(
    erros.filter((e) => !/Content Security|404/.test(e)),
    [],
  );
  await p.context().close();
});
