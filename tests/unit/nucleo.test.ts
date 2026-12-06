import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisarBrief, briefVazio, lerItens, OBJETIVOS } from '../../src/core/brief.ts';
import { contraste, deHex, paraHex } from '../../src/core/cor.ts';
import { ajustar, combinar, distancia, proporDirecoes } from '../../src/core/direcoes.ts';
import { documentoEntrega } from '../../src/core/entrega.ts';
import { acharPar, PARES } from '../../src/core/fontes.ts';
import { gerarArquivos } from '../../src/core/paginas.ts';
import { gerarPaleta, medirPaleta, NOMES_COR } from '../../src/core/paleta.ts';
import {
  conferirProjeto,
  criarVersao,
  escolherDirecao,
  manterMarcaNoTexto,
  mudarBrief,
  nomeAntigoNoTexto,
  novoProjeto,
  restaurarVersao,
  trocarMarcaNoTexto,
} from '../../src/core/projeto.ts';
import { posicoesDoNome } from '../../src/core/marca.ts';
import { SETORES } from '../../src/core/setores.ts';
import { compararVersoes, destravarSecao, montarSite, moverSecao, mudarSecao } from '../../src/core/site.ts';
import { sugerir } from '../../src/core/sugestoes.ts';
import type { Brief, EstrategiaCor, Objetivo, Projeto, Setor } from '../../src/core/tipos.ts';

const brief = (m: Partial<Brief> = {}): Brief => ({ ...briefVazio(), ...m });
const padaria = () =>
  brief({
    nome: 'Padaria Aurora',
    oferta: 'Pão de fermentação natural, todo dia às 7h',
    publico: 'Vizinhos',
    conteudo: 'Pão de casa — 800 g — R$ 18\nFocaccia — alecrim',
    contato: 'Rua das Flores, 10',
  });
const pronto = (b = padaria()): Projeto => {
  const p = { ...novoProjeto('p-teste', 'x'), brief: b, nome: b.nome };
  const d = proporDirecoes(analisarBrief(b).efetivo, 0);
  return escolherDirecao({ ...p, direcoes: d }, d[0]!, 'v1', 'x');
};

test('cor: hex vai e volta sem mudar', () => {
  for (const h of ['#000000', '#ffffff', '#1f6f5c', '#ff0000', '#0012ab']) assert.equal(paraHex(deHex(h)), h);
  assert.equal(Math.round(contraste('#000000', '#ffffff')), 21);
});

test('paleta: todo par passa no contraste em 4.320 combinações', () => {
  for (const e of Object.keys(NOMES_COR) as EstrategiaCor[])
    for (let h = 0; h < 360; h += 4)
      for (const c of [0.2, 0.6, 1, 1.4])
        for (const f of [false, true])
          for (const m of medirPaleta(gerarPaleta(e, h, c, f)))
            assert.ok(m.valor >= m.minimo, `${e} ${h} ${c} ${f} ${m.par} ${m.valor}`);
});

test('paleta: cor de marca difícil também passa', () => {
  for (const e of Object.keys(NOMES_COR) as EstrategiaCor[])
    for (const marca of ['#ffff00', '#000000', '#ffffff', '#ff0000', '#777777', '#00ff00', '#0000ff'])
      for (const f of [false, true])
        for (const m of medirPaleta(gerarPaleta(e, deHex(marca).h, 1, f, marca)))
          assert.ok(m.valor >= m.minimo, `${e} ${marca} ${m.par} ${m.valor}`);
});

test('briefing vago: segue com premissas e no máximo 3 perguntas', () => {
  const a = analisarBrief(brief({ oferta: 'quero um site' }));
  assert.ok(a.premissas.length >= 5);
  assert.ok(a.perguntas.length > 0 && a.perguntas.length <= 3);
  assert.equal(proporDirecoes(a.efetivo, 0).length, 4);
});

test('briefing: preencher o campo remove a premissa', () => {
  assert.ok(analisarBrief(brief()).premissas.some((p) => p.campo === 'publico'));
  assert.ok(!analisarBrief(brief({ publico: 'Idosos' })).premissas.some((p) => p.campo === 'publico'));
});

