import { useEffect, useRef, useState } from 'preact/hooks';
import { analisarBrief } from '../../core/brief.ts';
import {
  criarVersao,
  MAX_VERSOES,
  manterMarcaNoTexto,
  nomeAntigoNoTexto,
  restaurarVersao,
  temOferta,
  trocarMarcaNoTexto,
} from '../../core/projeto.ts';
import { compararVersoes, destravarSecao, moverSecao, mudarSecao, NOMES_SECAO, VARIANTES } from '../../core/site.ts';
import { sugerir } from '../../core/sugestoes.ts';
import type { ItemSecao, Projeto, Secao, Site, Versao } from '../../core/tipos.ts';
import { api, ORIGEM_PREVIA } from '../api.ts';
import { Aviso, Campo, Escolha, Janela, Marcar, Quadro, Rolavel } from '../comum.tsx';
import { agora, type Estado, novoId } from '../estado.ts';
import { anunciar } from '../foco.ts';
import { Ajustar } from './Direcoes.tsx';
import { Imagens } from './Imagens.tsx';

const LARGURAS: [number, string, number][] = [
  [375, 'Celular', 720],
  [768, 'Tablet', 900],
  [1280, 'Computador', 860],
];
const NOMES_PAGINA: Record<string, string> = {
  'index.html': 'Página inicial',
  'ofertas.html': 'Ofertas',
  'sobre.html': 'Sobre',
  'contato.html': 'Contato',
};
const nomePagina = (arq: string, s: Site) => {
  const n = /^oferta-(\d+)\.html$/.exec(arq)?.[1];
  const itens = s.secoes.find((x) => x.tipo === 'ofertas')?.itens;
  return n ? `Oferta: ${itens?.[Number(n) - 1]?.titulo ?? n}` : (NOMES_PAGINA[arq] ?? arq);
};
const PRIORIDADE = { imprescindivel: 'Imprescindível', recomendada: 'Recomendada', opcional: 'Opcional' };

function usePrevia(p: Projeto) {
  const [r, setR] = useState<{ base: string; paginas: string[] } | null>(null);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const chave = JSON.stringify([p.escolhida, p.site, p.brief, p.imagens]);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(
      () =>
        api.previa({ ...p, versoes: [] }).then(
          (x) => {
            if (!vivo) return;
            setR(x);
            setErro('');
          },
          (x: Error) => vivo && setErro(x.message),
        ),
      350,
    );
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [chave, tentativa]);
  return { r, erro, tentar: () => setTentativa((n) => n + 1) };
}

