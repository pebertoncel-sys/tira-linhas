import { ajustarContraste, contraste, deHex, type Oklch, paraHex } from './cor.ts';
import type { EstrategiaCor, Paleta } from './tipos.ts';

export const NOMES_COR: Record<EstrategiaCor, string> = {
  papel: 'Neutro com um acento',
  campo: 'Grandes campos de cor',
  noite: 'Fundo escuro',
  duo: 'Duas cores vizinhas',
  giz: 'Tom pálido com contraponto',
  mono: 'Uma cor só',
};

interface Base {
  esquema: 'light' | 'dark';
  fundo: Oklch;
  superficie: Oklch;
  texto: Oklch;
  acao: Oklch;
  destaque: Oklch;
  campo: Oklch;
}

function base(e: EstrategiaCor, h: number, croma: number): Base {
  const c = (n: number) => n * croma;
  const op = (h + 150) % 360;
  const viz = (h + 42) % 360;
  switch (e) {
    case 'papel':
      return {
        esquema: 'light',
        fundo: { l: 0.985, c: 0.004, h },
        superficie: { l: 0.95, c: 0.008, h },
        texto: { l: 0.22, c: 0.02, h },
        acao: { l: 0.5, c: c(0.17), h },
        destaque: { l: 0.5, c: c(0.17), h },
        campo: { l: 0.26, c: c(0.05), h },
      };
    case 'campo':
      return {
        esquema: 'light',
        fundo: { l: 0.97, c: c(0.022), h: viz },
        superficie: { l: 0.92, c: c(0.045), h: viz },
        texto: { l: 0.23, c: c(0.06), h },
        acao: { l: 0.28, c: c(0.08), h },
        destaque: { l: 0.52, c: c(0.19), h },
        campo: { l: 0.78, c: c(0.17), h },
      };
    case 'noite':
      return {
        esquema: 'dark',
        fundo: { l: 0.2, c: c(0.028), h },
        superficie: { l: 0.26, c: c(0.035), h },
        texto: { l: 0.95, c: 0.012, h: viz },
        acao: { l: 0.83, c: c(0.15), h: viz },
        destaque: { l: 0.83, c: c(0.15), h: viz },
        campo: { l: 0.34, c: c(0.09), h },
      };
    case 'duo':
      return {
        esquema: 'light',
        fundo: { l: 0.955, c: c(0.03), h },
        superficie: { l: 0.905, c: c(0.055), h: viz },
        texto: { l: 0.25, c: c(0.07), h },
        acao: { l: 0.45, c: c(0.16), h },
        destaque: { l: 0.48, c: c(0.16), h: viz },
        campo: { l: 0.4, c: c(0.13), h },
      };
    case 'giz':
      return {
        esquema: 'light',
        fundo: { l: 0.93, c: c(0.035), h },
        superficie: { l: 0.975, c: c(0.015), h },
        texto: { l: 0.25, c: c(0.04), h },
        acao: { l: 0.47, c: c(0.18), h: op },
        destaque: { l: 0.47, c: c(0.18), h: op },
        campo: { l: 0.86, c: c(0.075), h },
      };
    case 'mono':
      return {
        esquema: 'light',
        fundo: { l: 0.99, c: 0, h },
        superficie: { l: 0.95, c: c(0.018), h },
        texto: { l: 0.36, c: c(0.15), h },
        acao: { l: 0.36, c: c(0.15), h },
        destaque: { l: 0.36, c: c(0.15), h },
        campo: { l: 0.36, c: c(0.15), h },
      };
  }
}

const melhorSobre = (fundo: string, h: number): string => {
  const claro = paraHex({ l: 0.985, c: 0.008, h });
  const escuro = paraHex({ l: 0.16, c: 0.02, h });
  return contraste(claro, fundo) >= contraste(escuro, fundo) ? claro : escuro;
};