test('briefing: deduz setor sem confundir palavras', () => {
  const s = (oferta: string) => analisarBrief(brief({ oferta })).efetivo.setor;
  assert.equal(s('Clínica de fisioterapia'), 'saude');
  assert.equal(s('Aulas de violão'), 'educacao');
  assert.equal(s('Reforma de casas'), 'profissional');
  assert.equal(s('xyz'), 'outro');
});

const tipos = (m: Partial<Brief>) => analisarBrief(brief(m)).alertas.map((a) => a.tipo);
test('briefing contraditório é apontado', () => {
  assert.ok(
    tipos({ notasMarca: 'minimalista', tom: { serio_leve: 0, discreto_ousado: 2, classico_atual: 0 } }).includes(
      'contradicao',
    ),
  );
  assert.ok(tipos({ oferta: 'móveis baratos de luxo' }).includes('contradicao'));
  assert.ok(
    tipos({ notasMarca: 'quero parallax', restricoes: { ...briefVazio().restricoes, semMovimento: true } }).includes(
      'contradicao',
    ),
  );
});

test('referência que não pode ser copiada gera alerta, e citar não gera', () => {
  assert.ok(tipos({ referencias: [{ nome: 'Site X', gosto: 'deixar idêntico' }] }).includes('copia'));
  assert.ok(!tipos({ referencias: [{ nome: 'Site X', gosto: 'o ritmo calmo, sem copiar' }] }).includes('copia'));
});

test('afirmação sem base não entra no site', () => {
  const b = brief({ oferta: 'Somos 100x melhor que os outros' });
  assert.ok(tipos(b).includes('afirmacao'));
  const p = pronto(b);
  assert.ok(!gerarArquivos(analisarBrief(b).efetivo, p.escolhida!, p.site!)['index.html']!.includes('100x'));
});

test('dados reais, serviço externo e ativo sem licença geram alerta', () => {
  assert.ok(
    tipos({ restricoes: { ...briefVazio().restricoes, tecnicas: 'ligar ao Supabase com CPF dos clientes' } }).includes(
      'dados',
    ),
  );
  assert.ok(tipos({ notasMarca: 'usar fotos do Pinterest' }).includes('ativo'));
});

test('alertas: briefing comum não recebe alerta falso', () => {
  assert.deepEqual(tipos(padaria()), []);
  assert.deepEqual(tipos({ oferta: 'Consultoria contábil para pequenas empresas' }), []);
});

test('ofertas: lê nome, descrição e preço; palavra com hífen não quebra', () => {
  assert.deepEqual(lerItens('Pão — casca firme — R$ 18'), [{ titulo: 'Pão', texto: 'casca firme', preco: 'R$ 18' }]);
  assert.equal(lerItens('Guarda-chuva')[0]!.titulo, 'Guarda-chuva');
  assert.equal(lerItens('- Item')[0]!.titulo, 'Item');
});

test('direções: distintas em composição, cor e classe de letra, para todo setor e objetivo', () => {
  for (const setor of Object.keys(SETORES) as Setor[])
    for (const objetivo of Object.keys(OBJETIVOS) as Objetivo[])
      for (let s = 0; s < 4; s++) {
        const l = proporDirecoes(analisarBrief(brief({ setor, objetivo })).efetivo, s);
        assert.equal(l.length, 4);
        assert.equal(new Set(l.map((d) => d.partido)).size, 4);
        assert.equal(new Set(l.map((d) => d.paleta.estrategia)).size, 4);
        assert.equal(new Set(l.map((d) => acharPar(d.tipo).classe)).size, 4);
        for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) assert.ok(distancia(l[i]!, l[j]!) >= 0.75);
      }
});

test('direções: mesmo briefing dá o mesmo resultado; outra semente muda', () => {
  const b = analisarBrief(padaria()).efetivo;
  assert.deepEqual(proporDirecoes(b, 0), proporDirecoes(b, 0));
  assert.notDeepEqual(
    proporDirecoes(b, 0).map((d) => d.id),
    proporDirecoes(b, 1).map((d) => d.id),
  );
});

test('direções: o tom muda a recomendação', () => {
  const f = (n: number) =>
    proporDirecoes(
      analisarBrief(brief({ nome: 'A', tom: { serio_leve: n, discreto_ousado: n, classico_atual: n } })).efetivo,
      0,
    )[0]!;
  assert.ok(distancia(f(-2), f(2)) > 0.5);
});

