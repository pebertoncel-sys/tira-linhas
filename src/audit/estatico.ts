import * as csstree from 'css-tree';
import { defaultTreeAdapter as ad, parse, parseFragment, type DefaultTreeAdapterTypes as T } from 'parse5';
import { hashTexto } from '../core/direcoes.ts';
import type { Achado, Area, Correcao, Prioridade, Troca } from '../core/tipos.ts';
import { FONTE, revisarFonte } from './fontes.ts';

export interface ArquivoLido {
  caminho: string;
  texto: string;
  hash: string;
}

const PAUSA = '{{texto}}';
const INTERATIVOS = new Set(['a', 'button', 'input', 'select', 'textarea', 'summary', 'label', 'option', 'area']);

interface Novo {
  regra: string;
  titulo: string;
  area: Area;
  prioridade: Prioridade;
  situacao?: Achado['situacao'];
  confianca?: Achado['confianca'];
  inicio?: number;
  evidencia: string;
  impacto: string;
  recomendacao: string;
  correcao?: Omit<Correcao, 'id' | 'arquivo' | 'hash'>;
}

const curto = (s: string, n = 140) => {
  const x = s.replace(/\s+/g, ' ').trim();
  return x.length > n ? `${x.slice(0, n)}…` : x;
};

/** Em outro conjunto de letras, acentos gravados como UTF-8 sairiam errados. */
const outroCharset = (s: string) => {
  const m = /charset\s*=?\s*["']?\s*([\w-]+)/i.exec(s.slice(0, 3000));
  return m !== null && !/^utf-?8$/i.test(m[1] as string);
};

/** Início de cada linha, calculado uma vez por arquivo: achar a linha de um achado fica rápido. */
function indiceDeLinhas(texto: string): (pos: number) => number {
  const inicios = [0];
  for (let i = texto.indexOf('\n'); i >= 0; i = texto.indexOf('\n', i + 1)) inicios.push(i + 1);
  return (pos) => {
    let [a, b] = [0, inicios.length - 1];
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if ((inicios[m] as number) <= pos) a = m;
      else b = m - 1;
    }
    return a + 1;
  };
}

/** Depois disto, a mesma regra no mesmo arquivo vira um resumo: milhares de achados iguais não ajudam. */
export const MAX_POR_REGRA = 50;

/** Resumos por arquivo e quantas ocorrências cada um esconde, para o limite total somar certo. */
const escondidas = new WeakMap<Achado, number>();

function fabrica(arq: ArquivoLido, saida: Achado[]) {
  const linha = indiceDeLinhas(arq.texto);
  const contagem = new Map<string, number>();
  const resumos = new Map<string, Achado>();
  return (a: Novo) => {
    const n = (contagem.get(a.regra) ?? 0) + 1;
    contagem.set(a.regra, n);
    if (n > MAX_POR_REGRA) {
      const evidencia = `Mais ${n - MAX_POR_REGRA} ocorrência(s) desta regra neste arquivo não foram listadas.`;
      const r = resumos.get(a.regra);
      if (r) {
        r.evidencia = evidencia;
        escondidas.set(r, n - MAX_POR_REGRA);
      } else {
        const novo: Achado = {
          id: `${a.regra}-mais-${hashTexto(arq.caminho).toString(36)}`,
          regra: a.regra,
          titulo: `${a.titulo} (mais casos)`,
          area: a.area,
          prioridade: a.prioridade,
          situacao: a.situacao ?? 'confirmado',
          confianca: a.confianca ?? 'alta',
          arquivo: arq.caminho,
          linha: null,
          evidencia,
          impacto: a.impacto,
          recomendacao: a.recomendacao,
          origem: 'codigo',
        };
        resumos.set(a.regra, novo);
        escondidas.set(novo, 1);
        saida.push(novo);
      }
      return;
    }
    const id = `${a.regra}-${hashTexto(`${arq.caminho}|${a.inicio ?? 0}|${a.evidencia}`).toString(36)}`;
    saida.push({
      id,
      regra: a.regra,
      titulo: a.titulo,
      area: a.area,
      prioridade: a.prioridade,
      situacao: a.situacao ?? 'confirmado',
      confianca: a.confianca ?? 'alta',
      arquivo: arq.caminho,
      linha: a.inicio === undefined ? null : linha(a.inicio),
      evidencia: a.evidencia,
      impacto: a.impacto,
      recomendacao: a.recomendacao,
      origem: 'codigo',
      ...(a.correcao && !arq.texto.includes('�') && !(a.correcao.pedeTexto && outroCharset(arq.texto))
        ? { correcao: { ...a.correcao, id, arquivo: arq.caminho, hash: arq.hash } }
        : {}),
    });
  };
}

const atr = (e: T.Element, n: string) => e.attrs.find((a) => a.name === n)?.value;
const tem = (e: T.Element, n: string) => e.attrs.some((a) => a.name === n);

function percorrer(no: T.Node, f: (e: T.Element, pais: T.Element[]) => void, pais: T.Element[] = []): void {
  const eElemento = ad.isElementNode(no);
  if (eElemento) f(no, pais);
  const filhos = 'childNodes' in no ? no.childNodes : [];
  for (const x of filhos) percorrer(x, f, eElemento ? [...pais, no] : pais);
  if (eElemento && no.tagName === 'template' && 'content' in no) percorrer(no.content as T.Node, f, [...pais, no]);
}

