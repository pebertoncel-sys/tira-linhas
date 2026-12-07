import { acharPar, FONTES, type Fonte, fontesDoPar, pilha } from './fontes.ts';
import type { Direcao, Forma } from './tipos.ts';

const RAIOS: Record<Forma, [number, number]> = { reta: [0, 0], suave: [6, 10], redonda: [16, 28], contorno: [2, 4] };
const TRACO: Record<Forma, number> = { reta: 1, suave: 1, redonda: 1, contorno: 2 };
const ESPACO = { ampla: 1.3, media: 1, compacta: 0.78 };

export function sombras(d: Direcao): { baixa: string; alta: string } {
  if (d.forma === 'reta') return { baixa: 'none', alta: 'none' };
  if (d.forma === 'contorno') return { baixa: `4px 4px 0 ${d.paleta.texto}`, alta: `8px 8px 0 ${d.paleta.texto}` };
  const k = d.paleta.esquema === 'dark' ? '00000066' : `${d.paleta.texto}1f`;
  return { baixa: `0 1px 3px ${k}`, alta: `0 10px 30px ${k}` };
}

export function escala(d: Direcao): number[] {
  const base = 17 * d.escala;
  const r = acharPar(d.tipo).razao;
  return [-1, 0, 1, 2, 3, 4].map((e) => Math.round((e < 0 ? base * 0.88 : base * r ** e) * 10) / 10);
}

export function espacos(d: Direcao): number[] {
  return [4, 8, 12, 20, 32, 52, 88].map((x, i) => Math.round(x * (i < 3 ? 1 : ESPACO[d.densidade])));
}

export function tokensCss(d: Direcao): string {
  const p = d.paleta;
  const par = acharPar(d.tipo);
  const fontes = fontesDoPar(par)
    .map((id) => {
      const f: Fonte = FONTES[id];
      return `@font-face {
  font-family: "${f.familia}";
  src: url("fontes/${f.arquivo}") format("woff2");
  font-weight: ${f.pesos};${f.larguras ? `\n  font-stretch: ${f.larguras};` : ''}
  font-display: swap;
}`;
    })
    .join('\n');
  const [r1, r2] = RAIOS[d.forma];
  const s = sombras(d);
  const tam = escala(d);
  return `${fontes}
:root {
  color-scheme: ${p.esquema};
  --cor-fundo: ${p.fundo};
  --cor-superficie: ${p.superficie};
  --cor-texto: ${p.texto};
  --cor-texto-suave: ${p.textoSuave};
  --cor-linha: ${p.linha};
  --cor-borda: ${p.borda};
  --cor-acao: ${p.acao};
  --cor-acao-ponteiro: ${p.acaoHover};
  --cor-sobre-acao: ${p.sobreAcao};
  --cor-destaque: ${p.destaque};
  --cor-campo: ${p.campo};
  --cor-sobre-campo: ${p.sobreCampo};
  --cor-erro: ${p.erro};
  --cor-sucesso: ${p.sucesso};
  --fonte-titulo: ${pilha(par.titulo)};
  --fonte-corpo: ${pilha(par.corpo)};
  --peso-titulo: ${par.peso};
  --largura-titulo: ${par.largura ?? 100}%;
  --espaco-letra-titulo: ${par.espaco};
  --caixa-titulo: ${par.caixaAlta ? 'uppercase' : 'none'};
${tam.map((t, i) => `  --tam-${i}: ${t}px;`).join('\n')}
${espacos(d)
  .map((e, i) => `  --esp-${i + 1}: ${e}px;`)
  .join('\n')}
  --raio: ${r1}px;
  --raio-grande: ${r2}px;
  --traco: ${TRACO[d.forma]}px;
  --sombra: ${s.baixa};
  --sombra-alta: ${s.alta};
}
`;
}

/** Tokens no formato do Design Tokens Community Group (grupo da W3C). */
export function tokensJson(d: Direcao): string {
  const p = d.paleta;
  const par = acharPar(d.tipo);
  const cor = (hex: string) => {
    const x = Number.parseInt(hex.slice(1), 16);
    const comp = [(x >> 16) & 255, (x >> 8) & 255, x & 255].map((v) => Math.round((v / 255) * 1e4) / 1e4);
    return { $value: { colorSpace: 'srgb', components: comp, alpha: 1, hex } };
  };
  const dim = (v: number) => ({ $value: { value: v, unit: 'px' } });
  // A mesma pilha do CSS gerado: fonte serifada cai em serifada.
  const familias = (id: keyof typeof FONTES) => [
    FONTES[id].familia,
    ...FONTES[id].reserva.split(',').map((f) => f.trim().replace(/^"(.*)"$/, '$1')),
  ];
  return JSON.stringify(
    {
      $description: `Tokens da direção “${d.nome}”, gerados pelo Tira-linhas.`,
      cor: {
        $type: 'color',
        fundo: cor(p.fundo),
        superficie: cor(p.superficie),
        texto: cor(p.texto),
        'texto-suave': cor(p.textoSuave),
        linha: cor(p.linha),
        borda: cor(p.borda),
        acao: cor(p.acao),
        'acao-ponteiro': cor(p.acaoHover),
        'sobre-acao': cor(p.sobreAcao),
        destaque: cor(p.destaque),
        campo: cor(p.campo),
        'sobre-campo': cor(p.sobreCampo),
        erro: cor(p.erro),
        sucesso: cor(p.sucesso),
      },
      fonte: {
        $type: 'fontFamily',
        titulo: { $value: familias(par.titulo) },
        corpo: { $value: familias(par.corpo) },
      },
      tamanho: { $type: 'dimension', ...Object.fromEntries(escala(d).map((v, i) => [String(i), dim(v)])) },
      espaco: { $type: 'dimension', ...Object.fromEntries(espacos(d).map((v, i) => [String(i + 1), dim(v)])) },
      raio: { $type: 'dimension', base: dim(RAIOS[d.forma][0]), grande: dim(RAIOS[d.forma][1]) },
      traco: { $type: 'dimension', base: dim(TRACO[d.forma]) },
    },
    null,
    2,
  );
}
