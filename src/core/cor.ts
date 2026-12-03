/** Cor em OKLCH com ajuste de contraste pela fórmula da WCAG 2. */

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const limitar = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

function linearParaSrgb(x: number): number {
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

function srgbParaLinear(x: number): number {
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

function oklchParaLinear({ l, c, h }: Oklch): [number, number, number] {
  const r = (h * Math.PI) / 180;
  const a = c * Math.cos(r);
  const b = c * Math.sin(r);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

const dentro = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** Converte para hex. Se a cor não existe em sRGB, reduz a saturação até existir. */
export function paraHex(cor: Oklch): string {
  let c = Math.max(0, cor.c);
  const l = limitar(cor.l, 0, 1);
  let rgb = oklchParaLinear({ l, c, h: cor.h });
  for (let i = 0; i < 60 && !dentro(rgb); i++) {
    c *= 0.92;
    rgb = oklchParaLinear({ l, c, h: cor.h });
  }
  const par = (v: number) =>
    Math.round(linearParaSrgb(limitar(v, 0, 1)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${rgb.map(par).join('')}`;
}

export function hexValido(hex: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(hex.trim());
}

function lineares(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => srgbParaLinear(v / 255)) as [number, number, number];
}

export function deHex(hex: string): Oklch {
  const [r, g, b] = lineares(hex);
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S;
  const a = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
  const bb = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
  return { l, c: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}

export function luminancia(hex: string): number {
  const [r, g, b] = lineares(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const x = luminancia(a);
  const y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Muda só a luminosidade até atingir o contraste com todos os fundos dados. */
export function ajustarContraste(cor: Oklch, fundos: string[], minimo: number): string {
  const ok = (hex: string) => fundos.every((f) => contraste(hex, f) >= minimo);
  for (let passo = 0; passo <= 1; passo += 0.01) {
    for (const l of [cor.l - passo, cor.l + passo]) {
      if (l < 0 || l > 1) continue;
      const hex = paraHex({ ...cor, l });
      if (ok(hex)) return hex;
    }
  }
  const pior = (hex: string) => Math.min(...fundos.map((f) => contraste(hex, f)));
  return pior('#000000') >= pior('#ffffff') ? '#000000' : '#ffffff';
}
