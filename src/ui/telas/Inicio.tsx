import { useEffect, useState } from 'preact/hooks';
import { conferirProjeto, novoProjeto } from '../../core/projeto.ts';
import type { Projeto } from '../../core/tipos.ts';
import { api } from '../api.ts';
import { Aviso } from '../comum.tsx';
import { agora, novoId } from '../estado.ts';
import { anunciar } from '../foco.ts';

export function Inicio({ abrir, revisar }: { abrir: (p: Projeto) => void; revisar: () => void }) {
  const [lista, setLista] = useState<{ id: string; nome: string; atualizadoEm: string }[] | null>(null);
  const [erro, setErro] = useState('');
  const [removido, setRemovido] = useState<{ id: string; nome: string } | null>(null);
  const carregar = () => api.listar().then(setLista, (e: Error) => setErro(e.message));
  useEffect(() => {
    void carregar();
  }, []);
  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = conferirProjeto(JSON.parse(await f.text()));
      if (!r.ok) throw new Error(r.erro);
      abrir({ ...r.projeto, id: novoId(), revisao: 0 });
    } catch (e) {
      setErro(e instanceof SyntaxError ? 'O arquivo não é um projeto do Tira-linhas.' : (e as Error).message);
    }
  };
  return (
    <div class="inicio">
      <div class="abertura">
        <svg viewBox="0 0 600 250" class="tracos" aria-hidden="true" focusable="false">
          <path d="M420 18H600" stroke-width="1" />
          <path d="M340 44H600" stroke-width="2" />
          <path d="M260 76H600" stroke-width="5" />
          <path d="M170 116H600" stroke-width="11" />
          <path d="M90 170H600" stroke-width="22" />
          <path d="M20 222H600" stroke-width="34" class="azul" />
        </svg>
        <div>
          <h1>Do briefing ao site, traço por traço</h1>
          <p class="guia">
            Compare direções visuais, monte um protótipo navegável e revise sites. Tudo fica neste computador.
          </p>
          <div class="acoes">
            <button type="button" class="forte" onClick={() => abrir(novoProjeto(novoId(), agora()))}>
              Novo projeto
            </button>
            <button type="button" onClick={revisar}>
              Revisar um site existente
            </button>
            <label class="botao-arquivo">
              Abrir arquivo
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void importar(e.currentTarget.files?.[0])}
              />
            </label>
          </div>
        </div>
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {removido && (
        <Aviso>
          “{removido.nome}” foi para a lixeira. Nada foi apagado.
          <div class="acoes">
            <button
              type="button"
              onClick={() =>
                api.tirarDaLixeira(removido.id).then(
                  () => {
                    setRemovido(null);
                    anunciar('Projeto recuperado.');
                    void carregar();
                  },
                  (e: Error) => setErro(e.message),
                )
              }
            >
              Desfazer
            </button>
          </div>
        </Aviso>
      )}
      <h2>Projetos</h2>
      {!lista && !erro && <p>Carregando…</p>}
      {lista && !lista.length && <p>Nenhum projeto ainda. Comece com “Novo projeto”.</p>}
      <ul class="projetos">
        {lista?.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              class="projeto"
              onClick={() => api.ler(p.id).then(abrir, (e: Error) => setErro(e.message))}
            >
              <strong>{p.nome}</strong>
              <span class="ajuda">{p.atualizadoEm ? new Date(p.atualizadoEm).toLocaleString('pt-BR') : ''}</span>
            </button>
            <button
              type="button"
              class="leve"
              aria-label={`Mover ${p.nome} para a lixeira`}
              onClick={() =>
                api.lixeira(p.id).then(
                  () => {
                    setRemovido(p);
                    anunciar('Projeto movido para a lixeira. O botão Desfazer está acima da lista.');
                    void carregar();
                  },
                  (e: Error) => setErro(e.message),
                )
              }
            >
              Mover para a lixeira
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
