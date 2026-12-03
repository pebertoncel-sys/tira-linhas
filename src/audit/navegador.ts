import { hashTexto } from '../core/direcoes.ts';
import type { Achado, Area, Prioridade } from '../core/tipos.ts';

export interface RelatorioAxe {
  id: string;
  impacto: string | null;
  ajuda: string;
  tags: string[];
  nos: { alvo: string; html: string; resumo: string }[];
  quantos: number;
}

export interface Relatorio {
  largura: { largura: number; total: number; culpados: string[] };
  alvos: string[];
  foco: { semFoco: string[]; total: number; testado: boolean };
  linhas: string[];
  axe: { violacoes: RelatorioAxe[]; duvidas: RelatorioAxe[]; versao: string } | null;
  falhaAxe: string;
  erros: string[];
  bloqueados: string[];
}

const NOMES_AXE: Record<string, string> = {
  'color-contrast': 'Contraste insuficiente no texto',
  'image-alt': 'Imagem sem texto alternativo',
  label: 'Campo sem rótulo',
  'link-name': 'Link sem nome',
  'button-name': 'Botão sem nome',
  'html-has-lang': 'Idioma da página não informado',
  'document-title': 'Página sem título',
  'landmark-one-main': 'Conteúdo principal não marcado',
  region: 'Conteúdo fora das áreas da página',
  'heading-order': 'Ordem dos títulos',
  'page-has-heading-one': 'Nenhum título principal',
  'meta-viewport': 'Zoom limitado',
  'target-size': 'Área de toque pequena',
  'duplicate-id-aria': 'Id repetido em uso por acessibilidade',
  list: 'Lista com estrutura incorreta',
  listitem: 'Item fora de lista',
  'aria-allowed-attr': 'Atributo ARIA não permitido',
  'aria-required-attr': 'Atributo ARIA obrigatório ausente',
  'landmark-unique': 'Áreas da página sem nome próprio',
  'scrollable-region-focusable': 'Área com rolagem fora do teclado',
  tabindex: 'Ordem de teclado forçada',
};

/** Transforma as medições feitas na tela em achados com evidência. */
export function lerRelatorio(r: Relatorio, arquivo: string, largura: number): Achado[] {
  const out: Achado[] = [];
  const add = (
    regra: string,
    titulo: string,
    area: Area,
    prioridade: Prioridade,
    evidencia: string,
    impacto: string,
    recomendacao: string,
    situacao: Achado['situacao'] = 'confirmado',
    confianca: Achado['confianca'] = 'alta',
  ) =>
    out.push({
      id: `nav-${regra}-${hashTexto(`${arquivo}|${largura}|${evidencia}`).toString(36)}`,
      regra,
      titulo,
      area,
      prioridade,
      situacao,
      confianca,
      arquivo,
      linha: null,
      evidencia,
      impacto,
      recomendacao,
      origem: 'navegador',
      largura,
    });

  if (r.largura.total > r.largura.largura + 1)
    add(
      'rolagem-lateral',
      'A página passa da largura da tela',
      'responsividade',
      'imprescindivel',
      `Tela de ${r.largura.largura}px, conteúdo de ${r.largura.total}px. ${r.largura.culpados.join('; ') || 'Elemento não identificado.'}`,
      'A pessoa precisa rolar para o lado para ler.',
      'Ajuste os elementos citados com max-width, quebra de linha ou outra disposição em telas pequenas.',
    );
  if (r.alvos.length)
    add(
      'alvo-pequeno',
      'Área de toque menor que 24×24px',
      'acessibilidade',
      'recomendada',
      r.alvos.join('; '),
      'É fácil errar o toque. A WCAG 2.2 aceita exceções, como espaço suficiente em volta.',
      'Aumente a área ou o espaço. Para toque confortável, use perto de 44px.',
      'hipotese',
      'media',
    );
  if (r.foco.semFoco.length)
    add(
      'foco-invisivel',
      'Foco do teclado não muda a aparência',
      'acessibilidade',
      'imprescindivel',
      `${r.foco.semFoco.length} de ${r.foco.total} controles testados: ${r.foco.semFoco.join('; ')}`,
      'Quem usa teclado não vê onde está.',
      'Mostre um contorno com :focus-visible. Confirme com a tecla Tab.',
      'hipotese',
      'media',
    );
  if (r.linhas.length)
    add(
      'linha-longa',
      'Linhas de texto muito longas',
      'hierarquia',
      'opcional',
      r.linhas.join('; '),
      'O olho se perde ao voltar para a linha seguinte.',
      'Limite o texto corrido a cerca de 66 letras, com max-width em ch.',
      'hipotese',
      'media',
    );
  if (r.erros.length)
    add(
      'erro-console',
      'Erros ao abrir a página',
      'estados',
      'recomendada',
      r.erros.join('; '),
      'Uma parte da página pode não funcionar.',
      'Corrija o script ou o arquivo citado. A prévia isolada também pode causar erros próprios.',
      'hipotese',
      'media',
    );
  if (r.bloqueados.length)
    add(
      'externo-bloqueado',
      'Recursos externos bloqueados na revisão',
      'desempenho',
      'opcional',
      r.bloqueados.join('; '),
      'A página depende de outros servidores. Aqui eles são bloqueados para proteger seus dados.',
      'Confira a aparência na versão publicada. Se puder, guarde fontes e imagens no próprio site.',
    );
  for (const v of r.axe?.violacoes ?? []) {
    const grave = v.impacto === 'critical' || v.impacto === 'serious';
    const pratica = v.tags.includes('best-practice');
    add(
      `axe:${v.id}`,
      NOMES_AXE[v.id] ?? `Regra axe “${v.id}”: ${v.ajuda}`,
      'acessibilidade',
      grave && !pratica ? 'imprescindivel' : pratica ? 'opcional' : 'recomendada',
      `${v.quantos} elemento(s). ${v.nos.map((n) => `${n.alvo}: ${n.html}`).join(' | ')}`.slice(0, 700),
      pratica ? 'Boa prática; não é regra da WCAG.' : 'Barreira encontrada pelo verificador axe.',
      v.nos[0]?.resumo.replace(/\s+/g, ' ') || v.ajuda,
    );
  }
  for (const v of r.axe?.duvidas ?? [])
    add(
      `axe-duvida:${v.id}`,
      `Conferir: ${NOMES_AXE[v.id] ?? v.ajuda}`,
      'acessibilidade',
      'opcional',
      `${v.quantos} elemento(s). ${v.nos.map((n) => n.alvo).join(' | ')}`.slice(0, 400),
      'O verificador não conseguiu decidir sozinho.',
      'Confira olhando a página.',
      'hipotese',
      'baixa',
    );
  return out;
}