test('sofisticado e acessível: leitura reforçada aumenta letra e contraste', () => {
  const b = padaria();
  b.restricoes.leituraReforcada = true;
  for (const d of proporDirecoes(analisarBrief(b).efetivo, 0)) {
    assert.ok(d.escala >= 1.1);
    assert.ok(!acharPar(d.tipo).caixaAlta);
    assert.ok(contraste(d.paleta.textoSuave, d.paleta.fundo) >= 7);
  }
});

test('combinar usa cada parte da direção pedida; ajustar corrige contraste', () => {
  const b = analisarBrief(padaria()).efetivo;
  const [x, y, z] = proporDirecoes(b, 0);
  const n = combinar({ composicao: x!, cor: y!, letra: z!, forma: y! }, b);
  assert.deepEqual([n.partido, n.paleta, n.tipo, n.forma], [x!.partido, y!.paleta, z!.tipo, y!.forma]);
  const a = ajustar(n, { matiz: 100, croma: 1.4 }, b);
  assert.ok(medirPaleta(a.paleta).every((m) => m.valor >= m.minimo));
  assert.equal(n.paleta.matiz, y!.paleta.matiz);
});

test('seção travada e texto editado sobrevivem à troca de direção', () => {
  let p = pronto();
  p = { ...p, site: mudarSecao(p.site!, 'sobre', { titulo: 'Minha história', exemplo: false }) };
  p = { ...p, site: mudarSecao(p.site!, 'processo', { travada: true, variante: 'trilha' }) };
  for (const d of p.direcoes) {
    const n = escolherDirecao(p, d, 'v2', 'x');
    assert.equal(n.site!.secoes.find((s) => s.id === 'sobre')!.titulo, 'Minha história');
    assert.equal(n.site!.secoes.find((s) => s.id === 'processo')!.variante, 'trilha');
    assert.equal(n.site!.secoes.length, 6);
  }
});

test('refinar uma seção não muda as outras', () => {
  const p = pronto();
  const n = mudarSecao(p.site!, 'sobre', { variante: 'frase' });
  for (const s of p.site!.secoes)
    if (s.id !== 'sobre')
      assert.equal(
        n.secoes.find((x) => x.id === s.id),
        s,
      );
});

test('mover: a abertura fica sempre primeiro', () => {
  const p = pronto();
  assert.equal(moverSecao(p.site!, p.site!.secoes[1]!.id, -1), p.site);
  assert.equal(moverSecao(p.site!, 'hero', 1), p.site);
  assert.equal(moverSecao(p.site!, p.site!.secoes[1]!.id, 1).secoes[2]!.id, p.site!.secoes[1]!.id);
});

test('mudar briefing atualiza texto intacto e preserva o editado', () => {
  let p = pronto();
  p = { ...p, site: mudarSecao(p.site!, 'acao', { titulo: 'Venha' }) };
  p = mudarBrief(p, { ...p.brief, oferta: 'Nova oferta', objetivo: 'agendar' });
  assert.equal(p.site!.secoes.find((s) => s.id === 'hero')!.titulo, 'Nova oferta');
  assert.equal(p.site!.secoes.find((s) => s.id === 'acao')!.titulo, 'Venha');
});

test('versões: restaurar guarda o estado atual', () => {
  let p = criarVersao(pronto(), 'A', 'va', 'x');
  p = { ...p, site: mudarSecao(p.site!, 'hero', { titulo: 'Outro' }) };
  const r = restaurarVersao(p, 'va', 'vb', 'x');
  assert.notEqual(r.site!.secoes[0]!.titulo, 'Outro');
  assert.equal(r.versoes.at(-1)!.site.secoes[0]!.titulo, 'Outro');
  const m = compararVersoes(r.versoes.at(-1)!, { direcao: r.escolhida!, site: r.site! });
  assert.ok(m.some((x) => x.onde.includes('título')));
});

test('páginas: todo link interno existe, para todas as composições', () => {
  for (const unica of [false, true]) {
    const b = padaria();
    b.restricoes.paginaUnica = unica;
    const e = analisarBrief(b).efetivo;
    const partidos = new Set<string>();
    for (let s = 0; s < 40; s++)
      for (const d of proporDirecoes(e, s)) {
        partidos.add(d.partido);
        const arq = gerarArquivos(e, d, montarSite(e, d, null));
        for (const [nome, html] of Object.entries(arq).filter(([n]) => n.endsWith('.html')))
          for (const [, h] of html.matchAll(/href="([^"]+)"/g)) {
            if (h!.startsWith('data:')) continue;
            if (h!.startsWith('#')) assert.ok(html.includes(`id="${h!.slice(1)}"`), `${d.partido} ${nome} ${h}`);
            else assert.ok(arq[h!] !== undefined, `${d.partido} ${nome} ${h}`);
          }
      }
    assert.equal(partidos.size, 7);
  }
});

