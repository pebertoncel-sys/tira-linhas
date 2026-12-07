import { useEffect, useRef, useState } from 'preact/hooks';
import { conferirProjeto, novoProjeto } from '../../core/projeto.ts';
import type { Projeto } from '../../core/tipos.ts';
import { api, type NaLixeira } from '../api.ts';
import { Aviso, Janela } from '../comum.tsx';
import { agora, novoId } from '../estado.ts';
import { anunciar } from '../foco.ts';

export function Inicio({ abrir, revisar }: { abrir: (p: Projeto) => void; revisar: () => void }) {
  const [lista, setLista] = useState<{ id: string; nome: string; atualizadoEm: string }[] | null>(null);
  const [erro, setErro] = useState('');
  const [removido, setRemovido] = useState<{ id: string; nome: string } | null>(null);
  const [lixeira, setLixeira] = useState<NaLixeira[] | null>(null);
  const carregar = () =>
    Promise.all([
      api.listar().then(setLista, (e: Error) => setErro(e.message)),
      api.verLixeira().then(setLixeira, (e: Error) => setErro(e.message)),
    ]);
  useEffect(() => {
    void carregar();
  }, []);
  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = conferirProjeto(JSON.parse(await f.text()));
      if (!r.ok) throw new Error(r.erro);
      // Grava antes de abrir: sem isso o projeto aparecia como “Salvo” e sumia ao voltar à lista.
      abrir(await api.gravar({ ...r.projeto, id: novoId(), revisao: 0 }));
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
          <h1>Do pedido ao site, traço por traço</h1>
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
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0];
                  // Limpa para que o mesmo arquivo, corrigido, possa ser escolhido de novo.
                  e.currentTarget.value = '';
                  void importar(f);
                }}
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
              aria-label={`Mover para a lixeira: ${p.nome}`}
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
      {lixeira && <Lixeira itens={lixeira} carregar={carregar} erro={setErro} />}
      <ImagensSemUso erro={setErro} />
    </div>
  );
}

const data = (iso: string) => new Date(iso).toLocaleString('pt-BR');

/** Projetos excluídos: restaurar ou apagar de vez, este com confirmação. */
function Lixeira(p: { itens: NaLixeira[]; carregar: () => Promise<unknown>; erro: (m: string) => void }) {
  const [apagando, setApagando] = useState<NaLixeira | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  // O item some da lista; o foco vai para o título da lixeira, que sempre existe.
  const depois = (aviso: string) =>
    p.carregar().then(() => {
      titulo.current?.focus();
      anunciar(aviso);
    });
  return (
    <section class="lixeira" aria-labelledby="titulo-lixeira">
      <h2 id="titulo-lixeira" ref={titulo} tabIndex={-1}>
        Lixeira
      </h2>
      {!p.itens.length && <p>A lixeira está vazia.</p>}
      {p.itens.length > 0 && (
        <details>
          <summary>
            Ver {p.itens.length === 1 ? '1 projeto excluído' : `${p.itens.length} projetos excluídos`}
          </summary>
          <ul class="projetos">
            {p.itens.map((x) => (
              <li key={x.item}>
                <span class="projeto">
                  <strong>{x.nome}</strong>
                  <span class="ajuda">Excluído em {data(x.excluidoEm)}</span>
                </span>
                <button
                  type="button"
                  class="leve"
                  aria-label={`Restaurar ${x.nome}, excluído em ${data(x.excluidoEm)}`}
                  onClick={() =>
                    api.restaurarItem(x.item).then(
                      () => void depois(`“${x.nome}” voltou para a lista de projetos.`),
                      (e: Error) => p.erro(e.message),
                    )
                  }
                >
                  Restaurar
                </button>
                <button
                  type="button"
                  class="leve"
                  aria-label={`Apagar de vez ${x.nome}, excluído em ${data(x.excluidoEm)}`}
                  onClick={() => setApagando(x)}
                >
                  Apagar de vez
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {apagando && (
        <Janela titulo={`Apagar “${apagando.nome}” de vez?`} fechar={() => setApagando(null)}>
          <p>
            O arquivo sai deste computador e não pode ser recuperado pelo Tira-linhas. Excluído em{' '}
            {data(apagando.excluidoEm)}.
          </p>
          <div class="acoes">
            <button
              type="button"
              class="perigo"
              onClick={() =>
                api.apagarDeVez(apagando.item).then(
                  () => {
                    setApagando(null);
                    void depois(`“${apagando.nome}” foi apagado de vez.`);
                  },
                  (e: Error) => {
                    setApagando(null);
                    p.erro(e.message);
                  },
                )
              }
            >
              Apagar de vez
            </button>
            <button type="button" onClick={() => setApagando(null)}>
              Cancelar
            </button>
          </div>
        </Janela>
      )}
    </section>
  );
}

const mb = (b: number) => `${(b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;

/**
 * Imagens que nenhum projeto, versão ou lixeira usa. Primeiro só lista, com tamanho; apagar pede confirmação.
 * Imagens enviadas nas últimas 24 horas não aparecem: podem estar num projeto aberto ainda não salvo.
 */
function ImagensSemUso({ erro }: { erro: (m: string) => void }) {
  const [achadas, setAchadas] = useState<{ itens: { arquivo: string; bytes: number }[]; total: number } | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const procurar = () => api.imagensSemUso().then(setAchadas, (e: Error) => erro(e.message));
  return (
    <section class="lixeira" aria-labelledby="titulo-imagens-sem-uso">
      <h2 id="titulo-imagens-sem-uso" ref={titulo} tabIndex={-1}>
        Imagens sem uso
      </h2>
      <p class="ajuda">
        Remover uma imagem de um projeto não apaga o arquivo, para o Desfazer funcionar. Aqui você vê os arquivos que
        nenhum projeto, versão ou item da lixeira usa.
      </p>
      {!achadas && (
        <button type="button" class="leve" onClick={() => void procurar()}>
          Procurar imagens sem uso
        </button>
      )}
      {achadas && !achadas.itens.length && <p>Nenhuma imagem sem uso.</p>}
      {achadas && achadas.itens.length > 0 && (
        <>
          <details>
            <summary>
              {achadas.itens.length} imagem(ns) sem uso, {mb(achadas.total)}
            </summary>
            <ul>
              {achadas.itens.map((i) => (
                <li key={i.arquivo}>
                  {i.arquivo} ({mb(i.bytes)})
                </li>
              ))}
            </ul>
          </details>
          <button type="button" class="leve" onClick={() => setConfirmando(true)}>
            Apagar imagens sem uso
          </button>
        </>
      )}
      {confirmando && achadas && (
        <Janela titulo={`Apagar ${achadas.itens.length} imagem(ns) sem uso?`} fechar={() => setConfirmando(false)}>
          <p>
            Os arquivos ({mb(achadas.total)}) saem deste computador e não podem ser recuperados pelo Tira-linhas. Antes
            de apagar, a lista é conferida de novo: imagem que voltou a ser usada fica.
          </p>
          <div class="acoes">
            <button
              type="button"
              class="perigo"
              onClick={() =>
                api.apagarImagensSemUso(achadas.itens.map((i) => i.arquivo)).then(
                  (r) => {
                    setConfirmando(false);
                    void procurar().then(() => {
                      titulo.current?.focus();
                      anunciar(`${r.apagadas.length} imagem(ns) apagada(s).`);
                    });
                  },
                  (e: Error) => {
                    setConfirmando(false);
                    erro(e.message);
                  },
                )
              }
            >
              Apagar de vez
            </button>
            <button type="button" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </div>
        </Janela>
      )}
    </section>
  );
}
