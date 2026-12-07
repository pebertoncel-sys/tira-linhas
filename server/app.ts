import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { limitarTotal, revisarArquivos } from '../src/audit/estatico.ts';
import { analisarBrief } from '../src/core/brief.ts';
import { gerarArquivos } from '../src/core/paginas.ts';
import { conferirProjeto } from '../src/core/projeto.ts';
import type { Projeto } from '../src/core/tipos.ts';
import { caminhoSeguro, ErroUsuario, impressao, RAIZ } from './caminhos.ts';
import { exportarZip } from './exportar.ts';
import { apagarImagensSemUso, guardarImagem, imagensSemUso } from './imagens.ts';
import { abrirPasta, desfazerCorrecao, fazerCorrecao, revisarPasta, type Sessao, verCorrecao } from './pasta.ts';
import { criarServidorPrevia, registrarPrevia, TIPOS } from './previa.ts';
import {
  apagarDaLixeira,
  gravarProjeto,
  lerProjeto,
  listarLixeira,
  listarProjetos,
  moverParaLixeira,
  restaurarDaLixeira,
  tirarDaLixeira,
} from './projetos.ts';

const MAX_CORPO = 6_000_000;

async function corpo(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw new ErroUsuario('Formato não aceito.', 415);
  const partes: Buffer[] = [];
  let total = 0;
  for await (const p of req) {
    total += (p as Buffer).length;
    if (total > MAX_CORPO) throw new ErroUsuario('O conteúdo passa de 6 MB.', 413);
    partes.push(p as Buffer);
  }
  try {
    const x: unknown = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (typeof x === 'object' && x !== null && !Array.isArray(x)) return x as Record<string, unknown>;
  } catch {
    /* cai no erro abaixo */
  }
  throw new ErroUsuario('O conteúdo enviado não é um JSON válido.');
}

const texto = (x: unknown, nome: string): string => {
  if (typeof x !== 'string') throw new ErroUsuario(`Faltou informar: ${nome}.`);
  return x;
};

function projetoDe(x: unknown): Projeto {
  const r = conferirProjeto(x);
  if (!r.ok) throw new ErroUsuario(r.erro, 422);
  return r.projeto;
}

const ouvir = (s: Server, porta: number) =>
  new Promise<number>((ok, falha) => {
    s.once('error', falha);
    s.listen(porta, '127.0.0.1', () => ok((s.address() as AddressInfo).port));
  });

const encerrar = (s: Server) =>
  new Promise<void>((ok) => {
    s.close(() => ok());
    s.closeAllConnections();
  });

const MAX_SESSOES = 20;
/** Memória estimada para todas as sessões de revisão juntas. */
export const ORCAMENTO_SESSOES = 64 * 1024 * 1024;

/** Estimativa barata da memória de uma sessão: textos dos achados e das correções, em UTF-16. */
export function pesoSessao(s: Sessao): number {
  let n = 0;
  for (const a of s.achados) {
    n += 200 + a.titulo.length + a.evidencia.length + a.impacto.length + a.recomendacao.length + a.arquivo.length;
    for (const t of a.correcao?.trocas ?? []) n += t.antes.length + t.depois.length;
  }
  return n * 2;
}

/**
 * Tira sessões até caber no número e no orçamento de memória. Sai a usada há mais tempo, deixando por último as
 * que têm correção feita (o Desfazer da tela depende delas). A sessão `protegida`, a que está em uso, nunca sai.
 */
export function apararSessoes(
  sessoes: Map<string, Sessao>,
  protegida: string,
  max = MAX_SESSOES,
  orcamento = ORCAMENTO_SESSOES,
): void {
  let peso = [...sessoes.values()].reduce((t, s) => t + pesoSessao(s), 0);
  while (sessoes.size > 1 && (sessoes.size > max || peso > orcamento)) {
    const candidatas = [...sessoes.keys()].filter((k) => k !== protegida);
    const sai = candidatas.find((k) => !sessoes.get(k)!.feitas.length) ?? candidatas[0];
    if (!sai) return;
    peso -= pesoSessao(sessoes.get(sai)!);
    sessoes.delete(sai);
  }
}

export interface Aplicacao {
  url: string;
  previa: string;
  fechar: () => Promise<void>;
}