test('páginas: texto da pessoa é escapado', () => {
  const b = padaria();
  b.nome = '<script>alert(1)</script>"';
  b.conteudo = '<img src=x onerror=1> — "x" — R$ 1';
  const p = pronto(b);
  for (const h of Object.values(gerarArquivos(analisarBrief(b).efetivo, p.escolhida!, p.site!))) {
    assert.ok(!h.includes('<script>alert'));
    assert.ok(!h.includes('<img src=x'));
  }
});

test('páginas: estados existem e exemplos são marcados', () => {
  const b = brief({ oferta: 'Padaria' });
  const p = pronto(b);
  const a = gerarArquivos(analisarBrief(b).efetivo, p.escolhida!, p.site!);
  for (const s of ['carregando', 'vazio', 'erro']) assert.ok(a['ofertas.html']!.includes(`value="${s}"`));
  assert.ok(a['contato.html']!.includes('value="erro"'));
  assert.ok(a['index.html']!.includes('Texto de exemplo'));
});

test('sugestões: prioridades em ordem; aplicar resolve', () => {
  const p = pronto();
  const e = analisarBrief(p.brief).efetivo;
  const site = mudarSecao(p.site!, 'acao', { oculta: true });
  const s = sugerir(e, p.escolhida!, site);
  const x = s.find((i) => i.id === 'acao-oculta')!;
  assert.equal(s[0]!.prioridade, 'imprescindivel');
  const n = x.aplicar!();
  assert.ok(!sugerir(e, n.direcao, n.site).some((i) => i.id === 'acao-oculta'));
});

test('projeto: vai e volta por JSON; arquivo ruim é recusado com mensagem', () => {
  const p = criarVersao(pronto(), 'A', 'va', 'x');
  const r = conferirProjeto(JSON.parse(JSON.stringify(p)));
  assert.ok(r.ok && JSON.stringify(r.projeto) === JSON.stringify(p));
  const ruins: unknown[] = [null, [], {}, { ...p, esquema: 2 }, { ...p, id: '../x' }, { ...p, versoes: [{}] }];
  ruins.push({ ...p, escolhida: { ...p.escolhida, partido: 'zzz' } });
  ruins.push({ ...p, escolhida: { ...p.escolhida, paleta: { ...p.escolhida!.paleta, acao: 'red;}body{' } } });
  ruins.push({ ...p, site: { secoes: [{ ...p.site!.secoes[0], variante: 'x"><script>' }] } });
  ruins.push({ ...p, brief: { ...p.brief, tom: {} } }, { ...p, brief: { ...p.brief, setor: 'x' } });
  for (const x of ruins) {
    const c = conferirProjeto(x);
    assert.ok(!c.ok && c.erro.length > 5);
  }
});

test('entrega: documento cita limites, premissas e exemplos', () => {
  const p = pronto(brief({ oferta: 'Padaria' }));
  const t = documentoEntrega(p.brief, p.escolhida!, p.site!);
  for (const x of ['## Limites', '## Premissas', 'não prova acessibilidade', 'texto de exemplo', 'OFL'])
    assert.ok(t.includes(x), x);
});

test('fontes: todo par tem identificador único', () => {
  assert.equal(new Set(PARES.map((p) => p.id)).size, PARES.length);
});

/* Casos achados pela revisão adversarial */
test('versões: no limite saem só as automáticas, e a guardada pela pessoa fica', () => {
  let p = criarVersao(pronto(), 'Aprovada', 'ap', 'x');
  for (let i = 0; i < 40; i++) p = criarVersao(p, `auto ${i}`, `a${i}`, 'x', true);
  assert.equal(p.versoes.length, 30);
  assert.ok(p.versoes.some((v) => v.nome === 'Aprovada'));
});

test('reescolher a direção em uso não desfaz ajustes', () => {
  const p = pronto();
  const q = { ...p, site: moverSecao(p.site!, p.site!.secoes[1]!.id, 1) };
  assert.equal(escolherDirecao(q, q.escolhida!, 'v', 'x'), q);
});