/** Regras do axe que a leitura do código já cobre, com linha e correção. */
const MESMA_REGRA: Record<string, string> = {
  'image-alt': 'img-sem-alt',
  label: 'campo-sem-rotulo',
  'button-name': 'controle-sem-nome',
  'link-name': 'controle-sem-nome',
  'html-has-lang': 'idioma-ausente',
  'document-title': 'titulo-ausente',
  'landmark-one-main': 'main-ausente',
  'heading-order': 'titulo-pulado',
  'meta-viewport': 'zoom-bloqueado',
  tabindex: 'tabindex-positivo',
};

/** O mesmo problema em várias larguras vira um achado só. */
export function juntar(achados: Achado[]): Achado[] {
  const mapa = new Map<string, Achado & { larguras: number[] }>();
  const doCodigo = new Set(achados.filter((a) => a.origem === 'codigo').map((a) => `${a.regra}|${a.arquivo}`));
  for (const a of achados) {
    const igual = a.regra.startsWith('axe:') ? MESMA_REGRA[a.regra.slice(4)] : undefined;
    if (igual && doCodigo.has(`${igual}|${a.arquivo}`)) continue;
    const chave = a.origem === 'codigo' ? a.id : `${a.regra}|${a.arquivo}`;
    const v = mapa.get(chave);
    if (v && a.largura && !v.larguras.includes(a.largura)) {
      v.larguras.push(a.largura);
      if (!v.evidencia.includes(a.evidencia)) v.evidencia += ` [${a.largura}px] ${a.evidencia}`;
    } else if (!v) mapa.set(chave, { ...a, larguras: a.largura ? [a.largura] : [] });
  }
  const peso: Record<Prioridade, number> = { imprescindivel: 0, recomendada: 1, opcional: 2 };
  return [...mapa.values()]
    .map(({ larguras, ...a }) => ({
      ...a,
      evidencia: larguras.length ? `Em ${larguras.join(', ')}px: ${a.evidencia}` : a.evidencia,
    }))
    .sort(
      (x, y) =>
        peso[x.prioridade] - peso[y.prioridade] ||
        Number(x.situacao === 'hipotese') - Number(y.situacao === 'hipotese'),
    );
}

export function relatorioMarkdown(achados: Achado[], local: string, limites: string[], data: string): string {
  const grupo = (p: Prioridade, t: string) => {
    const g = achados.filter((a) => a.prioridade === p);
    if (!g.length) return `## ${t}\n\nNenhum achado.\n`;
    return `## ${t}\n\n${g
      .map(
        (a) =>
          `### ${a.titulo}\n\n- Onde: \`${a.arquivo}\`${a.linha ? `, linha ${a.linha}` : ''}\n- Situação: ${a.situacao === 'confirmado' ? 'confirmado' : 'hipótese'}, confiança ${a.confianca === 'media' ? 'média' : a.confianca}\n- Evidência: \`${a.evidencia.replace(/`/g, "'").replace(/\s+/g, ' ')}\`\n- Impacto: ${a.impacto}\n- Recomendação: ${a.recomendacao.replace(/</g, '&lt;')}\n`,
      )
      .join('\n')}`;
  };
  return `# Revisão de site\n\nLocal: ${local}  \nData: ${data}\n\n${grupo('imprescindivel', 'Imprescindíveis')}\n${grupo('recomendada', 'Recomendadas')}\n${grupo('opcional', 'Opcionais')}\n## Limites\n\n- Testes automáticos acham só uma parte dos problemas. Este relatório não prova que o site é acessível.\n${limites.map((l) => `- ${l}`).join('\n')}\n`;
}
