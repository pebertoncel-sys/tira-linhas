import { arte } from './arte.ts';
import { ESTILOS, SCRIPT } from './estilos.ts';
import { imagemPronta, imagemSegura } from './imagens.ts';
import { ACAO } from './setores.ts';
import type { Arquivos, BriefEfetivo, Direcao, Imagem, ItemSecao, Secao, Site } from './tipos.ts';
import { tokensCss, tokensJson } from './tokens.ts';

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

interface Ctx {
  b: BriefEfetivo;
  d: Direcao;
  site: Site;
  itens: ItemSecao[];
  unica: boolean;
  imagens: Imagem[];
}

const desenho = (c: Ctx, k: number) => arte(c.d.motivo, c.d.paleta, c.d.semente + k * 101);
/** A imagem da pessoa, se houver uma pronta para o lugar; senão, o desenho gerado. */
function img(c: Ctx, k: number, classe = 'img', lugar = ''): string {
  const i = lugar ? c.imagens.find((x) => x.lugar === lugar && imagemPronta(x) && imagemSegura(x)) : undefined;
  if (!i) return `<div class="${classe}">${desenho(c, k)}</div>`;
  const alt = i.decorativa ? '' : esc(i.alt.trim());
  return `<div class="${classe} propria"><img src="imagens/${esc(i.arquivo)}" alt="${alt}" loading="lazy" decoding="async"></div>`;
}
/** Na página única, só há destino se a seção estiver visível. */
const visivel = (c: Ctx, tipo: Secao['tipo']) => c.site.secoes.some((s) => s.tipo === tipo && !s.oculta);
const semOfertas = (c: Ctx) =>
  c.unica && !visivel(c, 'ofertas') && !c.site.secoes.some((s) => s.variante === 'indice' && !s.oculta);
const linkOferta = (c: Ctx, i: number) =>
  c.unica ? (semOfertas(c) ? '#conteudo' : '#ofertas') : `oferta-${i + 1}.html`;
const linkAcao = (c: Ctx) => (c.unica ? '#contato' : 'contato.html');
const botao = (c: Ctx) =>
  c.unica && !visivel(c, 'acao') ? '' : `<a class="botao" href="${linkAcao(c)}">${esc(ACAO[c.b.objetivo].botao)}</a>`;
const segundo = (c: Ctx) =>
  semOfertas(c) ? '' : `<a class="botao leve" href="${c.unica ? '#ofertas' : 'ofertas.html'}">Ver tudo</a>`;
const preco = (i: ItemSecao) => (i.preco ? `<span class="preco">${esc(i.preco)}</span>` : '');
const etiqueta = (s: Secao) => (s.exemplo ? '<span class="exemplo">Texto de exemplo</span>' : '');

function linhaItem(c: Ctx, i: ItemSecao, k: number): string {
  return `<li><a class="linha-item" href="${linkOferta(c, k)}"><span class="nome">${esc(i.titulo)}</span>${preco(i)}${i.texto ? `<span class="det">${esc(i.texto)}</span>` : ''}</a></li>`;
}

function formulario(c: Ctx, id: string, curto: boolean): string {
  const a = ACAO[c.b.objetivo];
  const campo = (nome: string, rotulo: string, corpo: string) =>
    `<div class="campo"><label for="${id}-${nome}">${rotulo}</label>${corpo}<span class="erro" id="${id}-${nome}-erro"></span></div>`;
  const attrs = (nome: string) => `id="${id}-${nome}" name="${nome}" required aria-describedby="${id}-${nome}-erro"`;
  return `<form data-prototipo action="#" method="post">
${campo('nome', 'Seu nome', `<input ${attrs('nome')} autocomplete="name">`)}
${campo('contato', 'Telefone ou e-mail', `<input ${attrs('contato')}>`)}
${curto ? '' : campo('mensagem', 'O que você precisa', `<textarea ${attrs('mensagem')}></textarea>`)}
<button class="botao" type="submit">${esc(a.envio)}</button>
<p class="aviso" role="status"></p>
</form>`;
}