test('importar: recusa paleta incompleta e tipos errados', () => {
  const ruim = (f: (p: any) => void) => {
    const p = structuredClone(pronto());
    f(p);
    return conferirProjeto(p).ok;
  };
  assert.equal(
    ruim(() => undefined),
    true,
  );
  assert.equal(
    ruim((p) => {
      p.escolhida.paleta = { estrategia: 'papel', esquema: 'light' };
    }),
    false,
  );
  assert.equal(
    ruim((p) => {
      p.site.secoes[1].itens = [{ titulo: 'a', texto: '', preco: 12 }];
    }),
    false,
  );
  assert.equal(
    ruim((p) => {
      p.escolhida.justificativa = [1];
    }),
    false,
  );
  assert.equal(
    ruim((p) => {
      p.escolhida.paleta.fundo = ['#ffffff'];
    }),
    false,
  );
});

test('oferta trocada por conter afirmação sem base sai marcada como exemplo', () => {
  const p = pronto({ ...padaria(), oferta: 'O melhor pão do Brasil' });
  assert.equal(p.site!.secoes.find((s) => s.tipo === 'hero')!.exemplo, true);
});

test('página única: nenhum link aponta para seção oculta', () => {
  const b = padaria();
  b.restricoes.paginaUnica = true;
  const p = pronto(b);
  for (const tipo of ['acao', 'ofertas'] as const)
    for (const hero of ['vitrine', 'indice', 'mapa', 'coluna']) {
      let s = mudarSecao(p.site!, tipo, { oculta: true });
      s = mudarSecao(s, 'hero', { variante: hero });
      const h = gerarArquivos(analisarBrief(b).efetivo, p.escolhida!, s)['index.html']!;
      for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${id}"`), `${tipo} ${hero} ${id}`);
    }
});

const travado = () => {
  let p = mudarBrief(novoProjeto('abcd', 'x'), padaria());
  p = escolherDirecao(p, proporDirecoes(analisarBrief(p.brief).efetivo, 0)[0]!, 'v', 'x');
  return { ...p, site: mudarSecao(p.site!, 'sobre', { travada: true }) } as Projeto;
};
const sobreDe = (p: Projeto) => p.site!.secoes.find((x) => x.tipo === 'sobre')!;
const digitar = (p: Projeto, nome: string) =>
  [...nome].reduce((x, _, i) => mudarBrief(x, { ...x.brief, nome: nome.slice(0, i + 1) }), p);
const destravar = (p: Projeto) =>
  ({ ...p, site: destravarSecao(p.site!, 'sobre', analisarBrief(p.brief).efetivo, true) }) as Projeto;

test('destravar: texto automático passa a usar o nome novo da marca', () => {
  let p = digitar(travado(), 'Forno Novo');
  assert.equal(sobreDe(p).titulo, 'Sobre Padaria Aurora', 'travada não muda');
  assert.equal(sobreDe(p).desatualizada, true);
  const volta = conferirProjeto(JSON.parse(JSON.stringify(p)));
  assert.ok(volta.ok);
  p = destravar(volta.projeto);
  assert.equal(sobreDe(p).titulo, 'Sobre Forno Novo');
  assert.equal(sobreDe(p).desatualizada, undefined);
  assert.equal(sobreDe(digitar(p, 'Terceiro')).titulo, 'Sobre Terceiro', 'volta a acompanhar o briefing');
  assert.ok(!JSON.stringify(p.site).includes('Aurora'));
});

test('destravar: texto escrito pela pessoa nunca é trocado', () => {
  let p = travado();
  p = digitar({ ...p, site: mudarSecao(p.site!, 'sobre', { titulo: 'Nossa história' }) }, 'Forno Novo');
  assert.equal(sobreDe(destravar(p)).titulo, 'Nossa história');
  // Editado depois da mudança do briefing: também é da pessoa.
  p = digitar(travado(), 'Forno Novo');
  p = { ...p, site: mudarSecao(p.site!, 'sobre', { texto: 'Desde a nossa avó.' }) };
  assert.equal(sobreDe(destravar(p)).texto, 'Desde a nossa avó.');
  // Mudar só o formato não conta como editar.
  p = digitar(travado(), 'Forno Novo');
  p = { ...p, site: mudarSecao(p.site!, 'sobre', { variante: 'frase' }) };
  assert.equal(sobreDe(destravar(p)).titulo, 'Sobre Forno Novo');
  assert.equal(sobreDe(destravar(p)).variante, 'frase');
});

