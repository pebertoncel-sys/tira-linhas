import { analisarBrief, briefVazio, OBJETIVOS } from './brief.ts';
import { PARTIDOS } from './direcoes.ts';
import { PARES } from './fontes.ts';
import { imagemOk, MAX_IMAGENS } from './imagens.ts';
import { acharNomeAntigo, type Ocorrencia, trocarNomeAntigo } from './marca.ts';
import { gerarPaleta, NOMES_COR } from './paleta.ts';
import { SETORES } from './setores.ts';
import { atualizarConteudo, montarSite, VARIANTES } from './site.ts';
import type { Brief, Direcao, Imagem, Projeto, Versao } from './tipos.ts';

export function novoProjeto(id: string, agora: string): Projeto {
  return {
    esquema: 1,
    id,
    nome: 'Projeto sem nome',
    revisao: 0,
    atualizadoEm: agora,
    brief: briefVazio(),
    direcoes: [],
    salvas: [],
    escolhida: null,
    site: null,
    versoes: [],
    semente: 0,
  };
}

/** Falso também quando a frase foi trocada por conter afirmação sem base. */
export const temOferta = (b: Brief) =>
  b.oferta.trim().length > 0 && analisarBrief(b).efetivo.oferta.trim() === b.oferta.trim();

export function mudarBrief(p: Projeto, brief: Brief): Projeto {
  const antigo = analisarBrief(p.brief).efetivo;
  const novo = analisarBrief(brief).efetivo;
  const site = p.site ? atualizarConteudo(p.site, novo, antigo, temOferta(brief)) : null;
  const r: Projeto = { ...p, brief, nome: brief.nome.trim() || 'Projeto sem nome', site };
  // Projetos antigos não guardam o nome; vale o que estava antes desta mudança.
  if (site && r.marcaNoTexto === undefined) r.marcaNoTexto = antigo.nome;
  return r;
}

const nomeAtual = (p: Projeto) => analisarBrief(p.brief).efetivo.nome;

/** Onde o nome antigo da marca ainda aparece no protótipo. Vazio se o nome não mudou. */
export function nomeAntigoNoTexto(p: Projeto): Ocorrencia[] {
  if (!p.site || p.marcaNoTexto === undefined) return [];
  return acharNomeAntigo(p.site, p.marcaNoTexto, nomeAtual(p));
}

/** Troca uma ocorrência (pela chave) ou todas. Sem nenhuma restante, o nome novo passa a valer. */
export function trocarMarcaNoTexto(p: Projeto, chave?: string): Projeto {
  if (!p.site || p.marcaNoTexto === undefined) return p;
  const site = trocarNomeAntigo(p.site, p.marcaNoTexto, nomeAtual(p), chave);
  const r = { ...p, site };
  return nomeAntigoNoTexto(r).length ? r : manterMarcaNoTexto(r);
}

/** A pessoa decidiu manter o texto como está. */
export const manterMarcaNoTexto = (p: Projeto): Projeto => ({ ...p, marcaNoTexto: nomeAtual(p) });

export const MAX_VERSOES = 30;

/** Acima do limite saem só as versões automáticas, da mais velha para a mais nova. */
export function criarVersao(p: Projeto, nome: string, id: string, agora: string, automatica = false): Projeto {
  if (!p.escolhida || !p.site) return p;
  const v: Versao = { id, nome, criadaEm: agora, direcao: structuredClone(p.escolhida), site: structuredClone(p.site) };
  if (automatica) v.automatica = true;
  const lista = [...p.versoes, v];
  while (lista.length > MAX_VERSOES) {
    const i = lista.findIndex((x) => x.automatica);
    if (i < 0) return p;
    lista.splice(i, 1);
  }
  return { ...p, versoes: lista };
}

/** Troca de direção. Se já havia protótipo, o estado anterior vira uma versão. */
export function escolherDirecao(p: Projeto, d: Direcao, id: string, agora: string): Projeto {
  if (p.site && p.escolhida && JSON.stringify(p.escolhida) === JSON.stringify(d)) return p;
  const mudou = p.escolhida && JSON.stringify(p.escolhida) !== JSON.stringify(d);
  const base = mudou ? criarVersao(p, `Antes de “${d.nome}”`, id, agora, true) : p;
  const site = montarSite(analisarBrief(p.brief).efetivo, d, p.site, temOferta(p.brief));
  return { ...base, escolhida: d, site, marcaNoTexto: p.marcaNoTexto ?? nomeAtual(p) };
}

/** Restaura e guarda o estado atual como versão, para nada se perder. */
export function restaurarVersao(p: Projeto, versaoId: string, novoId: string, agora: string): Projeto {
  const v = p.versoes.find((x) => x.id === versaoId);
  if (!v) return p;
  const guardado = criarVersao(p, `Antes de voltar para “${v.nome}”`, novoId, agora, true);
  return { ...guardado, escolhida: structuredClone(v.direcao), site: structuredClone(v.site) };
}

const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const CHAVES_PALETA = Object.keys(gerarPaleta('papel', 0));
const COR = /^#[0-9a-f]{6}$/i;

