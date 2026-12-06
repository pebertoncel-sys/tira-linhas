import type { Imagem } from './tipos.ts';

export type TipoImagem = Imagem['tipo'];

export const TIPOS_IMAGEM: Record<TipoImagem, { extensoes: string[]; mime: string }> = {
  png: { extensoes: ['.png'], mime: 'image/png' },
  jpg: { extensoes: ['.jpg', '.jpeg'], mime: 'image/jpeg' },
  webp: { extensoes: ['.webp'], mime: 'image/webp' },
  svg: { extensoes: ['.svg'], mime: 'image/svg+xml' },
};

/** 4 MB: cabe no limite de 6 MB do envio, já em base64. */
export const MAX_IMAGEM = 4 * 1024 * 1024;
export const MAX_IMAGENS = 24;

const comeca = (b: Uint8Array, assinatura: number[], desde = 0) => assinatura.every((x, i) => b[desde + i] === x);

/** Tipo pelo conteúdo, não pelo nome. */
export function tipoPeloConteudo(b: Uint8Array): TipoImagem | null {
  if (comeca(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (comeca(b, [0xff, 0xd8, 0xff])) return 'jpg';
  if (comeca(b, [0x52, 0x49, 0x46, 0x46]) && comeca(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  const inicio = new TextDecoder('utf-8', { fatal: false })
    .decode(b.subarray(0, 4096))
    .replace(/^﻿/, '')
    .trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(inicio)) return 'svg';
  return null;
}

/**
 * O SVG é recusado, e não limpo, se tiver algo que rode código ou busque fora:
 * script, eventos (onload=…), javascript:, foreignObject, iframe, DOCTYPE/ENTITY,
 * ou link que não aponte para dentro do próprio arquivo.
 */
export function problemaNoSvg(texto: string): string | null {
  const t = texto.replace(/<!--[\s\S]*?-->/g, '');
  if (/<script[\s>/]/i.test(t)) return 'O SVG tem script.';
  if (/\son[a-z]+\s*=/i.test(t)) return 'O SVG tem ação ligada a evento (on…=).';
  if (/javascript\s*:/i.test(t)) return 'O SVG tem endereço javascript:.';
  if (/<(foreignObject|iframe|embed|object|audio|video)[\s>/]/i.test(t)) return 'O SVG embute outro conteúdo.';
  if (/<!(DOCTYPE|ENTITY)/i.test(t)) return 'O SVG tem DOCTYPE ou ENTITY.';
  for (const m of t.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi))
    if (!(m[1] ?? '').trim().startsWith('#')) return 'O SVG aponta para fora do próprio arquivo.';
  if (/url\(\s*(?!["']?#)/i.test(t)) return 'O SVG carrega algo de fora em url(…).';
  if (/@import/i.test(t)) return 'O SVG importa estilo de fora.';
  return null;
}

const extensao = (nome: string) => /\.[a-z0-9]+$/i.exec(nome)?.[0].toLowerCase() ?? '';

/** Confere o arquivo enviado: extensão e conteúdo precisam combinar. */
export function conferirImagem(
  nome: string,
  b: Uint8Array,
): { ok: true; tipo: TipoImagem } | { ok: false; erro: string } {
  const falha = (erro: string) => ({ ok: false as const, erro });
  if (!b.length) return falha('O arquivo está vazio.');
  if (b.length > MAX_IMAGEM) return falha('A imagem passa de 4 MB. Reduza e tente de novo.');
  const ext = extensao(nome);
  const pelaExtensao = (Object.keys(TIPOS_IMAGEM) as TipoImagem[]).find((t) => TIPOS_IMAGEM[t].extensoes.includes(ext));
  if (!pelaExtensao) return falha('Use JPG, PNG, WebP ou SVG.');
  const tipo = tipoPeloConteudo(b);
  if (!tipo) return falha(`O arquivo diz ser ${ext} mas o conteúdo não é uma imagem conhecida.`);
  if (tipo !== pelaExtensao) return falha(`O arquivo diz ser ${ext} mas o conteúdo é ${tipo.toUpperCase()}.`);
  if (tipo === 'svg') {
    const problema = problemaNoSvg(new TextDecoder().decode(b));
    if (problema) return falha(`${problema} Por segurança, este SVG não foi aceito.`);
  }
  return { ok: true, tipo };
}

/** Nome do arquivo guardado: o resumo do conteúdo, para não repetir nem colidir. */
export const nomeGuardado = (resumo: string, tipo: TipoImagem) => `${resumo}.${tipo}`;
export const NOME_GUARDADO = /^[a-f0-9]{32}\.(png|jpg|webp|svg)$/;

/** Lugares do protótipo onde uma imagem pode entrar no lugar do desenho. */
export function lugaresDeImagem(ofertas: number): [string, string][] {
  return [
    ['abertura', 'Abertura'],
    ['sobre', 'Sobre'],
    ...Array.from({ length: ofertas }, (_, k): [string, string] => [`oferta-${k + 1}`, `Oferta ${k + 1}`]),
  ];
}

/** Só entra no site a imagem com texto alternativo, ou marcada como decorativa. */
export const imagemPronta = (i: Imagem) => i.decorativa || i.alt.trim().length > 0;
export const imagemUsada = (i: Imagem) => imagemPronta(i) && i.lugar !== 'nenhum';

export function avisosDaImagem(i: Imagem): string[] {
  const r: string[] = [];
  if (!imagemPronta(i))
    r.push('Falta o texto alternativo. Sem ele a imagem não entra no site. Se for só enfeite, marque como decorativa.');
  if (!i.licenca.trim()) r.push('A licença está em branco. Confirme que você pode usar esta imagem antes de publicar.');
  return r;
}

/** Arquivo de créditos que vai no ZIP. */
export function creditosDasImagens(imagens: Imagem[]): string {
  const usadas = imagens.filter(imagemUsada);
  const linhas = usadas.map((i) => {
    const desc = i.decorativa ? 'decorativa (alt vazio)' : `alt: “${i.alt.trim()}”`;
    const lic = i.licenca.trim() || 'NÃO INFORMADA: confirme antes de publicar';
    return `- \`imagens/${i.arquivo}\` (original: ${i.nome}), ${desc}. Licença: ${lic}.`;
  });
  return `# Créditos das imagens

Imagens enviadas pela pessoa que fez o projeto. O Tira-linhas não confere licenças.

${linhas.length ? linhas.join('\n') : 'Nenhuma imagem própria foi usada.'}
`;
}

export function imagemOk(x: unknown): x is Imagem {
  if (typeof x !== 'object' || x === null) return false;
  const i = x as Record<string, unknown>;
  return (
    typeof i.id === 'string' &&
    /^[a-z0-9-]{4,64}$/.test(i.id) &&
    typeof i.arquivo === 'string' &&
    NOME_GUARDADO.test(i.arquivo) &&
    typeof i.tipo === 'string' &&
    Object.hasOwn(TIPOS_IMAGEM, i.tipo) &&
    i.arquivo.endsWith(`.${i.tipo}`) &&
    typeof i.nome === 'string' &&
    typeof i.alt === 'string' &&
    typeof i.decorativa === 'boolean' &&
    typeof i.licenca === 'string' &&
    typeof i.lugar === 'string' &&
    /^(abertura|sobre|oferta-\d{1,2}|nenhum)$/.test(i.lugar)
  );
}