const simulador = (opcoes: [string, string][], id: string) =>
  `<div class="ferramentas"><label for="${id}">Estado do protótipo</label><select id="${id}" data-simular>${opcoes
    .map(([v, t]) => `<option value="${v}">${t}</option>`)
    .join('')}</select></div>`;

/** Atalhos para as seções que existem na página. Sem nenhuma, usa as ofertas. */
function atalhos(c: Ctx): string {
  const detalhe = (s: Secao) => {
    if (s.tipo === 'ofertas') return s.itens.map((i) => i.titulo).join(', ');
    if (s.tipo === 'processo') return `Em ${s.itens.length} ${s.itens.length === 1 ? 'passo' : 'passos'}`;
    if (s.tipo === 'sobre') return 'Quem faz e por quê';
    if (s.tipo === 'perguntas') return s.itens[0]?.titulo ?? '';
    return '';
  };
  const visiveis = c.site.secoes.filter((s) => !s.oculta && s.tipo !== 'hero' && s.tipo !== 'acao');
  const lista = visiveis.length
    ? visiveis.map((s) => [`#${ANCORAS[s.tipo]}`, s.titulo, detalhe(s)])
    : c.itens.slice(0, 4).map((i, k) => [linkOferta(c, k), i.titulo, i.texto]);
  return lista
    .map(
      ([h, t, d]) =>
        `<a class="atalho" href="${h}"><strong>${esc(t!)}</strong>${d ? `<span class="suave">${esc(d)}</span>` : ''}</a>`,
    )
    .join('');
}

function hero(s: Secao, c: Ctx): string {
  const apoio = s.texto ? `<p class="apoio">${esc(s.texto)}</p>` : '';
  const h1 = `${etiqueta(s)}<h1>${esc(s.titulo)}</h1>`;
  const chamada = `<div class="chamada">${botao(c)}${segundo(c)}</div>`;
  const miolo = (x: string) => `<div class="miolo">${x}</div>`;
  switch (s.variante) {
    case 'cartaz':
      return `${miolo(`${h1}${apoio}${chamada}`)}${img(c, 1, 'quadro', 'abertura')}`;
    case 'indice':
      return miolo(
        `${h1}${apoio}<ul class="lista"${c.unica ? ' id="ofertas"' : ''}>${c.itens.map((i, k) => linhaItem(c, i, k)).join('')}</ul><div class="chamada">${botao(c)}</div>`,
      );
    case 'vitrine': {
      const [a, b, d] = c.itens;
      const bloco = (i: ItemSecao | undefined, k: number) =>
        i
          ? `<a class="azulejo" href="${linkOferta(c, k)}">${img(c, k + 1, 'img', `oferta-${k + 1}`)}<span class="leg">${esc(i.titulo)}</span></a>`
          : `<div class="azulejo">${img(c, k + 1, 'img', 'abertura')}</div>`;
      return miolo(
        `<div class="grade"><div class="azulejo texto">${h1}${apoio}<div class="chamada">${botao(c)}</div></div>${bloco(a, 0)}${bloco(b, 1)}${bloco(d, 2)}</div>`,
      );
    }
    case 'balcao':
      return miolo(
        `<div>${h1}${apoio}</div><div class="painel"><h2>${esc(ACAO[c.b.objetivo].titulo)}</h2><p class="suave">${esc(ACAO[c.b.objetivo].texto)}</p>${formulario(c, 'topo', true)}</div>`,
      );
    case 'faixa':
      return `<div class="par"><div class="lado">${h1}${apoio}${chamada}</div>${img(c, 1, 'img', 'abertura')}</div>`;
    case 'mapa':
      return miolo(`${h1}${apoio}<div class="guia">${atalhos(c)}</div><div class="chamada">${botao(c)}</div>`);
    default:
      return miolo(
        `<div>${h1}${apoio}${chamada}</div><div class="nota"><p>${c.b.contato ? esc(c.b.contato) : 'Endereço e horário entram aqui.'}</p></div>${img(c, 1, 'tira', 'abertura')}`,
      );
  }
}