export function Prototipo({ e, ir }: { e: Estado; ir: (t: 'direcoes') => void }) {
  const p = e.projeto;
  const { r, erro, tentar } = usePrevia(p);
  const [largura, setLargura] = useState(innerWidth < 620 ? 375 : 1280);
  const [vista, setVista] = useState<'previa' | 'edicao'>('previa');
  const [pagina, setPagina] = useState('index.html');
  const [destino, setDestino] = useState('index.html');
  const [aba, setAba] = useState<'secoes' | 'imagens' | 'sugestoes' | 'versoes'>('secoes');
  const [ajustando, setAjustando] = useState(false);
  const quadro = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const ouvir = (m: MessageEvent) => {
      if (m.origin !== ORIGEM_PREVIA || m.source !== quadro.current?.contentWindow) return;
      if (m.data?.tipo === 'pagina') setPagina(String(m.data.caminho) || 'index.html');
    };
    addEventListener('message', ouvir);
    return () => removeEventListener('message', ouvir);
  }, []);
  // A prévia nova volta para a página que estava aberta.
  useEffect(() => setDestino(pagina), [r?.base]);

  if (!p.escolhida || !p.site)
    return (
      <div class="folha">
        <h1>Protótipo</h1>
        <p>Escolha uma direção visual para criar o protótipo.</p>
        <button type="button" class="forte" onClick={() => ir('direcoes')}>
          Ver direções
        </button>
      </div>
    );
  const site = p.site;
  const direcao = p.escolhida;
  const b = analisarBrief(p.brief).efetivo;
  const sugestoes = sugerir(b, direcao, site);
  const altura = LARGURAS.find((x) => x[0] === largura)?.[2] ?? 800;
  const existe = r?.paginas.includes(destino) ? destino : 'index.html';
  const abas: [typeof aba, string][] = [
    ['secoes', 'Seções'],
    ['imagens', `Imagens (${p.imagens?.length ?? 0})`],
    ['sugestoes', `Sugestões (${sugestoes.length})`],
    ['versoes', `Versões (${p.versoes.length})`],
  ];

  return (
    <div class={`mesa ver-${vista}`}>
      <div class="mesa-topo">
        <h1>Protótipo</h1>
        <p class="ajuda">Direção: {direcao.nome}</p>
      </div>
      <fieldset class="abas alternar">
        <legend class="so-leitor">O que mostrar</legend>
        <button type="button" aria-pressed={vista === 'previa'} onClick={() => setVista('previa')}>
          Ver prévia
        </button>
        <button type="button" aria-pressed={vista === 'edicao'} onClick={() => setVista('edicao')}>
          Editar
        </button>
      </fieldset>
      <div class="painel-edicao">
        <div class="acoes">
          <button type="button" onClick={() => setAjustando(true)}>
            Ajustar visual
          </button>
        </div>
        <NomeAntigo e={e} />
        <fieldset class="abas">
          <legend class="so-leitor">Painel</legend>
          {abas.map(([k, t]) => (
            <button key={k} type="button" aria-pressed={aba === k} onClick={() => setAba(k)}>
              {t}
            </button>
          ))}
        </fieldset>
        {aba === 'secoes' && (
          <ol class="secoes">
            {site.secoes.map((s, i) => (
              <EditorSecao
                key={s.id}
                s={s}
                primeira={i <= 1}
                ultima={i === site.secoes.length - 1}
                listaNoTopo={s.tipo === 'ofertas' && site.secoes[0]?.variante === 'indice'}
                mudar={(m, g) =>
                  e.mudar((x) => (x.site ? { ...x, site: mudarSecao(x.site, s.id, m) } : x), g ? `${s.id}-${g}` : '')
                }
                destravar={() => {
                  e.mudar((x) =>
                    x.site
                      ? {
                          ...x,
                          site: destravarSecao(x.site, s.id, analisarBrief(x.brief).efetivo, temOferta(x.brief)),
                        }
                      : x,
                  );
                  if (s.desatualizada)
                    anunciar(
                      `${NOMES_SECAO[s.tipo]} destravada. Texto atualizado pelo pedido. Desfazer está disponível.`,
                    );
                }}
                mover={(n) => {
                  e.mudar((x) => (x.site ? { ...x, site: moverSecao(x.site, s.id, n) } : x));
                  anunciar(`${NOMES_SECAO[s.tipo]} ${n < 0 ? 'subiu' : 'desceu'}.`);
                }}
              />
            ))}
          </ol>
        )}
        {aba === 'sugestoes' && (
          <ul class="lista-limpa">
            {!sugestoes.length && <li>Nenhuma sugestão agora.</li>}
            {sugestoes.map((s) => {
              const { aplicar } = s;
              return (
                <li key={s.id} class="sugestao">
                  <span class={`etiqueta ${s.prioridade}`}>{PRIORIDADE[s.prioridade]}</span>
                  <strong>{s.titulo}</strong>
                  <p>{s.porque}</p>
                  <p class="ajuda">O que muda junto: {s.concessao}</p>
                  {aplicar ? (
                    <button
                      type="button"
                      aria-label={`Aplicar: ${s.titulo}`}
                      onClick={() => {
                        e.mudar((x) => {
                          const n = aplicar();
                          return { ...x, site: n.site, escolhida: n.direcao };
                        });
                        anunciar(`Aplicada: ${s.titulo}. Desfazer está disponível.`);
                      }}
                    >
                      Aplicar
                    </button>
                  ) : (
                    <span class="ajuda">Depende de você.</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {aba === 'imagens' && <Imagens e={e} />}
        {aba === 'versoes' && <Versoes e={e} />}
      </div>

      <div class="palco">
        <div class="palco-barra">
          <fieldset class="abas">
            <legend class="so-leitor">Tamanho da tela</legend>
            {LARGURAS.map(([l, t]) => (
              <button key={l} type="button" aria-pressed={largura === l} onClick={() => setLargura(l)}>
                {t}
              </button>
            ))}
          </fieldset>
          <label class="em-linha">
            Página
            <select
              value={pagina}
              onChange={(x) => {
                const alvo = x.currentTarget.value;
                setPagina(alvo);
                setDestino(alvo);
                // Força a navegação mesmo se o endereço do quadro não mudou.
                if (quadro.current && r) quadro.current.src = `${r.base}${alvo}`;
              }}
            >
              {(r?.paginas ?? ['index.html']).map((x) => (
                <option key={x} value={x} selected={x === pagina}>
                  {nomePagina(x, site)}
                </option>
              ))}
            </select>
          </label>
          <span class="ajuda">{largura}px de largura</span>
        </div>
        {erro && (
          <Aviso tipo="erro">
            <strong>A prévia não foi atualizada.</strong> {erro} Seu trabalho continua aqui.
            <button type="button" onClick={tentar}>
              Tentar de novo
            </button>
          </Aviso>
        )}
        {r ? (
          <div class="suporte" style={{ maxWidth: `${largura}px` }}>
            <Quadro
              src={`${r.base}${existe}`}
              largura={largura}
              altura={altura}
              titulo="Prévia do protótipo"
              refQuadro={quadro}
            />
          </div>
        ) : (
          !erro && <div class="espera">Montando a prévia…</div>
        )}
      </div>
      {ajustando && (
        <Ajustar
          d={direcao}
          p={p}
          b={b}
          rotulo="Aplicar ao protótipo"
          fechar={() => setAjustando(false)}
          pronto={(d) => {
            e.mudar((x) => ({ ...criarVersao(x, 'Antes do ajuste visual', novoId(), agora(), true), escolhida: d }));
            setAjustando(false);
            anunciar('Visual ajustado. O anterior está em Versões.');
          }}
        />
      )}
    </div>
  );
}

/** O nome da marca mudou e o texto que a pessoa escreveu ainda cita o antigo. */
function NomeAntigo({ e }: { e: Estado }) {
  const lista = nomeAntigoNoTexto(e.projeto);
  const antigo = e.projeto.marcaNoTexto;
  if (!lista.length || antigo === undefined) return null;
  const novo = analisarBrief(e.projeto.brief).efetivo.nome;
  const n = lista.length;
  return (
    <Aviso tipo="atencao">
      <p>
        <strong>O nome mudou para “{novo}”.</strong> “{antigo}” ainda aparece{' '}
        {n === 1 ? 'em 1 lugar' : `em ${n} lugares`} do texto. O programa não troca sozinho o que você escreveu.
      </p>
      <ul class="lista-limpa nome-antigo">
        {lista.map((o) => (
          <li key={o.chave}>
            <span>
              <strong>{o.onde}</strong> <span class="ajuda">({o.pagina})</span>: {o.trecho}
            </span>
            <button
              type="button"
              class="leve"
              aria-label={`Trocar em ${o.onde}`}
              onClick={() => {
                e.mudar((x) => trocarMarcaNoTexto(x, o.chave));
                anunciar(`Trocado em ${o.onde}. Desfazer está disponível.`);
              }}
            >
              Trocar
            </button>
          </li>
        ))}
      </ul>
      <div class="acoes">
        <button
          type="button"
          onClick={() => {
            e.mudar((x) => trocarMarcaNoTexto(x));
            anunciar(`Nome trocado em ${n === 1 ? '1 lugar' : `${n} lugares`}. Desfazer está disponível.`);
          }}
        >
          Trocar todos
        </button>
        <button
          type="button"
          class="leve"
          onClick={() => {
            e.mudar((x) => manterMarcaNoTexto(x));
            anunciar('Texto mantido como está. Desfazer está disponível.');
          }}
        >
          Manter como está
        </button>
      </div>
    </Aviso>
  );
}

function EditorSecao(p: {
  s: Secao;
  primeira: boolean;
  ultima: boolean;
  listaNoTopo: boolean;
  mudar: (m: Partial<Secao>, grupo?: string) => void;
  destravar: () => void;
  mover: (n: -1 | 1) => void;
}) {
  const { s } = p;
  const nome = NOMES_SECAO[s.tipo];
  const opcoes = Object.entries(VARIANTES[s.tipo]);
  const item = (i: number, m: Partial<ItemSecao>) =>
    p.mudar({ itens: s.itens.map((x, k) => (k === i ? { ...x, ...m } : x)), exemplo: false }, `item${i}`);
  return (
    <li class={s.oculta ? 'secao-item oculta' : 'secao-item'}>
      <details>
        <summary>
          <strong>{nome}</strong>
          <span class="ajuda">
            {VARIANTES[s.tipo][s.variante]}
            {s.travada && ', travada'}
            {s.desatualizada && ', com texto do pedido antigo'}
            {s.oculta && ', oculta'}
            {s.exemplo && ', com texto de exemplo'}
          </span>
        </summary>
        {p.listaNoTopo && (
          <p class="ajuda">A abertura em lista já mostra estas ofertas. Esta seção fica fora da página inicial.</p>
        )}
        <Escolha
          rotulo="Formato"
          valor={s.variante}
          opcoes={opcoes}
          ajuda="Só esta seção muda."
          mudar={(v) => p.mudar({ variante: v })}
        />
        <Campo
          rotulo="Título"
          valor={s.titulo}
          linhas={2}
          mudar={(v) => p.mudar({ titulo: v, exemplo: s.itens.length ? s.exemplo : false }, 'titulo')}
        />
        {s.tipo !== 'perguntas' && (
          <Campo
            rotulo="Texto"
            valor={s.texto}
            linhas={3}
            mudar={(v) => p.mudar({ texto: v, exemplo: s.itens.length ? s.exemplo : false }, 'texto')}
          />
        )}
        {s.itens.map((i, k) => (
          <fieldset key={`${s.id}-${k}`}>
            <legend>Item {k + 1}</legend>
            <Campo rotulo="Nome" valor={i.titulo} mudar={(v) => item(k, { titulo: v })} />
            <Campo rotulo="Descrição" valor={i.texto} linhas={2} mudar={(v) => item(k, { texto: v })} />
            {s.tipo === 'ofertas' && (
              <Campo rotulo="Preço" valor={i.preco ?? ''} mudar={(v) => item(k, { preco: v })} />
            )}
            {s.itens.length > 1 && (
              <button
                type="button"
                class="leve"
                aria-label={`Remover item ${k + 1} de ${nome}`}
                onClick={() => {
                  p.mudar({ itens: s.itens.filter((_, n) => n !== k) });
                  anunciar('Item removido. Desfazer está disponível.');
                }}
              >
                Remover item
              </button>
            )}
          </fieldset>
        ))}
        {['ofertas', 'processo', 'perguntas'].includes(s.tipo) && s.itens.length < 12 && (
          <button
            type="button"
            class="leve"
            onClick={() => p.mudar({ itens: [...s.itens, { titulo: 'Novo item', texto: '' }] })}
          >
            Adicionar item
          </button>
        )}
        <Marcar
          rotulo="Travar: não muda ao trocar de direção"
          valor={s.travada}
          mudar={(v) => (v ? p.mudar({ travada: true }) : p.destravar())}
        />
        {s.desatualizada && (
          <p class="ajuda">
            O pedido mudou depois que você travou. Ao destravar, o texto será atualizado. Para manter este texto, deixe
            travada ou edite antes.
          </p>
        )}
        {s.tipo !== 'hero' && (
          <Marcar rotulo="Ocultar da página inicial" valor={s.oculta} mudar={(v) => p.mudar({ oculta: v })} />
        )}
        {s.exemplo && (
          <Marcar
            rotulo="Conferi: este texto não é mais exemplo"
            valor={false}
            mudar={() => p.mudar({ exemplo: false })}
          />
        )}
        {s.tipo !== 'hero' && (
          <div class="acoes">
            <button type="button" disabled={p.primeira} aria-label={`Subir ${nome}`} onClick={() => p.mover(-1)}>
              Subir
            </button>
            <button type="button" disabled={p.ultima} aria-label={`Descer ${nome}`} onClick={() => p.mover(1)}>
              Descer
            </button>
          </div>
        )}
      </details>
    </li>
  );
}

function Versoes({ e }: { e: Estado }) {
  const p = e.projeto;
  const [nome, setNome] = useState('');
  const [comparando, setComparando] = useState<Versao | null>(null);
  return (
    <div>
      <Campo rotulo="Nome da versão" valor={nome} mudar={setNome} dica="Ex.: para mostrar ao cliente" />
      <button
        type="button"
        onClick={() => {
          if (p.versoes.length >= MAX_VERSOES && !p.versoes.some((v) => v.automatica)) {
            anunciar('Limite de 30 versões. Baixe o projeto em Entrega e comece outro.');
            return;
          }
          e.mudar((x) => criarVersao(x, nome.trim() || `Versão ${x.versoes.length + 1}`, novoId(), agora()));
          setNome('');
          anunciar('Versão guardada.');
        }}
      >
        Guardar versão
      </button>
      <p class="ajuda">Até 30 versões. No limite, saem só as automáticas. Voltar a uma versão guarda a atual antes.</p>
      <ul class="lista-limpa">
        {[...p.versoes].reverse().map((v) => (
          <li key={v.id} class="sugestao">
            <strong>{v.nome}</strong>
            <span class="ajuda">
              {new Date(v.criadaEm).toLocaleString('pt-BR')}, {v.direcao.nome}
            </span>
            <div class="acoes">
              <button type="button" aria-label={`Comparar ${v.nome} com o atual`} onClick={() => setComparando(v)}>
                Comparar
              </button>
              <button
                type="button"
                aria-label={`Voltar para ${v.nome}`}
                onClick={() => {
                  e.mudar((x) => restaurarVersao(x, v.id, novoId(), agora()));
                  anunciar(`Voltou para ${v.nome}. O estado anterior está em Versões.`);
                }}
              >
                Voltar para esta
              </button>
            </div>
          </li>
        ))}
      </ul>
      {comparando && p.escolhida && p.site && (
        <Janela titulo={`${comparando.nome} e o atual`} larga fechar={() => setComparando(null)}>
          <Comparacao p={p} v={comparando} />
        </Janela>
      )}
    </div>
  );
}

function Comparacao({ p, v }: { p: Projeto; v: Versao }) {
  const antiga = usePrevia({ ...p, escolhida: v.direcao, site: v.site });
  const atual = usePrevia(p);
  if (!p.escolhida || !p.site) return null;
  const m = compararVersoes(v, { direcao: p.escolhida, site: p.site });
  const lado = (t: string, x: typeof antiga) => (
    <div>
      <h3>{t}</h3>
      {x.erro && <Aviso tipo="erro">{x.erro}</Aviso>}
      {x.r && <Quadro src={`${x.r.base}index.html`} largura={1280} altura={1500} titulo={`Prévia: ${t}`} />}
    </div>
  );
  return (
    <>
      <div class="lado-a-lado">
        {lado(v.nome, antiga)}
        {lado('Atual', atual)}
      </div>
      {m.length ? (
        <Rolavel rotulo="Tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">Onde</th>
                <th scope="col">{v.nome}</th>
                <th scope="col">Atual</th>
              </tr>
            </thead>
            <tbody>
              {m.map((x) => (
                <tr key={x.onde}>
                  <th scope="row">{x.onde}</th>
                  <td>{x.antes}</td>
                  <td>{x.depois}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Rolavel>
      ) : (
        <p>As duas são iguais.</p>
      )}
    </>
  );
}