function textoDe(no: T.Node): string {
  if (ad.isTextNode(no)) return no.value;
  if (ad.isElementNode(no)) {
    if (no.tagName === 'script' || no.tagName === 'style') return '';
    if (no.tagName === 'img') return atr(no, 'alt') ?? '';
    const rotulo = atr(no, 'aria-label');
    if (rotulo) return rotulo;
    if (no.tagName === 'title') return no.childNodes.map(textoDe).join('');
  }
  return 'childNodes' in no ? no.childNodes.map(textoDe).join(' ') : '';
}

const troca = (texto: string, inicio: number, fim: number, depois: string): Troca => ({
  inicio,
  fim,
  antes: texto.slice(inicio, fim),
  depois,
});

/** Posição logo depois do nome da tag: lugar seguro para pôr um atributo. */
const aposNome = (s: string, e: T.Element): number | undefined => {
  const ini = e.sourceCodeLocation?.startTag?.startOffset ?? e.sourceCodeLocation?.startOffset;
  if (ini === undefined) return undefined;
  // O leitor troca alguns nomes (<image> vira img): confere no texto.
  const fim = ini + 1 + e.tagName.length;
  return s.slice(ini + 1, fim).toLowerCase() === e.tagName && /[\s/>]/.test(s[fim] ?? '') ? fim : undefined;
};

function resolver(base: string, ref: string): string {
  const partes = ref.startsWith('/') ? [] : base.split('/').slice(0, -1);
  for (const p of ref.split('/')) {
    if (p === '..') partes.pop();
    else if (p && p !== '.') partes.push(p);
  }
  return partes.join('/');
}

