import { semAcento } from './brief.ts';
import { NOMES_SECAO } from './site.ts';
import type { Secao, Site, TipoSecao } from './tipos.ts';

/** Um lugar do texto em que o nome antigo da marca ainda aparece. */
export interface Ocorrencia {
  /** Estável enquanto o texto não muda: seção, campo, item e posição. */
  chave: string;
  secao: string;
  campo: 'titulo' | 'texto';
  item: number | null;
  pagina: string;
  onde: string;
  trecho: string;
}

const PAGINA: Record<TipoSecao, string> = {
  hero: 'Página inicial',
  ofertas: 'Página inicial e Ofertas',
  processo: 'Página inicial',
  sobre: 'Página inicial e Sobre',
  perguntas: 'Página inicial',
  acao: 'Página inicial e Contato',
};

// Letra, número ou acento solto contam como parte da palavra.
const letra = /[\p{L}\p{N}\p{M}]/u;

/** Posições [início, fim) do nome no texto, sem diferenciar maiúsculas e acentos, só em palavra inteira. */
export function posicoesDoNome(texto: string, nome: string): [number, number][] {
  const alvo = semAcento(nome.trim());
  if (!alvo) return [];
  const r: [number, number][] = [];
  let i = 0;
  while (i < texto.length) {
    let achou = 0;
    if (!letra.test(texto[i - 1] ?? ' ')) {
      // O trecho pode ter mais caracteres que o alvo se houver acento decomposto.
      for (let j = i + 1; j <= Math.min(texto.length, i + alvo.length * 2); j++) {
        if (semAcento(texto.slice(i, j)) === alvo && !letra.test(texto[j] ?? ' ')) {
          achou = j;
          break;
        }
      }
    }
    if (achou) {
      r.push([i, achou]);
      i = achou;
    } else i++;
  }
  return r;
}

const trecho = (t: string, [a, b]: [number, number]) =>
  `${a > 30 ? '…' : ''}${t.slice(Math.max(0, a - 30), b + 30).trim()}${b + 30 < t.length ? '…' : ''}`;

function campos(s: Secao): { campo: 'titulo' | 'texto'; item: number | null; valor: string }[] {
  return [
    { campo: 'titulo' as const, item: null, valor: s.titulo },
    { campo: 'texto' as const, item: null, valor: s.texto },
    ...s.itens.flatMap((x, k) => [
      { campo: 'titulo' as const, item: k, valor: x.titulo },
      { campo: 'texto' as const, item: k, valor: x.texto },
    ]),
  ];
}

/** Acha o nome antigo em todos os textos do protótipo, inclusive os editados pela pessoa. */
export function acharNomeAntigo(site: Site, antigo: string, novo: string): Ocorrencia[] {
  if (!antigo.trim() || semAcento(antigo.trim()) === semAcento(novo.trim())) return [];
  const r: Ocorrencia[] = [];
  for (const s of site.secoes)
    for (const c of campos(s))
      posicoesDoNome(c.valor, antigo).forEach((p, n) => {
        const nomeCampo =
          c.item === null ? (c.campo === 'titulo' ? 'título' : 'texto') : c.campo === 'titulo' ? 'nome' : 'descrição';
        const item = c.item === null ? '' : `, item ${c.item + 1}`;
        r.push({
          chave: `${s.id}:${c.campo}:${c.item ?? '-'}:${n}`,
          secao: s.id,
          campo: c.campo,
          item: c.item,
          pagina:
            s.tipo === 'ofertas' && c.item !== null ? `Ofertas e página da oferta ${c.item + 1}` : PAGINA[s.tipo],
          onde: `${NOMES_SECAO[s.tipo]}${item}, ${nomeCampo}`,
          trecho: trecho(c.valor, p),
        });
      });
  return r;
}

/** Troca o nome antigo pelo novo. Sem chave, troca todas as ocorrências. */
export function trocarNomeAntigo(site: Site, antigo: string, novo: string, chave?: string): Site {
  const alvos = new Set(acharNomeAntigo(site, antigo, novo).map((o) => o.chave));
  if (chave && !alvos.has(chave)) return site;
  const trocar = (id: string, campo: string, item: number | null, t: string) => {
    let saida = t;
    const pos = posicoesDoNome(t, antigo);
    for (let n = pos.length - 1; n >= 0; n--) {
      if (chave && chave !== `${id}:${campo}:${item ?? '-'}:${n}`) continue;
      const [a, b] = pos[n]!;
      saida = saida.slice(0, a) + novo.trim() + saida.slice(b);
    }
    return saida;
  };
  return {
    secoes: site.secoes.map((s) => {
      const titulo = trocar(s.id, 'titulo', null, s.titulo);
      const texto = trocar(s.id, 'texto', null, s.texto);
      const itens = s.itens.map((x, k) => ({
        ...x,
        titulo: trocar(s.id, 'titulo', k, x.titulo),
        texto: trocar(s.id, 'texto', k, x.texto),
      }));
      if (titulo === s.titulo && texto === s.texto && JSON.stringify(itens) === JSON.stringify(s.itens)) return s;
      // Texto trocado deixa de ser o automático antigo.
      const { desatualizada: _, ...resto } = s;
      return { ...resto, titulo, texto, itens };
    }),
  };
}
