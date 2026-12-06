import { strToU8, zipSync } from 'fflate';
import { analisarBrief } from '../src/core/brief.ts';
import { documentoEntrega } from '../src/core/entrega.ts';
import { acharPar, FONTES, fontesDoPar } from '../src/core/fontes.ts';
import { creditosDasImagens, imagemUsada } from '../src/core/imagens.ts';
import { gerarArquivos } from '../src/core/paginas.ts';
import type { Projeto } from '../src/core/tipos.ts';
import { ErroUsuario } from './caminhos.ts';
import { lerImagem } from './imagens.ts';
import { lerFonte } from './previa.ts';

export async function exportarZip(p: Projeto): Promise<Uint8Array> {
  if (!p.escolhida || !p.site) throw new ErroUsuario('Escolha uma direção antes de exportar.');
  const arquivos: Record<string, Uint8Array> = {};
  const gerados = gerarArquivos(analisarBrief(p.brief).efetivo, p.escolhida, p.site, p.imagens ?? []);
  for (const [nome, texto] of Object.entries(gerados)) arquivos[nome] = strToU8(texto);
  for (const id of fontesDoPar(acharPar(p.escolhida.tipo))) {
    const f = FONTES[id];
    try {
      arquivos[`fontes/${f.arquivo}`] = new Uint8Array(await lerFonte(f.pacote, `files/${f.arquivo}`));
      arquivos[`fontes/LICENCA-${id}.txt`] = new Uint8Array(await lerFonte(f.pacote, 'LICENSE'));
    } catch {
      throw new ErroUsuario(`A fonte ${f.familia} não foi encontrada. Rode npm install e tente de novo.`, 500);
    }
  }
  const usadas = (p.imagens ?? []).filter(imagemUsada);
  for (const i of usadas) arquivos[`imagens/${i.arquivo}`] = new Uint8Array(await lerImagem(i.arquivo));
  if (usadas.length) arquivos['CREDITOS-IMAGENS.md'] = strToU8(creditosDasImagens(usadas));
  arquivos['ENTREGA.md'] = strToU8(documentoEntrega(p.brief, p.escolhida, p.site));
  arquivos['projeto-tira-linhas.json'] = strToU8(JSON.stringify(p, null, 2));
  return zipSync(arquivos, { level: 6 });
}
