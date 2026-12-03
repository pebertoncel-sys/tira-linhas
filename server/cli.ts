import { resolve } from 'node:path';
import { relatorioMarkdown } from '../src/audit/navegador.ts';
import { abrirPasta, revisarPasta } from './pasta.ts';

const pasta = process.argv[2];
if (!pasta) {
  console.error('Uso: npm run audit -- "C:/caminho/do/site"');
  process.exitCode = 2;
} else
  try {
    const raiz = await abrirPasta(resolve(pasta));
    const r = await revisarPasta({ raiz, achados: [], feitas: [] });
    const limites = [...r.limites, 'Só o código foi lido. Nada foi medido no navegador.'];
    console.log(relatorioMarkdown(r.achados, raiz, limites, new Date().toISOString().slice(0, 10)));
    if (r.achados.some((a) => a.prioridade === 'imprescindivel' && a.situacao === 'confirmado')) process.exitCode = 1;
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 2;
  }
