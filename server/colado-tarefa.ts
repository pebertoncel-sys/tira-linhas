// Roda numa thread à parte (server/colado.ts): a mesma análise de antes, sem ocupar o servidor.
import { parentPort, workerData } from 'node:worker_threads';
import { limitarTotal, revisarArquivos } from '../src/audit/estatico.ts';
import { impressao } from './caminhos.ts';

const { html, nome } = workerData as { html: string; nome: string };
const corte = limitarTotal(
  revisarArquivos([{ caminho: nome, texto: html, hash: impressao(html) }], new Set([nome])).filter(
    (a) => a.regra !== 'destino-ausente',
  ),
);
// Código colado não vira arquivo: a correção não vai junto.
parentPort?.postMessage({ ...corte, achados: corte.achados.map(({ correcao: _, ...a }) => a) });
