import { sorteio } from './direcoes.ts';
import type { Motivo, Paleta } from './tipos.ts';

const n = (v: number) => Math.round(v * 10) / 10;

function desenho(motivo: Motivo, c: [string, string, string], r: () => number): string {
  const p: string[] = [];
  switch (motivo) {
    case 'fios': {
      const giro = r() * 160;
      for (let i = 0; i < 22; i++) {
        const y = 20 + i * 26;
        const a = 60 + r() * 130;
        p.push(
          `<path d="M-20 ${n(y)}C${n(180 + giro)} ${n(y - a)} ${n(360 + giro)} ${n(y + a)} 820 ${n(y - giro / 3)}" fill="none" stroke="${c[i % 3]}" stroke-width="${n(1 + (i % 6) * 1.9)}"/>`,
        );
      }
      break;
    }
    case 'arcos': {
      const lado = 150;
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 6; x++) {
          const k = Math.floor(r() * 4);
          const X = x * lado;
          const Y = y * lado;
          const cor = c[Math.floor(r() * 3)];
          if (k === 0) p.push(`<path d="M${X} ${Y}h${lado}a${lado} ${lado} 0 0 1-${lado} ${lado}z" fill="${cor}"/>`);
          else if (k === 1)
            p.push(`<path d="M${X} ${Y + lado}v-${lado}a${lado} ${lado} 0 0 1 ${lado} ${lado}z" fill="${cor}"/>`);
          else if (k === 2)
            p.push(`<path d="M${X} ${Y + lado}a${lado / 2} ${lado / 2} 0 0 1 ${lado} 0z" fill="${cor}"/>`);
          else p.push(`<circle cx="${X + lado / 2}" cy="${Y + lado / 2}" r="${n(lado * 0.28)}" fill="${cor}"/>`);
        }
      break;
    }
    case 'colinas': {
      p.push(`<circle cx="${n(200 + r() * 400)}" cy="${n(130 + r() * 60)}" r="${n(60 + r() * 50)}" fill="${c[1]}"/>`);
      for (let i = 0; i < 5; i++) {
        const y = 210 + i * 78;
        const a = 40 + r() * 90;
        p.push(
          `<path d="M0 ${n(y)}C160 ${n(y - a)} 300 ${n(y + a * 0.7)} 430 ${n(y - a * 0.3)}S680 ${n(y - a)} 800 ${n(y)}V600H0z" fill="${c[i % 3]}" opacity="${n(0.75 + i * 0.05)}"/>`,
        );
      }
      break;
    }
    case 'blocos': {
      const dividir = (x: number, y: number, w: number, h: number, f: number): void => {
        if (f === 0 || (f < 3 && r() < 0.25)) {
          p.push(
            `<rect x="${n(x)}" y="${n(y)}" width="${n(w - 8)}" height="${n(h - 8)}" fill="${c[Math.floor(r() * 3)]}"/>`,
          );
          return;
        }
        const k = 0.3 + r() * 0.4;
        if (w > h) {
          dividir(x, y, w * k, h, f - 1);
          dividir(x + w * k, y, w * (1 - k), h, f - 1);
        } else {
          dividir(x, y, w, h * k, f - 1);
          dividir(x, y + h * k, w, h * (1 - k), f - 1);
        }
      };
      dividir(4, 4, 800, 600, 4);
      break;
    }
    case 'reticula': {
      const cx = 150 + r() * 500;
      const cy = 120 + r() * 360;
      for (let y = 0; y < 15; y++)
        for (let x = 0; x < 20; x++) {
          const X = 20 + x * 40;
          const Y = 20 + y * 40;
          const d = Math.hypot(X - cx, Y - cy) / 520;
          const raio = Math.max(1.5, 19 * (1 - d));
          p.push(`<circle cx="${X}" cy="${Y}" r="${n(raio)}" fill="${c[d < 0.28 ? 1 : d < 0.6 ? 0 : 2]}"/>`);
        }
      break;
    }
    case 'folhas': {
      for (let i = 0; i < 16; i++) {
        const x = 60 + (i % 4) * 220 + r() * 50;
        const y = 70 + Math.floor(i / 4) * 160 + r() * 30;
        const g = Math.floor(r() * 360);
        const s = 70 + r() * 60;
        p.push(
          `<g transform="translate(${n(x)} ${n(y)}) rotate(${g})"><path d="M0 ${n(s)}C${n(s * 0.75)} ${n(s * 0.3)} ${n(s * 0.6)} ${n(-s * 0.6)} 0 ${n(-s)}C${n(-s * 0.6)} ${n(-s * 0.6)} ${n(-s * 0.75)} ${n(s * 0.3)} 0 ${n(s)}z" fill="${c[i % 3]}"/><path d="M0 ${n(s)}V${n(-s * 0.7)}" stroke="${c[(i + 1) % 3]}" stroke-width="3"/></g>`,
        );
      }
      break;
    }
  }
  return p.join('');
}

/** Desenho original em SVG. É decorativo, por isso fica escondido de leitores de tela. */
export function arte(motivo: Motivo, paleta: Paleta, semente: number, classe = 'arte'): string {
  return `<svg class="${classe}" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="800" height="600" fill="${paleta.superficie}"/>${desenho(motivo, paleta.arte, sorteio(semente))}</svg>`;
}
