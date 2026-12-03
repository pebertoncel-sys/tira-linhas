import { Component, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Projeto } from '../core/tipos.ts';
import { baixar, nomeArquivo } from './baixar.ts';
import { Aviso } from './comum.tsx';
import { type Estado, useProjeto } from './estado.ts';
import { anunciar } from './foco.ts';
import { Briefing } from './telas/Briefing.tsx';
import { Direcoes } from './telas/Direcoes.tsx';
import { Entrega } from './telas/Entrega.tsx';
import { Inicio } from './telas/Inicio.tsx';
import { Prototipo } from './telas/Prototipo.tsx';
import { Revisao } from './telas/Revisao.tsx';

type Tela = 'briefing' | 'direcoes' | 'prototipo' | 'revisao' | 'entrega';
const TELAS: [Tela, string][] = [
  ['briefing', 'Briefing'],
  ['direcoes', 'Direções'],
  ['prototipo', 'Protótipo'],
  ['revisao', 'Revisão'],
  ['entrega', 'Entrega'],
];

/** Se uma tela falhar, a pessoa ainda consegue baixar o projeto. */
class Protecao extends Component<{ projeto: Projeto | null; children: ComponentChildren }, { erro: string }> {
  override state = { erro: '' };
  override componentDidCatch(e: unknown) {
    this.setState({ erro: e instanceof Error ? e.message : String(e) });
  }
  override render() {
    if (!this.state.erro) return this.props.children;
    const { projeto } = this.props;
    return (
      <div class="folha">
        <Aviso tipo="erro">
          <strong>Esta tela parou de funcionar.</strong> Detalhe: {this.state.erro}
        </Aviso>
        <div class="acoes">
          <button type="button" class="forte" onClick={() => this.setState({ erro: '' })}>
            Tentar de novo
          </button>
          {projeto && (
            <button
              type="button"
              onClick={() => baixar(new Blob([JSON.stringify(projeto, null, 2)]), `${nomeArquivo(projeto.nome)}.json`)}
            >
              Baixar projeto
            </button>
          )}
        </div>
      </div>
    );
  }
}

function Topo(p: { children?: ComponentChildren; inicio: () => void }) {
  return (
    <header class="topo">
      <button type="button" class="marca" onClick={p.inicio} aria-label="Tira-linhas, ir para o início">
        <svg viewBox="0 0 44 28" aria-hidden="true" focusable="false">
          <path d="M0 4H44" stroke-width="1.5" />
          <path d="M0 12H44" stroke-width="4" />
          <path d="M0 23H44" stroke-width="8" />
        </svg>
        <span>Tira-linhas</span>
      </button>
      {p.children}
    </header>
  );
}

export function App() {
  const [projeto, setProjeto] = useState<Projeto | null>(null);
  const [avulsa, setAvulsa] = useState(false);
  const primeira = useRef(true);
  const aberto = projeto?.id ?? (avulsa ? 'revisao' : '');
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    document.getElementById('conteudo')?.focus();
    scrollTo(0, 0);
  }, [aberto]);
  const inicio = () => {
    setProjeto(null);
    setAvulsa(false);
  };
  if (projeto) return <Oficina key={projeto.id} inicial={projeto} sair={inicio} />;
  return (
    <>
      <a class="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <Topo inicio={inicio} />
      <main id="conteudo" tabIndex={-1}>
        <Protecao projeto={null}>
          {avulsa ? <Revisao projeto={null} /> : <Inicio abrir={setProjeto} revisar={() => setAvulsa(true)} />}
        </Protecao>
      </main>
    </>
  );
}

const SALVO: Record<Estado['salvo'], string> = { salvo: 'Salvo', salvando: 'Salvando…', erro: 'Não salvo' };

function Oficina({ inicial, sair }: { inicial: Projeto; sair: () => void }) {
  const e = useProjeto(inicial);
  const p = e.projeto;
  const [tela, setTela] = useState<Tela>(inicial.site ? 'prototipo' : 'briefing');
  const principal = useRef<HTMLElement>(null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    principal.current?.focus();
    scrollTo(0, 0);
  }, [tela]);
  useEffect(() => {
    document.title = `${p.nome} | Tira-linhas`;
    return () => {
      document.title = 'Tira-linhas';
    };
  }, [p.nome]);
  const feito: Record<Tela, boolean> = {
    briefing: p.direcoes.length > 0,
    direcoes: p.escolhida !== null,
    prototipo: p.site !== null,
    revisao: false,
    entrega: false,
  };
  const encerrar = async () => {
    if ((await e.salvarAgora()) || confirm('O projeto não foi salvo. Sair mesmo assim?')) sair();
  };
  return (
    <>
      <a class="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <Topo inicio={() => void encerrar()}>
        <span class="nome-projeto">{p.nome}</span>
        <div class="acoes compactas">
          <span class={`salvo ${e.salvo}`}>{SALVO[e.salvo]}</span>
          <button
            type="button"
            class="leve"
            disabled={!e.podeDesfazer}
            onClick={() => {
              e.desfazer();
              anunciar('Mudança desfeita.');
            }}
          >
            Desfazer
          </button>
          <button
            type="button"
            class="leve"
            disabled={!e.podeRefazer}
            onClick={() => {
              e.refazer();
              anunciar('Mudança refeita.');
            }}
          >
            Refazer
          </button>
        </div>
      </Topo>
      <nav aria-label="Etapas" class="etapas">
        <ol>
          {TELAS.map(([k, t]) => (
            <li key={k} class={tela === k ? 'atual' : feito[k] ? 'feita' : ''}>
              <button type="button" aria-current={tela === k ? 'step' : undefined} onClick={() => setTela(k)}>
                {t}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <main id="conteudo" tabIndex={-1} ref={principal}>
        {e.salvo === 'erro' && (
          <Aviso tipo="erro">
            <strong>O projeto não foi salvo.</strong> {e.erroSalvar}
            <div class="acoes">
              {e.conflito ? (
                <>
                  <button type="button" onClick={e.salvarCopia}>
                    Salvar como cópia
                  </button>
                  <button type="button" onClick={sair}>
                    Descartar daqui e voltar à lista
                  </button>
                </>
              ) : (
                <button type="button" onClick={e.tentarSalvar}>
                  Tentar de novo
                </button>
              )}
            </div>
          </Aviso>
        )}
        <Protecao projeto={p} key={tela}>
          {tela === 'briefing' && <Briefing e={e} ir={setTela} />}
          {tela === 'direcoes' && <Direcoes e={e} ir={setTela} />}
          {tela === 'prototipo' && <Prototipo e={e} ir={setTela} />}
          {tela === 'revisao' && <Revisao projeto={p} />}
          {tela === 'entrega' && <Entrega e={e} ir={setTela} />}
        </Protecao>
      </main>
    </>
  );
}