export function revisarHtml(arq: ArquivoLido, existentes: ReadonlySet<string>): Achado[] {
  const achados: Achado[] = [];
  const add = fabrica(arq, achados);
  // A marca BOM no começo confunde o leitor. O espaço mantém as posições.
  const s = arq.texto.replace(/^\uFEFF/, ' ');
  const inteiro = /<!doctype|<html[\s>]/i.test(s);
  const raiz: T.Node = inteiro
    ? parse(s, { sourceCodeLocationInfo: true })
    : parseFragment(s, { sourceCodeLocationInfo: true });
  const soElemento = 'Só este elemento desta página muda.';
  const ids = new Map<string, Set<number | undefined>>();
  const rotulados = new Set<string>();
  const titulos: { n: number; texto: string; pos: number }[] = [];
  let html: T.Element | undefined;
  let head: T.Element | undefined;
  let temTitulo = false;
  let viewport: T.Element | undefined;
  let temMain = false;
  let estilosNaTag = 0;
  let temBase = false;

  percorrer(raiz, (e) => {
    if (e.tagName === 'base' && tem(e, 'href')) temBase = true;
    const r = e.tagName === 'label' && atr(e, 'for');
    if (r) rotulados.add(r);
  });

  percorrer(raiz, (e, pais) => {
    const pos = e.sourceCodeLocation?.startOffset;
    const tagIni = e.sourceCodeLocation?.startTag;
    const trecho = tagIni
      ? s.slice(tagIni.startOffset, tagIni.endOffset)
      : pos === undefined
        ? ''
        : curto(s.slice(pos, pos + 160));
    const onde = aposNome(s, e);
    const dentro = (t: string) => pais.some((p) => p.tagName === t);
    const atributo = (txt: string, pedeTexto?: Correcao['pedeTexto']): Novo['correcao'] => {
      const velho = e.sourceCodeLocation?.attrs?.[/^ ([\w-]+)=/.exec(txt)?.[1] ?? ''];
      return onde === undefined
        ? undefined
        : {
            resumo: `Acrescentar${txt.replace(PAUSA, '…')}`,
            alcance: soElemento,
            risco: 'baixo',
            trocas: [velho ? troca(s, velho.startOffset, velho.endOffset, txt.trim()) : troca(s, onde, onde, txt)],
            ...(pedeTexto ? { pedeTexto } : {}),
          };
    };
    if (e.tagName === 'html') html = e;
    if (e.tagName === 'head') head = e;
    if (e.tagName === 'title' && dentro('head')) temTitulo = textoDe(e).trim().length > 0;
    if (e.tagName === 'meta' && atr(e, 'name')?.toLowerCase() === 'viewport') viewport = e;
    if (e.tagName === 'main' || atr(e, 'role') === 'main') temMain = true;
    if (tem(e, 'style')) estilosNaTag++;

    const id = atr(e, 'id');
    // Sem posição: cópia criada pelo leitor ao consertar tags cruzadas.
    if (id && pos !== undefined) {
      const vistos = ids.get(id) ?? new Set<number | undefined>();
      const novo = !vistos.has(pos);
      ids.set(id, vistos.add(pos));
      if (novo && vistos.size === 2)
        add({
          regra: 'id-repetido',
          titulo: `O id “${id}” aparece mais de uma vez`,
          area: 'manutencao',
          prioridade: 'recomendada',
          inicio: pos,
          evidencia: trecho,
          impacto: 'Rótulos, links internos e scripts podem apontar para o elemento errado.',
          recomendacao: 'Dê um id diferente a cada elemento. Confira rótulos e scripts que usam este nome.',
        });
    }
    if (/^h[1-6]$/.test(e.tagName) && pos !== undefined)
      titulos.push({ n: Number(e.tagName[1]), texto: curto(textoDe(e), 60), pos });

    if (
      (e.tagName === 'img' || (e.tagName === 'input' && atr(e, 'type')?.toLowerCase() === 'image')) &&
      !tem(e, 'alt') &&
      atr(e, 'role') !== 'presentation' &&
      atr(e, 'aria-hidden') !== 'true' &&
      !atr(e, 'aria-label')
    )
      add({
        regra: 'img-sem-alt',
        titulo: 'Imagem sem texto alternativo',
        area: 'acessibilidade',
        prioridade: 'imprescindivel',
        inicio: pos,
        evidencia: trecho,
        impacto: 'Quem usa leitor de tela pode ouvir só o nome do arquivo.',
        recomendacao: 'Descreva o que a imagem informa. Se for só enfeite, deixe o texto vazio.',
        correcao: atributo(` alt="${PAUSA}"`, { rotulo: 'Texto da imagem (vazio se for enfeite)', sugestao: '' }),
      });
    if (e.tagName === 'img' && !(tem(e, 'width') && tem(e, 'height')))
      add({
        regra: 'img-sem-tamanho',
        titulo: 'Imagem sem largura e altura',
        area: 'desempenho',
        prioridade: 'opcional',
        situacao: 'hipotese',
        confianca: 'media',
        inicio: pos,
        evidencia: trecho,
        impacto: 'O conteúdo pode pular enquanto a imagem carrega, se o CSS não reservar o espaço.',
        recomendacao: 'Informe width e height com o tamanho real do arquivo.',
      });

    if (['input', 'select', 'textarea'].includes(e.tagName)) {
      const tipo = (atr(e, 'type') ?? 'text').toLowerCase();
      const semRotulo =
        !['hidden', 'submit', 'button', 'reset', 'image'].includes(tipo) &&
        !atr(e, 'aria-label') &&
        !atr(e, 'aria-labelledby') &&
        !atr(e, 'title') &&
        !(id && rotulados.has(id)) &&
        !dentro('label');
      if (semRotulo)
        add({
          regra: 'campo-sem-rotulo',
          titulo: 'Campo de formulário sem rótulo',
          area: 'acessibilidade',
          prioridade: 'imprescindivel',
          inicio: pos,
          evidencia: trecho,
          impacto: 'Leitores de tela não dizem o que preencher. O texto de exemplo some ao digitar.',
          recomendacao: 'O melhor é um <label> visível. A correção automática usa aria-label, que não aparece na tela.',
          correcao: atributo(` aria-label="${PAUSA}"`, {
            rotulo: 'Nome do campo',
            sugestao: atr(e, 'placeholder') ?? '',
          }),
        });
    }
    if (
      (e.tagName === 'button' || (e.tagName === 'a' && tem(e, 'href'))) &&
      !textoDe(e).trim() &&
      !atr(e, 'aria-label') &&
      !atr(e, 'aria-labelledby') &&
      !atr(e, 'title')
    ) {
      const temSvgTitulo = /<title[\s>]/.test(
        e.sourceCodeLocation ? s.slice(e.sourceCodeLocation.startOffset, e.sourceCodeLocation.endOffset) : '',
      );
      if (!temSvgTitulo)
        add({
          regra: 'controle-sem-nome',
          titulo: e.tagName === 'a' ? 'Link sem nome' : 'Botão sem nome',
          area: 'acessibilidade',
          prioridade: 'imprescindivel',
          inicio: pos,
          evidencia: trecho,
          impacto: 'Leitores de tela anunciam só “link” ou “botão”.',
          recomendacao: 'Escreva um nome que diga a ação.',
          correcao: atributo(` aria-label="${PAUSA}"`, { rotulo: 'Nome do controle', sugestao: '' }),
        });
    }
    const ti = atr(e, 'tabindex');
    const tiPos = e.sourceCodeLocation?.attrs?.tabindex;
    if (ti && Number(ti) > 0)
      add({
        regra: 'tabindex-positivo',
        titulo: 'Ordem de teclado forçada',
        area: 'navegacao',
        prioridade: 'recomendada',
        inicio: pos,
        evidencia: trecho,
        impacto: 'A tecla Tab pula para uma ordem diferente da que se vê.',
        recomendacao: 'Use tabindex="0" e deixe a ordem do código definir a navegação.',
        correcao: tiPos && {
          resumo: 'Trocar por tabindex="0"',
          alcance: 'A ordem da tecla Tab muda nesta página. Teste o percurso inteiro.',
          risco: 'medio',
          trocas: [troca(s, tiPos.startOffset, tiPos.endOffset, 'tabindex="0"')],
        },
      });
    if (tem(e, 'onclick') && !INTERATIVOS.has(e.tagName) && !['body', 'html'].includes(e.tagName)) {
      const completo = tem(e, 'tabindex') && tem(e, 'role') && (tem(e, 'onkeydown') || tem(e, 'onkeyup'));
      if (!completo)
        add({
          regra: 'clique-sem-teclado',
          titulo: `<${e.tagName}> com clique, sem uso por teclado`,
          area: 'acessibilidade',
          prioridade: 'imprescindivel',
          confianca: 'media',
          inicio: pos,
          evidencia: trecho,
          impacto: 'Quem usa teclado ou leitor de tela pode não conseguir acionar.',
          recomendacao:
            'Troque por <button type="button">. A mudança pode afetar CSS e scripts, por isso não é automática.',
        });
    }
    if (e.tagName === 'a') {
      const href = atr(e, 'href');
      if (href === '#' || href?.trim().toLowerCase().startsWith('javascript:'))
        add({
          regra: 'link-falso',
          titulo: 'Link que não leva a lugar algum',
          area: 'navegacao',
          prioridade: 'recomendada',
          situacao: 'hipotese',
          confianca: 'media',
          inicio: pos,
          evidencia: trecho,
          impacto: 'Se executa uma ação, deveria ser botão. Se ainda não tem destino, confunde.',
          recomendacao: 'Use <button> para ações ou informe um endereço.',
        });
      if (/^\s*(clique aqui|aqui|saiba mais|leia mais|click here|read more)\s*\.?$/i.test(textoDe(e)))
        add({
          regra: 'link-generico',
          titulo: 'Texto de link vago',
          area: 'conteudo',
          prioridade: 'opcional',
          inicio: pos,
          evidencia: `${trecho}${curto(textoDe(e), 30)}`,
          impacto: 'Fora do contexto, por exemplo em uma lista de links, não diz o destino.',
          recomendacao: 'Escreva o destino no próprio link.',
        });
    }
    const alvo = atr(e, e.tagName === 'a' || e.tagName === 'link' ? 'href' : 'src');
    if (
      alvo &&
      !temBase &&
      ['a', 'link', 'script', 'img', 'source', 'iframe'].includes(e.tagName) &&
      !/^([a-z][a-z0-9+.-]*:|\/\/|#|\?|\{)/i.test(alvo.trim()) &&
      !/[{}<>$]/.test(alvo)
    ) {
      let limpo = alvo.trim().split(/[?#]/)[0] ?? '';
      try {
        limpo = decodeURIComponent(limpo);
      } catch {
        /* endereço malformado: usa como veio */
      }
      const c = resolver(arq.caminho, limpo);
      const ok =
        !limpo || existentes.has(c) || existentes.has(`${c ? `${c}/` : ''}index.html`) || existentes.has(`${c}.html`);
      if (!ok)
        add({
          regra: 'destino-ausente',
          titulo: 'Arquivo de destino não encontrado',
          area: 'navegacao',
          prioridade: e.tagName === 'a' ? 'recomendada' : 'imprescindivel',
          situacao: 'hipotese',
          confianca: alvo.startsWith('/') ? 'baixa' : 'media',
          inicio: pos,
          evidencia: `${trecho} (procurado em “${c}”)`,
          impacto: 'O link ou recurso pode falhar. Um servidor com rotas próprias pode resolver o endereço.',
          recomendacao: 'Confira o caminho e se o arquivo existe na versão publicada.',
        });
    }
    if (
      e.tagName === 'script' &&
      dentro('head') &&
      atr(e, 'src') &&
      !tem(e, 'defer') &&
      !tem(e, 'async') &&
      atr(e, 'type') !== 'module'
    )
      add({
        regra: 'script-bloqueia',
        titulo: 'Script que atrasa a página',
        area: 'desempenho',
        prioridade: 'opcional',
        situacao: 'hipotese',
        confianca: 'media',
        inicio: pos,
        evidencia: trecho,
        impacto: 'O navegador espera este arquivo antes de mostrar o conteúdo.',
        recomendacao: 'Avalie usar defer. Confira antes se outro script depende da ordem.',
      });
    const px = /(?:^|[;\s])(?:min-)?width\s*:\s*(\d+)px/.exec(atr(e, 'style') ?? '');
    if (px && Number(px[1]) >= 400)
      add({
        regra: 'largura-fixa-tag',
        titulo: 'Largura fixa na própria tag',
        area: 'responsividade',
        prioridade: 'recomendada',
        situacao: 'hipotese',
        confianca: 'media',
        inicio: pos,
        evidencia: trecho,
        impacto: `${px[1]}px não cabem em telas de celular comuns.`,
        recomendacao: 'Use max-width e largura em porcentagem. Confira com a revisão no navegador.',
      });
    if (e.tagName === 'style') {
      const t = e.childNodes[0];
      if (t && ad.isTextNode(t) && t.sourceCodeLocation)
        revisarCssEm(
          arq,
          s.slice(t.sourceCodeLocation.startOffset, t.sourceCodeLocation.endOffset),
          t.sourceCodeLocation.startOffset,
          add,
          'Só esta página usa este bloco de estilo.',
        );
    }
  });

  if (inteiro) {
    const ondeHtml = html?.sourceCodeLocation ? aposNome(s, html) : undefined;
    if (html && !atr(html, 'lang')?.trim())
      add({
        regra: 'idioma-ausente',
        titulo: 'Idioma da página não informado',
        area: 'acessibilidade',
        prioridade: 'imprescindivel',
        inicio: 0,
        evidencia: 'A tag <html> não tem lang com valor.',
        impacto: 'Leitores de tela podem usar a pronúncia errada.',
        recomendacao: 'Informe o idioma principal, por exemplo pt-BR.',
        correcao:
          ondeHtml === undefined || tem(html, 'lang')
            ? undefined
            : {
                resumo: 'Acrescentar lang na tag <html>',
                alcance: 'Vale para toda esta página. Não muda a aparência.',
                risco: 'baixo',
                trocas: [troca(s, ondeHtml, ondeHtml, ` lang="${PAUSA}"`)],
                pedeTexto: { rotulo: 'Idioma da página', sugestao: 'pt-BR' },
              },
      });
    const fimHead = head?.sourceCodeLocation?.startTag?.endOffset;
    const noHead = (texto: string): Troca[] | undefined =>
      fimHead === undefined ? undefined : [troca(s, fimHead, fimHead, texto)];
    if (!temTitulo) {
      const trocas = /<title[\s>]/i.test(s) ? undefined : noHead(`\n<title>${PAUSA}</title>`);
      add({
        regra: 'titulo-ausente',
        titulo: 'Página sem título',
        area: 'conteudo',
        prioridade: 'imprescindivel',
        inicio: 0,
        evidencia: 'Não há <title> com texto.',
        impacto: 'Abas, histórico e leitores de tela não dizem qual é a página.',
        recomendacao: 'Escreva um título único para cada página.',
        correcao: trocas && {
          resumo: 'Acrescentar <title>',
          alcance: 'Muda o nome desta página na aba e nos resultados de busca.',
          risco: 'baixo',
          trocas,
          pedeTexto: { rotulo: 'Título da página', sugestao: titulos.find((t) => t.n === 1)?.texto ?? '' },
        },
      });
    }
    if (!viewport) {
      const trocas = noHead('\n<meta name="viewport" content="width=device-width, initial-scale=1">');
      add({
        regra: 'viewport-ausente',
        titulo: 'Página sem ajuste para celular',
        area: 'responsividade',
        prioridade: 'imprescindivel',
        inicio: 0,
        evidencia: 'Não há <meta name="viewport">.',
        impacto: 'O celular mostra a página reduzida, com letras pequenas.',
        recomendacao: 'Acrescente a meta viewport e revise o CSS em telas pequenas.',
        correcao: trocas && {
          resumo: 'Acrescentar meta viewport',
          alcance: 'Muda como a página inteira aparece no celular. Pode revelar larguras fixas.',
          risco: 'medio',
          trocas,
        },
      });
    } else {
      const c = atr(viewport, 'content') ?? '';
      const max = /maximum-scale\s*=\s*([\d.]+)/i.exec(c);
      const loc = viewport.sourceCodeLocation?.attrs?.content;
      if (/user-scalable\s*=\s*(no|0)/i.test(c) || (max && Number(max[1]) < 2)) {
        const novo = c
          .split(/[,;]/)
          .map((x) => x.trim())
          .filter((x) => x && !/^(user-scalable|maximum-scale)\s*=/i.test(x))
          .join(', ');
        add({
          regra: 'zoom-bloqueado',
          titulo: 'Zoom bloqueado',
          area: 'acessibilidade',
          prioridade: 'imprescindivel',
          inicio: viewport.sourceCodeLocation?.startOffset,
          evidencia: `content="${c}"`,
          impacto: 'Pessoas com baixa visão podem não conseguir ampliar a página.',
          recomendacao: 'Remova user-scalable e maximum-scale.',
          correcao: loc && {
            resumo: 'Permitir zoom',
            alcance: 'Vale para toda esta página. Não muda o tamanho inicial.',
            risco: 'baixo',
            trocas: [troca(s, loc.startOffset, loc.endOffset, `content="${novo.replace(/"/g, '&quot;')}"`)],
          },
        });
      }
    }
    if (!temMain)
      add({
        regra: 'main-ausente',
        titulo: 'Conteúdo principal não marcado',
        area: 'acessibilidade',
        prioridade: 'recomendada',
        inicio: 0,
        evidencia: 'Não há <main> nem role="main".',
        impacto: 'Quem usa leitor de tela perde o atalho para pular o menu.',
        recomendacao: 'Envolva o conteúdo principal com <main>. Confira se o CSS usa a estrutura atual.',
      });
    const h1 = titulos.filter((t) => t.n === 1);
    if (h1.length !== 1)
      add({
        regra: 'h1-quantidade',
        titulo: h1.length ? `${h1.length} títulos principais` : 'Nenhum título principal',
        area: 'hierarquia',
        prioridade: h1.length ? 'opcional' : 'recomendada',
        situacao: h1.length ? 'hipotese' : 'confirmado',
        confianca: h1.length ? 'media' : 'alta',
        inicio: h1[1]?.pos ?? 0,
        evidencia: h1.length ? h1.map((t) => `“${t.texto}”`).join(', ') : 'Não há <h1>.',
        impacto: 'Fica mais difícil saber o assunto principal.',
        recomendacao: 'Use um <h1> que resuma a página.',
      });
    for (let i = 1; i < titulos.length; i++) {
      const a = titulos[i - 1];
      const b = titulos[i];
      if (a && b && b.n > a.n + 1) {
        add({
          regra: 'titulo-pulado',
          titulo: `A estrutura pula de h${a.n} para h${b.n}`,
          area: 'hierarquia',
          prioridade: 'recomendada',
          inicio: b.pos,
          evidencia: `“${a.texto}” → “${b.texto}”`,
          impacto: 'Quem navega pelos títulos pode achar que falta uma parte.',
          recomendacao: 'Use o nível seguinte e ajuste o tamanho no CSS.',
        });
      }
    }
  }
  const lorem = /lorem ipsum/i.exec(s);
  if (lorem)
    add({
      regra: 'texto-falso',
      titulo: 'Texto de preenchimento na página',
      area: 'conteudo',
      prioridade: 'recomendada',
      inicio: lorem.index,
      evidencia: curto(s.slice(lorem.index, lorem.index + 80)),
      impacto: 'O visitante encontra texto sem sentido.',
      recomendacao: 'Troque pelo conteúdo verdadeiro.',
    });
  if (estilosNaTag > 15)
    add({
      regra: 'estilos-na-tag',
      titulo: `${estilosNaTag} estilos escritos nas tags`,
      area: 'manutencao',
      prioridade: 'opcional',
      evidencia: `${estilosNaTag} atributos style neste arquivo.`,
      impacto: 'Mudar a aparência exige editar muitos lugares.',
      recomendacao: 'Mova os valores repetidos para classes e variáveis.',
    });
  return achados;
}

function revisarCssEm(arq: ArquivoLido, css: string, desvio: number, add: (a: Novo) => void, alcance: string): void {
  let ast: csstree.CssNode;
  let falhas = 0;
  try {
    ast = csstree.parse(css, { positions: true, onParseError: () => falhas++ });
  } catch {
    add({
      regra: 'css-ilegivel',
      titulo: 'CSS que não pôde ser lido',
      area: 'manutencao',
      prioridade: 'recomendada',
      situacao: 'hipotese',
      confianca: 'baixa',
      inicio: desvio,
      evidencia: 'O leitor de CSS parou com erro.',
      impacto: 'Este trecho não foi revisado.',
      recomendacao: 'Confira a sintaxe.',
    });
    return;
  }
  const cores = new Set<string>();
  const tamanhos = new Set<string>();
  let importantes = 0;
  let animado = false;
  let movimentoReduzido = false;
  const comFocoVisivel = /:focus(-visible)?[^{]*\{[^}]*(outline|box-shadow|border)/i.test(
    css.replace(/outline\s*:\s*(0|none)[^;}]*/gi, ''),
  );

  const condicoes: string[] = [];
  csstree.walk(ast, {
    leave(no: csstree.CssNode) {
      if (no.type === 'Atrule') condicoes.pop();
    },
    enter(this: csstree.WalkContext, no: csstree.CssNode) {
      if (no.type === 'Atrule') condicoes.push(no.prelude ? csstree.generate(no.prelude) : '');
      if (no.type === 'Atrule' && no.name === 'media' && no.prelude) {
        if (csstree.generate(no.prelude).includes('prefers-reduced-motion')) movimentoReduzido = true;
      }
      if (no.type !== 'Declaration' || !no.loc) return;
      const valor = csstree.generate(no.value);
      const pos = desvio + no.loc.start.offset;
      const regra = this.rule;
      const seletor = regra?.prelude ? csstree.generate(regra.prelude) : '';
      const media = condicoes.join(' ');
      if (no.important) importantes++;
      for (const c of valor.matchAll(/#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)/gi)) cores.add(c[0].toLowerCase());
      if (no.property === 'font-size') tamanhos.add(valor);
      if (/^animation(-name)?$/.test(no.property) && valor !== 'none') animado = true;

      if (
        /^outline(-width|-style)?$/.test(no.property) &&
        /^(0|none|0px)(\s|$)/.test(valor) &&
        regra?.loc &&
        !/:not\(:focus-visible\)/.test(seletor)
      ) {
        const bloco = csstree.generate(regra.block);
        const substituto =
          /(?:box-shadow|border|background|text-decoration)[\w-]*:(?!(?:none|0|0px|transparent|inherit|unset)(?:[;}!]|$))/.test(
            bloco,
          ) && /:focus/.test(seletor);
        const interativo = /:focus|(^|[\s,>])(a|button|input|select|textarea|\*)([\s,.:[]|$)|\.btn|botao|button/i.test(
          seletor,
        );
        if (interativo && !substituto) {
          const partes =
            regra.prelude?.type === 'SelectorList'
              ? regra.prelude.children.toArray().map((x) => csstree.generate(x))
              : [];
          const novo = partes
            .map((x) => (/:focus/.test(x) ? x.replace(/:focus(-visible)?/g, ':focus-visible') : `${x}:focus-visible`))
            .join(', ');
          const fim = desvio + regra.loc.end.offset;
          const podeCorrigir =
            !no.important && partes.length > 0 && !/::|:focus-within|:(is|where|not|has)\(/.test(seletor);
          add({
            regra: 'foco-apagado',
            titulo: 'Indicação de foco removida',
            area: 'acessibilidade',
            prioridade: 'imprescindivel',
            situacao: comFocoVisivel ? 'hipotese' : 'confirmado',
            confianca: comFocoVisivel ? 'baixa' : 'media',
            inicio: pos,
            evidencia: `${curto(seletor, 80)} { ${no.property}: ${valor} }`,
            impacto: 'Quem usa teclado pode não ver onde está.',
            recomendacao: 'Mostre um contorno com :focus-visible.',
            correcao: podeCorrigir
              ? {
                  resumo: `Acrescentar contorno em ${curto(novo, 70)}`,
                  alcance: `${alcance} Muda o foco de todos os elementos que casam com “${curto(seletor, 60)}”.`,
                  risco: 'medio',
                  trocas: [
                    troca(arq.texto, fim, fim, `\n${novo} { outline: 2px solid currentColor; outline-offset: 2px; }`),
                  ],
                }
              : undefined,
          });
        }
      }
      const px = /^(\d+(?:\.\d+)?)px$/.exec(valor);
      if (
        px &&
        (no.property === 'width' || no.property === 'min-width') &&
        Number(px[1]) >= 480 &&
        !/min-width|width>|<=?width|print/.test(media)
      ) {
        const bloco = regra?.block ? csstree.generate(regra.block) : '';
        if (!/max-width/.test(bloco)) {
          const fim = desvio + no.loc.end.offset;
          add({
            regra: 'largura-fixa',
            titulo: 'Largura fixa grande',
            area: 'responsividade',
            prioridade: 'recomendada',
            situacao: 'hipotese',
            confianca: 'media',
            inicio: pos,
            evidencia: `${curto(seletor, 80)} { ${no.property}: ${valor} }`,
            impacto: 'Pode criar rolagem lateral no celular.',
            recomendacao: 'Limite com max-width: 100% ou use uma regra por tamanho de tela.',
            correcao:
              no.property === 'width'
                ? {
                    resumo: 'Acrescentar max-width: 100%',
                    alcance: `${alcance} Afeta todos os elementos que casam com “${curto(seletor, 60)}”.`,
                    risco: 'medio',
                    trocas: [troca(arq.texto, fim, fim, '; max-width: 100%')],
                  }
                : undefined,
          });
        }
      }
      if (no.property === 'font-size' && px && Number(px[1]) < 12)
        add({
          regra: 'letra-pequena',
          titulo: `Letra de ${px[1]}px`,
          area: 'acessibilidade',
          prioridade: 'recomendada',
          situacao: 'hipotese',
          confianca: 'media',
          inicio: pos,
          evidencia: `${curto(seletor, 80)} { font-size: ${valor} }`,
          impacto: 'Texto muito pequeno é difícil de ler. A WCAG não define um mínimo em pixels.',
          recomendacao: 'Prefira 14px ou mais para textos curtos e 16px para leitura.',
        });
    },
  });

  if (animado && !movimentoReduzido)
    add({
      regra: 'movimento-sem-opcao',
      titulo: 'Animação sem opção de menos movimento',
      area: 'acessibilidade',
      prioridade: 'recomendada',
      situacao: 'hipotese',
      confianca: 'media',
      inicio: desvio,
      evidencia: 'Há animation e não há @media (prefers-reduced-motion) neste arquivo.',
      impacto: 'Movimento pode causar enjoo em algumas pessoas. Outro arquivo pode tratar disso.',
      recomendacao: 'Reduza ou pare animações quando a pessoa pedir menos movimento.',
    });
  if (cores.size > 24)
    add({
      regra: 'cores-demais',
      titulo: `${cores.size} cores diferentes`,
      area: 'consistencia',
      prioridade: 'opcional',
      situacao: 'hipotese',
      confianca: 'media',
      inicio: desvio,
      evidencia: `${[...cores].slice(0, 8).join(', ')}…`,
      impacto: 'Cores quase iguais costumam aparecer sem intenção.',
      recomendacao: 'Agrupe em variáveis com nomes de uso.',
    });
  if (tamanhos.size > 14)
    add({
      regra: 'tamanhos-demais',
      titulo: `${tamanhos.size} tamanhos de letra`,
      area: 'consistencia',
      prioridade: 'opcional',
      situacao: 'hipotese',
      confianca: 'media',
      inicio: desvio,
      evidencia: `${[...tamanhos].slice(0, 8).join(', ')}…`,
      impacto: 'A hierarquia fica menos clara.',
      recomendacao: 'Defina uma escala com poucos tamanhos.',
    });
  if (importantes > 10)
    add({
      regra: 'important-demais',
      titulo: `${importantes} usos de !important`,
      area: 'manutencao',
      prioridade: 'opcional',
      inicio: desvio,
      evidencia: `${importantes} declarações com !important.`,
      impacto: 'Ajustes futuros ficam mais difíceis.',
      recomendacao: 'Reduza conflitos de seletor antes de acrescentar outros.',
    });
  if (falhas)
    add({
      regra: 'css-com-erro',
      titulo: 'CSS com sintaxe que não foi reconhecida',
      area: 'manutencao',
      prioridade: 'recomendada',
      situacao: 'hipotese',
      confianca: 'media',
      inicio: desvio,
      evidencia: `${falhas} trecho(s) não lidos.`,
      impacto: 'O navegador pode ignorar essas regras. Também pode ser sintaxe nova.',
      recomendacao: 'Confira com um validador de CSS.',
    });
}

export function revisarCss(arq: ArquivoLido, paginas: number): Achado[] {
  const achados: Achado[] = [];
  const add = fabrica(arq, achados);
  revisarCssEm(arq, arq.texto, 0, add, `${paginas} página(s) HTML da pasta usam este arquivo.`);
  if (arq.texto.length > 150_000)
    add({
      regra: 'css-grande',
      titulo: 'Arquivo de CSS grande',
      area: 'desempenho',
      prioridade: 'opcional',
      evidencia: `${Math.round(arq.texto.length / 1024)} KB.`,
      impacto: 'Demora mais em conexões lentas.',
      recomendacao: 'Remova o que não é usado e comprima na publicação.',
    });
  return achados;
}

/** Uma tarefa por arquivo, na ordem: HTML, CSS, depois JSX, Vue, SCSS e LESS. */
function tarefasPorArquivo(arquivos: ArquivoLido[], existentes: ReadonlySet<string>): (() => Achado[])[] {
  const html = arquivos.filter((a) => /\.html?$/i.test(a.caminho));
  return [
    ...html.map((a) => () => revisarHtml(a, existentes)),
    ...arquivos
      .filter((x) => /\.css$/i.test(x.caminho))
      .map((a) => () => {
        const nome = a.caminho.split('/').at(-1) ?? a.caminho;
        return revisarCss(a, html.filter((h) => h.texto.includes(nome)).length);
      }),
    // JSX, Vue, SCSS e LESS: só leitura, como hipótese e sem correção.
    ...arquivos.filter((x) => FONTE.test(x.caminho)).map((a) => () => revisarFonte(a)),
  ];
}

export function revisarArquivos(arquivos: ArquivoLido[], existentes: ReadonlySet<string>): Achado[] {
  return ordenar(tarefasPorArquivo(arquivos, existentes).flatMap((t) => t()));
}

/**
 * O mesmo que revisarArquivos, mas espera `pausa()` antes de cada arquivo. Quem chama decide como ceder a vez
 * e quando parar (a pausa pode lançar erro). Assim o servidor continua respondendo durante uma revisão longa.
 */
export async function revisarArquivosAosPoucos(
  arquivos: ArquivoLido[],
  existentes: ReadonlySet<string>,
  pausa: () => Promise<void>,
): Promise<Achado[]> {
  const achados: Achado[] = [];
  for (const t of tarefasPorArquivo(arquivos, existentes)) {
    await pausa();
    for (const a of t()) achados.push(a);
  }
  return ordenar(achados);
}

/** Primeiro o mais grave; confirmado antes de hipótese; depois arquivo e linha. */
function ordenar(achados: Achado[]): Achado[] {
  const peso: Record<Prioridade, number> = { imprescindivel: 0, recomendada: 1, opcional: 2 };
  return achados.sort(
    (x, y) =>
      peso[x.prioridade] - peso[y.prioridade] ||
      Number(x.situacao === 'hipotese') - Number(y.situacao === 'hipotese') ||
      x.arquivo.localeCompare(y.arquivo) ||
      (x.linha ?? 0) - (y.linha ?? 0),
  );
}

/** Limite de achados listados numa revisão, somando todos os arquivos. */
export const MAX_TOTAL = 1000;
/** Limite de achados listados de uma mesma regra, somando todos os arquivos. */
export const MAX_REGRA_NO_TOTAL = 100;

/**
 * Corta a lista já ordenada: fica no máximo `porRegra` de cada regra e `total` no geral, do mais grave para o
 * menos grave. O que sai vira um resumo por regra, no fim, sem correção. Regra sem corte mantém seus resumos
 * por arquivo como estão. `ocorrencias` conta tudo, inclusive o que os resumos por arquivo já escondiam;
 * `resumidas` é o que foi para os resumos por regra.
 */
export function limitarTotal(
  lista: Achado[],
  total = MAX_TOTAL,
  porRegra = MAX_REGRA_NO_TOTAL,
): { achados: Achado[]; listados: number; ocorrencias: number; resumidas: number } {
  const daRegra = new Map<string, number>();
  const fica = new Set<Achado>();
  const cortes = new Map<string, { modelo: Achado; n: number; arquivos: string[] }>();
  let listados = 0;
  let ocorrencias = 0;
  const cortar = (a: Achado, n: number) => {
    const c = cortes.get(a.regra) ?? { modelo: a, n: 0, arquivos: [] };
    c.n += n;
    if (!c.arquivos.includes(a.arquivo)) c.arquivos.push(a.arquivo);
    cortes.set(a.regra, c);
  };
  for (const a of lista) {
    const resumo = escondidas.get(a);
    ocorrencias += resumo ?? 1;
    if (resumo !== undefined) continue;
    const k = daRegra.get(a.regra) ?? 0;
    if (listados < total && k < porRegra) {
      fica.add(a);
      daRegra.set(a.regra, k + 1);
      listados++;
    } else cortar(a, 1);
  }
  // Resumos por arquivo: ficam se a regra não teve corte; senão entram no resumo da regra.
  for (const a of lista) {
    const resumo = escondidas.get(a);
    if (resumo === undefined) continue;
    if (cortes.has(a.regra)) cortar(a, resumo);
    else fica.add(a);
  }
  const resumos = [...cortes.entries()].map(([regra, c]): Achado => {
    const nomes = c.arquivos.slice(0, 3).join(', ') + (c.arquivos.length > 3 ? ` e mais ${c.arquivos.length - 3}` : '');
    const { correcao: _, ...base } = c.modelo;
    return {
      ...base,
      id: `${regra}-resumo-total`,
      titulo: c.modelo.titulo.endsWith('(mais casos)') ? c.modelo.titulo : `${c.modelo.titulo} (mais casos)`,
      arquivo: c.arquivos.length === 1 ? c.arquivos[0]! : `${c.arquivos.length} arquivos`,
      linha: null,
      evidencia: `Mais ${c.n} ocorrência(s) em ${c.arquivos.length} arquivo(s) não foram listadas: ${nomes}.`,
    };
  });
  const resumidas = [...cortes.values()].reduce((t, c) => t + c.n, 0);
  return { achados: [...lista.filter((a) => fica.has(a)), ...resumos], listados, ocorrencias, resumidas };
}

const escAtributo = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Aplica trocas de trás para frente. Para se algum trecho não for o esperado. */
export function aplicarTrocas(texto: string, c: Correcao, textoPessoa = ''): string {
  let saida = texto;
  for (const t of [...c.trocas].sort((a, b) => b.inicio - a.inicio)) {
    if (saida.slice(t.inicio, t.fim) !== t.antes) throw new Error('O trecho mudou desde a revisão. Revise de novo.');
    const depois = c.pedeTexto ? t.depois.split(PAUSA).join(escAtributo(textoPessoa)) : t.depois;
    saida = saida.slice(0, t.inicio) + depois + saida.slice(t.fim);
  }
  return saida;
}

export interface LinhaDif {
  tipo: 'igual' | 'sai' | 'entra';
  n: number;
  texto: string;
}

/** Diferença curta: linhas alteradas com duas linhas de contexto. */
export function diferenca(antes: string, depois: string): LinhaDif[] {
  const a = antes.split('\n');
  const b = depois.split('\n');
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let fa = a.length;
  let fb = b.length;
  while (fa > i && fb > i && a[fa - 1] === b[fb - 1]) {
    fa--;
    fb--;
  }
  const out: LinhaDif[] = [];
  const linha = (tipo: LinhaDif['tipo'], n: number, texto = '') =>
    out.push({ tipo, n: n + 1, texto: texto.replace(/\r$/, '') });
  for (let k = Math.max(0, i - 2); k < i; k++) linha('igual', k, a[k]);
  for (let k = i; k < fa; k++) linha('sai', k, a[k]);
  for (let k = i; k < fb; k++) linha('entra', k, b[k]);
  for (let k = fa; k < Math.min(a.length, fa + 2); k++) linha('igual', fb + (k - fa), a[k]);
  return out;
}
