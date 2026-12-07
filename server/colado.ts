import { Worker } from 'node:worker_threads';
import type { Achado } from '../src/core/tipos.ts';
import { ErroUsuario } from './caminhos.ts';
import { INTERROMPIDA } from './pasta.ts';

export interface RevisaoColada {
  achados: Omit<Achado, 'correcao'>[];
  listados: number;
  ocorrencias: number;
  resumidas: number;
}

/**
 * Para os testes: quantas esperam a vez, quantas estão rodando, quantas threads já foram abertas e quantas
 * foram encerradas por Parar.
 */
export const analisesColadas = { naFila: 0, emAndamento: 0, iniciadas: 0, interrompidas: 0 };

let fila: Promise<unknown> = Promise.resolve();

/**
 * Revisa o código colado numa thread à parte. Um código de 6 MB leva centenas de milissegundos num só arquivo,
 * e numa thread só o servidor ficaria parado esse tempo todo. Uma análise por vez, como antes, para a memória
 * não multiplicar. Se a pessoa parar, a análise é encerrada: ela só lê, não grava nada.
 */
export function revisarColado(html: string, nome: string, sinal?: AbortSignal): Promise<RevisaoColada> {
  analisesColadas.naFila++;
  const vez = fila.then(() => {
    analisesColadas.naFila--;
    return emThread(html, nome, sinal);
  });
  fila = vez.catch(() => {});
  return vez;
}

function emThread(html: string, nome: string, sinal?: AbortSignal): Promise<RevisaoColada> {
  return new Promise((ok, falha) => {
    if (sinal?.aborted) return falha(new ErroUsuario(INTERROMPIDA, 499));
    const w = new Worker(new URL('./colado-tarefa.ts', import.meta.url), { workerData: { html, nome } });
    analisesColadas.emAndamento++;
    analisesColadas.iniciadas++;
    let resultado: RevisaoColada | undefined;
    let erro: unknown;
    let parou = false;
    const parar = () => {
      parou = true;
      void w.terminate();
    };
    sinal?.addEventListener('abort', parar, { once: true });
    w.once('message', (r: RevisaoColada) => {
      resultado = r;
    });
    w.once('error', (e) => {
      erro = e;
    });
    // Só termina quando a thread sai: a próxima da fila não começa com esta ainda viva.
    w.once('exit', () => {
      analisesColadas.emAndamento--;
      sinal?.removeEventListener('abort', parar);
      if (parou) {
        analisesColadas.interrompidas++;
        falha(new ErroUsuario(INTERROMPIDA, 499));
      } else if (resultado) ok(resultado);
      else falha(erro ?? new Error('A análise do código colado parou sem resultado.'));
    });
  });
}