/** Lista de ofertas no formato da seção. Na página própria, os nomes são nível 2. */
function listaOfertas(s: Secao, c: Ctx, nivel: 2 | 3, atributo = ''): string {
  const titulo = (i: ItemSecao, k: number) =>
    `<h${nivel}><a href="${linkOferta(c, k)}">${esc(i.titulo)}</a></h${nivel}>`;
  const lista = (classe: string, f: (i: ItemSecao, k: number) => string) =>
    `<ul class="${classe}"${atributo}>${s.itens.map(f).join('')}</ul>`;
  let corpo: string;
  switch (s.variante) {
    case 'tabela':
      corpo = lista('', (i, k) => linhaItem(c, i, k));
      break;
    case 'mosaico':
      corpo = lista(
        'mosaico',
        (i, k) =>
          `<li><div class="azulejo">${img(c, k + 5, 'img', `oferta-${k + 1}`)}<div class="leg">${titulo(i, k)}<p class="suave">${esc(i.texto)}</p>${preco(i)}</div></div></li>`,
      );
      break;
    case 'ziguezague':
      corpo = lista(
        'zig',
        (i, k) =>
          `<li>${img(c, k + 5, 'img', `oferta-${k + 1}`)}<div>${titulo(i, k)}<p>${esc(i.texto)}</p>${preco(i)}</div></li>`,
      );
      break;
    case 'colunas':
      corpo = lista('colunas', (i, k) => `<li>${titulo(i, k)}<p>${esc(i.texto)}</p>${preco(i)}</li>`);
      break;
    default:
      corpo = lista('cartoes', (i, k) => `<li class="cartao">${titulo(i, k)}<p>${esc(i.texto)}</p>${preco(i)}</li>`);
  }
  return corpo;
}

function ofertas(s: Secao, c: Ctx): string {
  const cab = `<div class="cab">${etiqueta(s)}<h2 id="t-${s.id}">${esc(s.titulo)}</h2>${s.texto ? `<p>${esc(s.texto)}</p>` : ''}</div>`;
  return `<div class="miolo">${cab}${listaOfertas(s, c, 3)}</div>`;
}

function processo(s: Secao): string {
  const classe = s.variante === 'trilha' ? 'trilha larga' : s.variante;
  return `<div class="miolo"><div class="cab">${etiqueta(s)}<h2 id="t-${s.id}">${esc(s.titulo)}</h2>${s.texto ? `<p>${esc(s.texto)}</p>` : ''}</div><ol class="${classe}">${s.itens
    .map((i) => `<li><div><h3>${esc(i.titulo)}</h3><p>${esc(i.texto)}</p></div></li>`)
    .join('')}</ol></div>`;
}

function sobre(s: Secao, c: Ctx): string {
  const h = `${etiqueta(s)}<h2 id="t-${s.id}">${esc(s.titulo)}</h2>`;
  if (s.variante === 'dividido')
    return `<div class="miolo">${img(c, 11, 'img', 'sobre')}<div>${h}<p>${esc(s.texto)}</p></div></div>`;
  return `<div class="miolo"><div>${h}</div><p>${esc(s.texto)}</p></div>`;
}

function perguntas(s: Secao): string {
  const cab = `<div class="cab">${etiqueta(s)}<h2 id="t-${s.id}">${esc(s.titulo)}</h2></div>`;
  const corpo =
    s.variante === 'duas'
      ? `<dl class="duas">${s.itens.map((i) => `<div><dt>${esc(i.titulo)}</dt><dd>${esc(i.texto)}</dd></div>`).join('')}</dl>`
      : `<div>${s.itens.map((i) => `<details><summary>${esc(i.titulo)}</summary><p>${esc(i.texto)}</p></details>`).join('')}</div>`;
  return `<div class="miolo">${cab}${corpo}</div>`;
}

function acao(s: Secao, c: Ctx): string {
  const corpo = c.unica
    ? `${formulario(c, 'fim', false)}${simulador(
        [
          ['sucesso', 'Envio com sucesso'],
          ['erro', 'Envio com erro'],
        ],
        'simular',
      )}`
    : botao(c);
  return `<div class="miolo"><div><h2 id="t-${s.id}">${esc(s.titulo)}</h2><p>${esc(s.texto)}</p>${corpo}</div></div>`;
}

