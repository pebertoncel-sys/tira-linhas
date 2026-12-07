import { useState } from 'preact/hooks';
import { analisarBrief } from '../../core/brief.ts';
import { documentoEntrega } from '../../core/entrega.ts';
import { acharPar } from '../../core/fontes.ts';
import { imagemUsada } from '../../core/imagens.ts';
import { medirPaleta } from '../../core/paleta.ts';
import { tokensCss, tokensJson } from '../../core/tokens.ts';
import { api } from '../api.ts';
import { baixar, nomeArquivo } from '../baixar.ts';
import { Aviso, Rolavel } from '../comum.tsx';
import type { Estado } from '../estado.ts';

export function Entrega({ e, ir }: { e: Estado; ir: (t: 'direcoes') => void }) {
  const p = e.projeto;
  const [estado, setEstado] = useState<'parado' | 'gerando' | 'pronto'>('parado');
  const [erro, setErro] = useState('');
  const a = analisarBrief(p.brief);
  const salvarProjeto = () =>
    baixar(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), `${nomeArquivo(p.nome)}.json`);
  if (!p.escolhida || !p.site)
    return (
      <div class="folha">
        <h1>Entrega</h1>
        <p>Escolha uma direção para poder exportar o site.</p>
        <div class="acoes">
          <button type="button" class="forte" onClick={() => ir('direcoes')}>
            Ver direções
          </button>
          <button type="button" onClick={salvarProjeto}>
            Baixar projeto (.json)
          </button>
        </div>
      </div>
    );
  const d = p.escolhida;
  const exportar = async () => {
    setEstado('gerando');
    setErro('');
    try {
      const z = await api.exportar(p);
      if (z.size < 100) throw new Error('O arquivo gerado veio vazio.');
      baixar(z, `${nomeArquivo(p.nome)}.zip`);
      setEstado('pronto');
    } catch (x) {
      setErro((x as Error).message);
      setEstado('parado');
    }
  };
  return (
    <div class="folha larga">
      <h1>Entrega</h1>
      <p class="guia">O arquivo ZIP tem o site em HTML, CSS e JavaScript, as fontes, as cores e medidas e um guia.</p>
      <div class="acoes">
        <button type="button" class="forte" disabled={estado === 'gerando'} onClick={() => void exportar()}>
          {estado === 'gerando' ? 'Gerando…' : 'Baixar site (.zip)'}
        </button>
        <button type="button" onClick={salvarProjeto}>
          Baixar projeto (.json)
        </button>
        <button
          type="button"
          onClick={() =>
            baixar(
              new Blob([documentoEntrega(p.brief, d, p.site as NonNullable<typeof p.site>)], { type: 'text/markdown' }),
              'ENTREGA.md',
            )
          }
        >
          Baixar guia (.md)
        </button>
        <button
          type="button"
          onClick={() => baixar(new Blob([tokensJson(d)], { type: 'application/json' }), 'tokens.json')}
        >
          Baixar cores e medidas (.json)
        </button>
      </div>
      <p role="status">{estado === 'pronto' ? 'Arquivo gerado. Veja a pasta de downloads.' : ''}</p>
      {erro && (
        <Aviso tipo="erro">
          <strong>A exportação falhou.</strong> {erro} O projeto continua salvo. Você pode tentar de novo ou baixar o
          projeto em .json.
        </Aviso>
      )}
      <Aviso tipo="atencao">
        <strong>Antes de publicar</strong>
        <ul>
          {a.materiais.map((m) => (
            <li key={m}>{m}</li>
          ))}
          {(p.imagens ?? [])
            .filter(imagemUsada)
            .map((i) =>
              i.licenca.trim() ? null : <li key={i.id}>A imagem “{i.nome}” está sem licença informada.</li>,
            )}
          <li>O formulário do protótipo não envia nada.</li>
          <li>Teste com teclado, leitor de tela e pessoas.</li>
        </ul>
      </Aviso>
      <h2>Sistema visual</h2>
      <p>
        {d.nome}. Letras: {acharPar(d.tipo).nome}.
      </p>
      <Rolavel rotulo="Tabela">
        <table>
          <thead>
            <tr>
              <th scope="col">Par de cores</th>
              <th scope="col">Contraste</th>
              <th scope="col">Mínimo</th>
            </tr>
          </thead>
          <tbody>
            {medirPaleta(d.paleta).map((m) => (
              <tr key={m.par}>
                <th scope="row">{m.par}</th>
                <td>{m.valor.toFixed(2)}</td>
                <td>{m.minimo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Rolavel>
      <details>
        <summary>Ver cores e medidas em CSS</summary>
        <pre>{tokensCss(d)}</pre>
      </details>
    </div>
  );
}