test('destravar: briefing que não afeta a seção não marca nada; arquivo ruim é recusado', () => {
  const p = travado();
  assert.equal(sobreDe(mudarBrief(p, { ...p.brief, publico: 'Outros' })).desatualizada, undefined);
  const ruim = JSON.parse(JSON.stringify(p));
  ruim.site.secoes[0].desatualizada = 'sim';
  assert.equal(conferirProjeto(ruim).ok, false);
});

test('nome antigo: acha com maiúscula, acento e no meio da frase, só em palavra inteira', () => {
  const t = 'Na PADARIA AURORÁ, o pão sai cedo. Padaria Auroras não conta. Visite a padaria aurora.';
  assert.deepEqual(
    posicoesDoNome(t, 'Padaria Aurora').map(([a, b]) => t.slice(a, b)),
    ['PADARIA AURORÁ', 'padaria aurora'],
  );
  // Acento decomposto (NFD) também é achado e trocado inteiro.
  const nfd = 'Café Lúa abre cedo.'.normalize('NFD');
  assert.equal(posicoesDoNome(nfd, 'café lua').length, 1);
});

test('nome antigo: lista texto editado, troca um por um ou todos, e o automático segue atualizando', () => {
  let p = pronto();
  p = { ...p, site: mudarSecao(p.site!, 'acao', { texto: 'Peça na Padaria Aurora. A padaria aurora entrega.' }) };
  const ofertas = p.site!.secoes.find((s) => s.tipo === 'ofertas')!;
  p = {
    ...p,
    site: mudarSecao(p.site!, ofertas.id, {
      itens: ofertas.itens.map((x, k) => (k === 0 ? { ...x, texto: 'Receita da Padaria Aurora' } : x)),
    }),
  };
  assert.deepEqual(nomeAntigoNoTexto(p), []);
  p = mudarBrief(p, { ...p.brief, nome: 'Forno Novo' });
  // Texto automático (Sobre) já usa o nome novo.
  assert.equal(p.site!.secoes.find((s) => s.tipo === 'sobre')!.titulo, 'Sobre Forno Novo');
  const lista = nomeAntigoNoTexto(p);
  assert.equal(lista.length, 3);
  assert.match(lista[0]!.onde, /item 1, descrição/);
  assert.equal(lista[0]!.pagina, 'Ofertas e página da oferta 1');
  assert.match(lista[1]!.onde, /texto$/);
  p = trocarMarcaNoTexto(p, lista[2]!.chave);
  assert.equal(p.site!.secoes.find((s) => s.id === 'acao')!.texto, 'Peça na Padaria Aurora. A Forno Novo entrega.');
  assert.equal(nomeAntigoNoTexto(p).length, 2);
  // Projeto salvo e aberto de novo continua sabendo o nome antigo.
  const volta = conferirProjeto(JSON.parse(JSON.stringify(p)));
  assert.ok(volta.ok);
  assert.equal(nomeAntigoNoTexto(volta.projeto).length, 2);
  p = trocarMarcaNoTexto(p);
  assert.deepEqual(nomeAntigoNoTexto(p), []);
  assert.equal(p.marcaNoTexto, 'Forno Novo');
  assert.equal(p.site!.secoes.find((s) => s.tipo === 'ofertas')!.itens[0]!.texto, 'Receita da Forno Novo');
});

test('nome antigo: manter o texto encerra o aviso; projeto antigo sem o campo também avisa', () => {
  let p = pronto();
  p = { ...p, site: mudarSecao(p.site!, 'acao', { texto: 'Padaria Aurora desde 1990' }) };
  const { marcaNoTexto: _, ...antigo } = p;
  let q = mudarBrief(antigo as Projeto, { ...p.brief, nome: 'Forno Novo' });
  assert.equal(nomeAntigoNoTexto(q).length, 1);
  q = manterMarcaNoTexto(q);
  assert.deepEqual(nomeAntigoNoTexto(q), []);
  assert.equal(q.site!.secoes.find((s) => s.id === 'acao')!.texto, 'Padaria Aurora desde 1990');
});