/** Liga a interface e a prévia, só neste computador (127.0.0.1). */
export async function iniciar(porta = 0): Promise<Aplicacao> {
  const token = randomBytes(24).toString('base64url');
  const sessoes = new Map<string, Sessao>();
  let portaApp = 0;
  const origens = () => [`http://127.0.0.1:${portaApp}`, `http://localhost:${portaApp}`];
  const servPrevia = criarServidorPrevia(origens);
  const portaPrevia = await ouvir(servPrevia, porta ? porta + 1 : 0);
  const base = `http://127.0.0.1:${portaPrevia}`;

  /** Achar a sessão também a marca como usada agora: a ordem do Map é a do uso, da mais antiga à mais nova. */
  const sessao = (x: unknown): Sessao => {
    const codigo = texto(x, 'sessão');
    const s = sessoes.get(codigo);
    if (!s) throw new ErroUsuario('A sessão de revisão terminou. Abra a pasta de novo.', 404);
    sessoes.delete(codigo);
    sessoes.set(codigo, s);
    return s;
  };

  /** Guarda a sessão e tira as menos usadas se passar do número ou da memória. */
  const guardarSessao = (codigo: string, s: Sessao) => {
    sessoes.set(codigo, s);
    apararSessoes(sessoes, codigo);
  };

  async function api(req: IncomingMessage, rota: string, sinal: AbortSignal): Promise<unknown> {
    const id = /^projetos\/([a-z0-9-]+)$/.exec(rota)?.[1];
    if (req.method === 'GET' && rota === 'projetos') return listarProjetos();
    if (req.method === 'GET' && rota === 'lixeira') return listarLixeira();
    if (req.method === 'GET' && rota === 'imagens/sem-uso') return imagensSemUso();
    if (req.method === 'GET' && id) return lerProjeto(id);
    if (req.method === 'PUT' && id) return gravarProjeto(id, await corpo(req));
    if (req.method === 'DELETE' && id) return moverParaLixeira(id).then(() => ({ ok: true }));
    if (req.method !== 'POST') throw new ErroUsuario('Rota não encontrada.', 404);
    const c = await corpo(req);
    switch (rota) {
      case 'projetos/restaurar':
        await tirarDaLixeira(texto(c.id, 'projeto'));
        return { ok: true };
      case 'imagens':
        return guardarImagem(texto(c.nome, 'nome do arquivo'), texto(c.dados, 'conteúdo da imagem'));
      case 'imagens/sem-uso/apagar':
        return { apagadas: await apagarImagensSemUso(c.arquivos, c.confirmo) };
      case 'lixeira/restaurar':
        await restaurarDaLixeira(texto(c.item, 'item'));
        return { ok: true };
      case 'lixeira/apagar':
        await apagarDaLixeira(texto(c.item, 'item'), c.confirmo);
        return { ok: true };
      case 'previa': {
        const p = projetoDe(c.projeto);
        if (!p.escolhida || !p.site) throw new ErroUsuario('Escolha uma direção para gerar a prévia.');
        const memoria = gerarArquivos(analisarBrief(p.brief).efetivo, p.escolhida, p.site, p.imagens ?? []);
        const paginas = Object.keys(memoria).filter((k) => k.endsWith('.html'));
        return { base: `${base}/${registrarPrevia({ memoria })}/`, paginas };
      }
      case 'exportar':
        return Buffer.from(await exportarZip(projetoDe(c.projeto)));
      case 'revisar/pasta': {
        const raiz = await abrirPasta(texto(c.pasta, 'pasta'));
        const s: Sessao = { raiz, achados: [], feitas: [] };
        const r = await revisarPasta(s, { sinal });
        const codigo = randomBytes(12).toString('base64url');
        guardarSessao(codigo, s);
        return { sessao: codigo, raiz, base: `${base}/${registrarPrevia({ raiz })}/`, ...r };
      }
      case 'revisar/html': {
        const html = texto(c.html, 'código HTML');
        if (!html.trim()) throw new ErroUsuario('Cole o código da página.');
        const nome = 'pagina-colada.html';
        const arq = { caminho: nome, texto: html, hash: impressao(html) };
        const corte = limitarTotal(
          revisarArquivos([arq], new Set([nome])).filter((a) => a.regra !== 'destino-ausente'),
        );
        const achados = corte.achados.map(({ correcao: _, ...a }) => a);
        return {
          sessao: null,
          raiz: 'Código colado',
          base: `${base}/${registrarPrevia({ memoria: { [nome]: html } })}/`,
          paginas: [nome],
          achados,
          limites: [
            'Arquivos ligados à página (CSS, imagens, scripts) não foram lidos.',
            ...(corte.resumidas
              ? [
                  `Foram listados ${corte.listados} de ${corte.ocorrencias} achados; o resto aparece resumido por regra, no fim da lista.`,
                ]
              : []),
          ],
          git: false,
        };
      }
      case 'revisar/de-novo': {
        const r = await revisarPasta(sessao(c.sessao), { sinal });
        apararSessoes(sessoes, texto(c.sessao, 'sessão'));
        return r;
      }
      case 'correcao/ver':
        return verCorrecao(sessao(c.sessao), texto(c.id, 'correção'), texto(c.texto ?? '', 'texto'));
      case 'correcao/aplicar': {
        if (c.autorizo !== true) throw new ErroUsuario('A correção precisa da sua autorização.', 403);
        const s = sessao(c.sessao);
        const feita = await fazerCorrecao(s, texto(c.id, 'correção'), texto(c.texto ?? '', 'texto'));
        return { feita, revisao: await revisarPasta(s) };
      }
      case 'correcao/desfazer': {
        const s = sessao(c.sessao);
        await desfazerCorrecao(s, texto(c.id, 'correção'));
        return { revisao: await revisarPasta(s) };
      }
      default:
        throw new ErroUsuario('Rota não encontrada.', 404);
    }
  }

  const autorizado = (req: IncomingMessage): boolean => {
    const t = Buffer.from(String(req.headers['x-tira-linhas'] ?? ''));
    const certo = Buffer.from(token);
    const o = req.headers.origin;
    return t.length === certo.length && timingSafeEqual(t, certo) && (!o || origens().includes(o));
  };

  const app = createServer(async (req, res) => {
    const cab = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src ${base}; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`,
    };
    const json = (status: number, x: unknown) => {
      res.writeHead(status, { ...cab, 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(x));
    };
    try {
      if (!origens().includes(`http://${req.headers.host}`)) return json(403, { erro: 'Endereço recusado.' });
      const url = new URL(req.url ?? '/', origens()[0]);
      if (url.pathname.startsWith('/api/')) {
        if (!autorizado(req)) return json(403, { erro: 'Acesso recusado. Recarregue a página.' });
        // Se a pessoa parar (ou fechar a aba), a conexão fecha e a leitura da pasta para no próximo arquivo.
        const controle = new AbortController();
        res.once('close', () => {
          if (!res.writableFinished) controle.abort();
        });
        const r = await api(req, url.pathname.slice(5), controle.signal);
        if (controle.signal.aborted) return;
        if (Buffer.isBuffer(r)) {
          res.writeHead(200, { ...cab, 'Content-Type': 'application/zip' });
          return res.end(r);
        }
        return json(200, r);
      }
      const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      const arq = await caminhoSeguro(path.join(RAIZ, 'dist'), rel);
      let dados: Buffer | string = await readFile(arq);
      if (rel === 'index.html')
        dados = dados.toString('utf8').replace('__TL_TOKEN__', token).replace('__TL_PREVIA__', base);
      res.writeHead(200, { ...cab, 'Content-Type': TIPOS[path.extname(arq)] ?? 'application/octet-stream' });
      return res.end(dados);
    } catch (e) {
      if (res.destroyed) return;
      if (e instanceof ErroUsuario) return json(e.status, { erro: e.message });
      if (e instanceof URIError) return json(400, { erro: 'Endereço inválido.' });
      console.error(e);
      const cod = (e as NodeJS.ErrnoException).code ?? '';
      const permissao = ['EACCES', 'EPERM', 'EBUSY'].includes(cod);
      return json(500, {
        erro: permissao
          ? 'Sem permissão para gravar, ou o arquivo está em uso.'
          : 'Algo falhou no servidor local. Veja o terminal.',
      });
    }
  });
  try {
    portaApp = await ouvir(app, porta);
  } catch (e) {
    await encerrar(servPrevia);
    throw e;
  }
  return {
    url: `http://127.0.0.1:${portaApp}/`,
    previa: base,
    fechar: async () => {
      await Promise.all([encerrar(app), encerrar(servPrevia)]);
    },
  };
}