const ANCORAS: Partial<Record<Secao['tipo'], string>> = {
  ofertas: 'ofertas',
  processo: 'como',
  sobre: 'sobre',
  perguntas: 'perguntas',
  acao: 'contato',
};

function secao(s: Secao, c: Ctx): string {
  const corpo = {
    hero: () => hero(s, c),
    ofertas: () => ofertas(s, c),
    processo: () => processo(s),
    sobre: () => sobre(s, c),
    perguntas: () => perguntas(s),
    acao: () => acao(s, c),
  }[s.tipo]();
  const ancora = ANCORAS[s.tipo];
  const rotulo = s.tipo === 'hero' ? '' : ` aria-labelledby="t-${s.id}"`;
  return `<section class="secao ${s.tipo} ${s.tipo}--${s.variante}" data-secao="${s.id}"${ancora ? ` id="${ancora}"` : ''}${rotulo}>${corpo}</section>`;
}

function casca(c: Ctx, pagina: string, titulo: string, corpo: string): string {
  const links: [string, string][] = c.unica
    ? [
        ['#ofertas', 'Ofertas'],
        ['#sobre', 'Sobre'],
        ['#contato', 'Contato'],
      ]
    : [
        ['index.html', 'Início'],
        ['ofertas.html', 'Ofertas'],
        ['sobre.html', 'Sobre'],
        ['contato.html', 'Contato'],
      ];
  const usados = c.unica
    ? links.filter(([h]) => c.site.secoes.some((s) => !s.oculta && `#${ANCORAS[s.tipo]}` === h))
    : links;
  const atual = pagina.startsWith('oferta-') ? 'ofertas.html' : pagina;
  const nav = usados
    .map(([h, t]) => `<li><a href="${h}"${h === atual ? ' aria-current="page"' : ''}>${t}</a></li>`)
    .join('');
  const temExemplo = c.site.secoes.some((s) => s.exemplo && !s.oculta);
  const nome = esc(c.b.nome);
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(c.b.oferta)}">
<title>${esc(titulo)}</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="estilos.css">
</head>
<body class="p-${c.d.partido} f-${c.d.forma}${c.b.restricoes.semMovimento ? ' sem-movimento' : ''}">
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo"><div class="miolo"><a class="marca" href="index.html">${nome}</a><nav aria-label="Principal"><ul>${nav}</ul></nav></div></header>
<main id="conteudo" tabindex="-1">
${corpo}
</main>
<footer class="rodape"><div class="miolo"><p><strong>${nome}</strong>${c.b.contato ? `<br>${esc(c.b.contato)}` : ''}</p><p class="suave">Protótipo. ${temExemplo ? 'Os textos marcados são exemplos e precisam ser trocados.' : 'Nenhum dado é enviado.'}</p></div></footer>
<script src="script.js"></script>
</body>
</html>
`;
}

/** Gera todos os arquivos do site. É a mesma saída usada na prévia e na exportação. */
export function gerarArquivos(b: BriefEfetivo, d: Direcao, site: Site, imagens: Imagem[] = []): Arquivos {
  const sOfertas = site.secoes.find((s) => s.tipo === 'ofertas');
  const sSobre = site.secoes.find((s) => s.tipo === 'sobre');
  const sProc = site.secoes.find((s) => s.tipo === 'processo');
  const itens = sOfertas?.itens.length ? sOfertas.itens : [{ titulo: b.oferta, texto: '' }];
  const c: Ctx = { b, d, site, itens, unica: b.restricoes.paginaUnica, imagens };
  // A abertura em lista já mostra as ofertas; repetir a seção seria redundante.
  const heroLista = site.secoes.some((s) => s.tipo === 'hero' && s.variante === 'indice' && !s.oculta);
  const visiveis = site.secoes.filter((s) => !s.oculta && !(heroLista && s.tipo === 'ofertas'));
  const arquivos: Arquivos = {
    'index.html': casca(c, 'index.html', `${b.nome}: ${b.oferta}`, visiveis.map((s) => secao(s, c)).join('\n')),
    'estilos.css': ESTILOS,
    'tokens.css': tokensCss(d),
    'tokens.json': tokensJson(d),
    'script.js': SCRIPT,
  };
  if (c.unica) return arquivos;

  const etiq = sOfertas ? etiqueta(sOfertas) : '';
  arquivos['ofertas.html'] = casca(
    c,
    'ofertas.html',
    `Ofertas | ${b.nome}`,
    `<section class="secao interna i-lista"><div class="miolo"><div class="cab">${etiq}<h1>${esc(sOfertas?.titulo || 'Ofertas')}</h1></div>