/** Confere um projeto vindo de arquivo. Devolve uma mensagem clara se algo estiver errado. */
export function conferirProjeto(x: unknown): { ok: true; projeto: Projeto } | { ok: false; erro: string } {
  const falha = (erro: string) => ({ ok: false as const, erro });
  if (!obj(x)) return falha('O arquivo não contém um projeto.');
  if (x.esquema !== 1) return falha('Este arquivo é de outra versão do Tira-linhas.');
  if (typeof x.id !== 'string' || !/^[a-z0-9-]{4,64}$/.test(x.id))
    return falha('O identificador do projeto é inválido.');
  if (!obj(x.brief)) return falha('O pedido está ausente.');
  for (const k of ['direcoes', 'salvas', 'versoes'] as const)
    if (!Array.isArray(x[k])) return falha(`A lista “${k}” está ausente.`);
  const vazio = briefVazio();
  const bruto = x.brief as Record<string, unknown>;
  for (const k of Object.keys(vazio) as (keyof Brief)[])
    if (k in bruto && typeof bruto[k] !== typeof vazio[k]) return falha(`O campo “${k}” do pedido é inválido.`);
  const { tom, restricoes, referencias, setor, objetivo } = { ...vazio, ...bruto };
  if (!obj(tom) || !Object.keys(vazio.tom).every((k) => Number.isFinite((tom as Record<string, unknown>)[k])))
    return falha('O tom do pedido é inválido.');
  if (!obj(restricoes) || typeof restricoes.tecnicas !== 'string') return falha('As restrições são inválidas.');
  if (
    !Array.isArray(referencias) ||
    !referencias.every((r) => obj(r) && typeof r.nome === 'string' && typeof r.gosto === 'string')
  )
    return falha('As referências são inválidas.');
  if (setor !== '' && !Object.hasOwn(SETORES, String(setor))) return falha('O setor é inválido.');
  if (objetivo !== '' && !Object.hasOwn(OBJETIVOS, String(objetivo))) return falha('O objetivo é inválido.');
  const direcaoOk = (d: unknown): boolean => {
    if (!obj(d) || typeof d.id !== 'string' || typeof d.partido !== 'string' || !obj(d.paleta)) return false;
    if (!Object.hasOwn(PARTIDOS, d.partido) || !PARES.some((p) => p.id === d.tipo)) return false;
    if (!Object.hasOwn(NOMES_COR, String(d.paleta.estrategia))) return false;
    if (!['reta', 'suave', 'redonda', 'contorno'].includes(String(d.forma))) return false;
    if (!['fios', 'arcos', 'colinas', 'blocos', 'reticula', 'folhas'].includes(String(d.motivo))) return false;
    if (!['ampla', 'media', 'compacta'].includes(String(d.densidade))) return false;
    if (!Number.isFinite(d.escala) || Number(d.escala) < 0.9 || Number(d.escala) > 1.6) return false;
    if (!Number.isFinite(d.semente) || typeof d.nome !== 'string') return false;
    if (!Array.isArray(d.justificativa) || !Array.isArray(d.riscos) || !Array.isArray(d.concessoes)) return false;
    if (![...d.justificativa, ...d.riscos, ...d.concessoes].every((t) => typeof t === 'string')) return false;
    const paleta = d.paleta;
    if (!CHAVES_PALETA.every((k) => k in paleta)) return false;
    return Object.entries(d.paleta).every(([k, v]) => {
      if (k === 'estrategia' || k === 'esquema') return typeof v === 'string' && /^[a-z]+$/.test(v);
      if (k === 'matiz') return Number.isFinite(v);
      if (k === 'arte')
        return Array.isArray(v) && v.length === 3 && v.every((c) => typeof c === 'string' && COR.test(c));
      return typeof v === 'string' && COR.test(v);
    });
  };
  const siteOk = (s: unknown): boolean =>
    obj(s) &&
    Array.isArray(s.secoes) &&
    s.secoes.every(
      (c) =>
        obj(c) &&
        typeof c.titulo === 'string' &&
        typeof c.texto === 'string' &&
        Array.isArray(c.itens) &&
        (c.desatualizada === undefined || c.desatualizada === true) &&
        Object.hasOwn(VARIANTES, String(c.tipo)) &&
        /^[a-z0-9-]+$/.test(String(c.id)) &&
        Object.hasOwn(VARIANTES[c.tipo as keyof typeof VARIANTES], String(c.variante)) &&
        c.itens.every(
          (i) =>
            obj(i) &&
            typeof i.titulo === 'string' &&
            typeof i.texto === 'string' &&
            (i.preco === undefined || typeof i.preco === 'string'),
        ),
    );
  const direcoes = [...(x.direcoes as unknown[]), ...(x.salvas as unknown[])];
  if (x.escolhida) direcoes.push(x.escolhida);
  if (!direcoes.every(direcaoOk)) return falha('Uma direção visual do arquivo é inválida.');
  if (x.site && !siteOk(x.site)) return falha('O protótipo do arquivo é inválido.');
  if (!(x.versoes as unknown[]).every((v) => obj(v) && direcaoOk(v.direcao) && siteOk(v.site)))
    return falha('Uma versão do arquivo é inválida.');
  const imagensOk = Array.isArray(x.imagens) && x.imagens.length <= MAX_IMAGENS && x.imagens.every(imagemOk);
  if (x.imagens !== undefined && !imagensOk) return falha('A lista de imagens do arquivo é inválida.');
  const brief = { ...vazio, ...bruto } as Brief;
  return {
    ok: true,
    projeto: {
      esquema: 1,
      id: x.id,
      nome: String(x.nome ?? 'Projeto importado'),
      revisao: Number(x.revisao) || 0,
      atualizadoEm: String(x.atualizadoEm ?? ''),
      brief,
      direcoes: x.direcoes as Direcao[],
      salvas: x.salvas as Direcao[],
      escolhida: (x.escolhida as Direcao | null) ?? null,
      site: (x.site as Projeto['site']) ?? null,
      versoes: x.versoes as Versao[],
      semente: Number(x.semente) || 0,
      ...(typeof x.marcaNoTexto === 'string' ? { marcaNoTexto: x.marcaNoTexto } : {}),
      ...(Array.isArray(x.imagens) ? { imagens: x.imagens as Imagem[] } : {}),
    },
  };
}