/** Monta a paleta e corrige cada par de cores até passar no contraste pedido. */
export function gerarPaleta(
  estrategia: EstrategiaCor,
  matiz: number,
  croma = 1,
  reforcada = false,
  corMarca = '',
): Paleta {
  const b = base(estrategia, matiz, croma);
  if (corMarca) {
    const m = deHex(corMarca);
    const usar = (o: Oklch): Oklch => ({ ...o, c: Math.min(o.c, m.c + 0.03) });
    b.acao = estrategia === 'giz' ? b.acao : usar(b.acao);
    b.destaque = estrategia === 'giz' ? b.destaque : usar(b.destaque);
    if (estrategia === 'campo' || estrategia === 'duo') b.campo = { ...m, l: Math.min(0.85, Math.max(0.35, m.l)) };
  }
  const fundo = paraHex(b.fundo);
  const superficie = paraHex(b.superficie);
  const fundos = [fundo, superficie];
  const texto = ajustarContraste(b.texto, fundos, reforcada ? 10 : 7.5);
  const suaveBase: Oklch = { ...b.texto, l: b.esquema === 'dark' ? 0.76 : 0.45, c: b.texto.c * 0.7 };
  const textoSuave = ajustarContraste(suaveBase, fundos, reforcada ? 7.1 : 4.6);
  // A ação é fundo de botão e também cor de link; precisa passar nos dois usos.
  const acao = ajustarContraste(b.acao, fundos, reforcada ? 7.1 : 4.6);
  const sobreAcao = ajustarContraste({ ...deHex(melhorSobre(acao, matiz)) }, [acao], reforcada ? 7 : 4.5);
  const a = deHex(acao);
  const escurece = contraste(sobreAcao, '#000000') > contraste(sobreAcao, '#ffffff');
  const acaoHover = paraHex({ ...a, l: escurece ? a.l - 0.07 : a.l + 0.06 });
  let campo = paraHex(b.campo);
  let sobreCampo = melhorSobre(campo, matiz);
  const minCampo = reforcada ? 7 : 4.6;
  if (contraste(campo, sobreCampo) < minCampo) {
    campo = ajustarContraste(b.campo, [sobreCampo], minCampo);
    sobreCampo = melhorSobre(campo, matiz);
  }
  // Amarelo com pouca luz vira lama: a arte clareia e troca a terceira cor.
  const amarelo = matiz >= 55 && matiz <= 125;
  const escuro = b.esquema === 'dark';
  return {
    estrategia,
    matiz,
    esquema: b.esquema,
    fundo,
    superficie,
    texto,
    textoSuave,
    linha: paraHex({ ...b.texto, l: escuro ? 0.38 : 0.84, c: b.texto.c * 0.4 }),
    borda: ajustarContraste({ ...b.texto, l: escuro ? 0.6 : 0.6, c: b.texto.c * 0.6 }, fundos, 3.1),
    acao,
    acaoHover,
    sobreAcao,
    destaque: ajustarContraste(b.destaque, fundos, 4.6),
    campo,
    sobreCampo,
    erro: ajustarContraste({ l: escuro ? 0.78 : 0.5, c: 0.17, h: 25 }, fundos, 4.6),
    sucesso: ajustarContraste({ l: escuro ? 0.8 : 0.45, c: 0.12, h: 150 }, fundos, 4.6),
    arte: [
      paraHex({ l: escuro ? 0.5 : amarelo ? 0.8 : 0.62, c: 0.14 * croma, h: matiz }),
      paraHex({ l: escuro ? 0.72 : 0.8, c: 0.11 * croma, h: (matiz + (estrategia === 'mono' ? 0 : 42)) % 360 }),
      paraHex({
        l: escuro ? 0.36 : 0.38,
        c: 0.1 * croma,
        h: (matiz + (amarelo ? 180 : estrategia === 'giz' ? 150 : 350)) % 360,
      }),
    ],
  };
}

export interface Medida {
  par: string;
  valor: number;
  minimo: number;
}

export function medirPaleta(p: Paleta): Medida[] {
  const m = (par: string, a: string, b: string, minimo: number): Medida => ({ par, valor: contraste(a, b), minimo });
  return [
    m('Texto no fundo', p.texto, p.fundo, 4.5),
    m('Texto na superfície', p.texto, p.superficie, 4.5),
    m('Texto suave no fundo', p.textoSuave, p.fundo, 4.5),
    m('Texto suave na superfície', p.textoSuave, p.superficie, 4.5),
    m('Texto do botão', p.sobreAcao, p.acao, 4.5),
    m('Texto do botão com o ponteiro', p.sobreAcao, p.acaoHover, 4.5),
    m('Link no fundo', p.acao, p.fundo, 4.5),
    m('Destaque no fundo', p.destaque, p.fundo, 4.5),
    m('Texto no campo de cor', p.sobreCampo, p.campo, 4.5),
    m('Borda de campo de formulário', p.borda, p.fundo, 3),
    m('Mensagem de erro', p.erro, p.fundo, 4.5),
    m('Mensagem de sucesso', p.sucesso, p.fundo, 4.5),
  ];
}