<div><div class="campo"><label for="busca">Buscar nas ofertas</label><input id="busca" type="search"></div>
<p id="estado-lista" role="status"></p>
<div class="esqueleto" hidden><span></span><span></span><span></span></div>
${sOfertas?.itens.length ? listaOfertas(sOfertas, c, 2, ' data-lista') : `<ul data-lista>${itens.map((i, k) => linhaItem(c, i, k)).join('')}</ul>`}
${simulador(
  [
    ['normal', 'Com ofertas'],
    ['carregando', 'Carregando'],
    ['vazio', 'Vazio'],
    ['erro', 'Erro'],
  ],
  'simular',
)}</div></div></section>`,
  );
  // No balcão o pedido fica sempre ao lado do assunto, como na abertura.
  const pedido =
    d.partido === 'balcao'
      ? `<div class="painel"><h2>${esc(ACAO[b.objetivo].titulo)}</h2>${formulario(c, 'pedido', true)}</div>`
      : '';
  itens.forEach((i, k) => {
    const prox = itens[(k + 1) % itens.length];
    arquivos[`oferta-${k + 1}.html`] = casca(
      c,
      `oferta-${k + 1}.html`,
      `${i.titulo} | ${b.nome}`,
      `<section class="secao interna i-oferta"><div class="miolo"><div class="detalhe"><div><nav class="migalha" aria-label="Caminho"><a href="ofertas.html">Ofertas</a></nav>${etiq}<h1>${esc(i.titulo)}</h1><p class="apoio">${esc(i.texto)}</p><p>${preco(i)}</p>${pedido ? '' : `<div class="chamada">${botao(c)}</div>`}</div>${pedido}${img(c, k + 5, 'img', `oferta-${k + 1}`)}</div>
${prox && itens.length > 1 ? `<p class="migalha"><a href="oferta-${((k + 1) % itens.length) + 1}.html">Próxima: ${esc(prox.titulo)}</a></p>` : ''}</div></section>`,
    );
  });
  arquivos['sobre.html'] = casca(
    c,
    'sobre.html',
    `Sobre | ${b.nome}`,
    `<section class="secao interna i-sobre"><div class="miolo"><div class="detalhe"><div>${sSobre ? etiqueta(sSobre) : ''}<h1>${esc(sSobre?.titulo ?? `Sobre ${b.nome}`)}</h1><p class="apoio">${esc(sSobre?.texto ?? '')}</p></div>${img(c, 11, 'img', 'sobre')}</div></div></section>${sProc ? secao(sProc, c) : ''}`,
  );
  arquivos['contato.html'] = casca(
    c,
    'contato.html',
    `Contato | ${b.nome}`,
    `<section class="secao interna i-contato"><div class="miolo"><div class="contato"><div><h1>${esc(ACAO[b.objetivo].titulo)}</h1><p class="apoio">${esc(ACAO[b.objetivo].texto)}</p><p class="suave">${b.contato ? esc(b.contato) : 'Contato verdadeiro entra aqui.'}</p></div><div>${formulario(c, 'contato', false)}${simulador(
      [
        ['sucesso', 'Envio com sucesso'],
        ['erro', 'Envio com erro'],
      ],
      'simular',
    )}</div></div></div></section>`,
  );
  return arquivos;
}
