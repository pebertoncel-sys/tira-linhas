import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { FONTES } from '../src/core/fontes.ts';
import { caminhoSeguro, ErroUsuario, RAIZ } from './caminhos.ts';
import { lerImagem } from './imagens.ts';

export const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
};

/** Na prévia do protótipo, imagens/… vem da pasta de imagens guardadas. */
type Origem = { memoria: Record<string, string> } | { raiz: string };
/** A ordem do Map é a do uso: a primeira é a usada há mais tempo. */
const vivas = new Map<string, { origem: Origem; peso: number }>();

export const MAX_PREVIAS = 40;
/**
 * Memória estimada para todas as prévias juntas. Um site gerado fica entre 0,1 e 0,25 MB estimados; um código
 * colado de 6 MB (o maior que a API aceita), perto de 12 MB. Cabem dois desses, ou as 40 prévias de sites gerados.
 */
export const ORCAMENTO_PREVIAS = 32 * 1024 * 1024;

/**
 * Estimativa, não medição: 2 bytes por caractere (o máximo de uma string no V8) nos nomes e textos guardados, mais
 * um tanto fixo por arquivo e por prévia. Prévia de pasta guarda só o caminho; os arquivos são lidos a cada pedido.
 */
export function pesoPrevia(o: Origem): number {
  if ('raiz' in o) return 200 + o.raiz.length * 2;
  let n = 200;
  for (const [nome, texto] of Object.entries(o.memoria)) n += 64 + (nome.length + texto.length) * 2;
  return n;
}

/** Quantas prévias estão guardadas e quanto pesam, pela mesma estimativa. */
export function previasVivas(): { quantidade: number; bytes: number } {
  let bytes = 0;
  for (const v of vivas.values()) bytes += v.peso;
  return { quantidade: vivas.size, bytes };
}

/**
 * Registra um site para ser mostrado. O endereço tem um código que não dá para adivinhar. Tira as prévias usadas há
 * mais tempo até caber no número e no orçamento; a que acabou de entrar nunca sai. Maior que o orçamento sozinha:
 * é recusada antes de ter endereço.
 */
export function registrarPrevia(o: Origem, orcamento = ORCAMENTO_PREVIAS, max = MAX_PREVIAS): string {
  const peso = pesoPrevia(o);
  if (peso > orcamento)
    throw new ErroUsuario(
      `Este conteúdo é grande demais para a prévia (cerca de ${Math.ceil(peso / 1024 / 1024)} MB; o limite é ${Math.floor(orcamento / 1024 / 1024)} MB). Divida a página em partes menores.`,
      413,
    );
  const codigo = randomBytes(18).toString('base64url');
  vivas.set(codigo, { origem: o, peso });
  // O total é somado de novo a cada volta (no máximo 40 prévias): não há contador que possa sair do certo.
  while (vivas.size > max || previasVivas().bytes > orcamento) vivas.delete(vivas.keys().next().value as string);
  return codigo;
}

export const lerFonte = (pacote: string, arquivo: string) =>
  readFile(path.join(RAIZ, 'node_modules', ...pacote.split('/'), ...arquivo.split('/')));

async function ler(o: Origem, rel: string): Promise<Buffer> {
  if ('raiz' in o) return readFile(await caminhoSeguro(o.raiz, rel));
  if (Object.hasOwn(o.memoria, rel)) return Buffer.from(o.memoria[rel] as string);
  if (rel.startsWith('imagens/')) return lerImagem(rel.slice('imagens/'.length));
  const f = Object.values(FONTES).find((x) => rel === `fontes/${x.arquivo}`);
  if (f) return lerFonte(f.pacote, `files/${f.arquivo}`);
  throw new ErroUsuario('Arquivo não encontrado.', 404);
}

function comMedidor(html: string, codigo: string, medir: boolean): string {
  const s = `${medir ? `<script src="/${codigo}/__tl/axe.js"></script>` : ''}<script src="/${codigo}/__tl/medidor.js"></script>`;
  const m = /<head(\s[^>]*)?>/i.exec(html) ?? /<html(\s[^>]*)?>/i.exec(html) ?? /<!doctype[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + s + html.slice(m.index + m[0].length) : s + html;
}

/**
 * Servidor da prévia, em outra porta. Para o navegador é outra origem:
 * o site revisado não alcança a interface nem a API do Tira-linhas.
 */
export function criarServidorPrevia(origemApp: () => string[]): Server {
  return createServer(async (req, res) => {
    const host = req.headers.host ?? '';
    const cab = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': `default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors ${origemApp().join(' ')}`,
    };
    const fim = (status: number, texto: string) => {
      res.writeHead(status, { ...cab, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(texto);
    };
    try {
      if (!/^127\.0\.0\.1:\d+$/.test(host)) return fim(403, 'Endereço recusado.');
      if (req.method !== 'GET' && req.method !== 'HEAD') return fim(405, 'A prévia só mostra páginas.');
      const url = new URL(req.url ?? '/', `http://${host}`);
      const [, codigo = '', ...resto] = decodeURIComponent(url.pathname).split('/');
      const viva = vivas.get(codigo);
      if (!viva) return fim(404, 'Esta prévia não existe mais. Gere de novo.');
      // Quem está em uso vai para o fim da fila de descarte. Isto acontece antes de qualquer espera: se a prévia sair
      // enquanto o arquivo é lido, este pedido termina com o que já tem, e ela não volta para a lista.
      vivas.delete(codigo);
      vivas.set(codigo, viva);
      const o = viva.origem;
      let rel = resto.join('/');
      if (rel === '__tl/axe.js' || rel === '__tl/medidor.js') {
        const arq = rel.endsWith('axe.js') ? 'node_modules/axe-core/axe.min.js' : 'server/probe.js';
        res.writeHead(200, { ...cab, 'Content-Type': TIPOS['.js'] as string });
        return res.end(await readFile(path.join(RAIZ, arq)));
      }
      if (rel === '' || rel.endsWith('/')) rel += 'index.html';
      const corpo = await ler(o, rel);
      const ext = path.extname(rel).toLowerCase();
      // SVG aberto direto (nova aba) vira documento: sem script e sem buscar nada, nem na prévia.
      const svg =
        ext === '.svg' ? { 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'" } : {};
      res.writeHead(200, { ...cab, ...svg, 'Content-Type': TIPOS[ext] ?? 'application/octet-stream' });
      if (ext === '.html' || ext === '.htm')
        return res.end(comMedidor(corpo.toString('utf8'), codigo, url.searchParams.get('__tl') === 'medir'));
      return res.end(corpo);
    } catch (e) {
      const cod = (e as NodeJS.ErrnoException).code;
      const status = e instanceof ErroUsuario ? e.status : e instanceof URIError ? 400 : cod === 'EISDIR' ? 404 : 500;
      return fim(status, e instanceof ErroUsuario ? e.message : 'Não foi possível abrir este arquivo.');
    }
  });
}
