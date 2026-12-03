import { useEffect, useMemo, useState } from 'preact/hooks';
import { analisarBrief } from '../../core/brief.ts';
import { ajustar, combinar, compararDirecoes, descreverForma, PARTIDOS, proporDirecoes } from '../../core/direcoes.ts';
import { acharPar, PARES } from '../../core/fontes.ts';
import { medirPaleta, NOMES_COR } from '../../core/paleta.ts';
import { escolherDirecao, temOferta } from '../../core/projeto.ts';
import { montarSite } from '../../core/site.ts';
import type { Densidade, Direcao, EstrategiaCor, Forma, Motivo, Projeto } from '../../core/tipos.ts';
import { api } from '../api.ts';
import { Aviso, Escolha, Janela, Quadro, Regua, Rolavel } from '../comum.tsx';
import { agora, type Estado, novoId } from '../estado.ts';
import { anunciar } from '../foco.ts';

function usePrevia(p: Projeto, d: Direcao): { src: string; erro: string } {
  const [src, setSrc] = useState('');
  const [erro, setErro] = useState('');
  const chave = JSON.stringify([d, p.brief]);
  useEffect(() => {
    let vivo = true;
    const b = analisarBrief(p.brief).efetivo;
    const site = montarSite(b, d, null, temOferta(p.brief));
    const t = setTimeout(() => {
      api.previa({ ...p, escolhida: d, site, versoes: [] }).then(
        (r) => {
          if (!vivo) return;
          setSrc(`${r.base}index.html`);
          setErro('');
        },
        (x: Error) => vivo && setErro(x.message),
      );
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [chave]);
  return { src, erro };
}

function Amostra({ p, d, altura = 860 }: { p: Projeto; d: Direcao; altura?: number }) {
  const { src, erro } = usePrevia(p, d);
  if (erro) return <Aviso tipo="erro">A prévia falhou: {erro}</Aviso>;
  if (!src) return <div class="espera">Desenhando…</div>;
  // Em tela estreita, uma página de 1280px ficaria ilegível: mostra a versão de celular.
  const estreita = innerWidth < 620;
  return (
    <Quadro
      src={src}
      largura={estreita ? 375 : 1280}
      altura={estreita ? 560 : altura}
      titulo={`Amostra de ${d.nome}`}
      miniatura
    />
  );
}

function Cores({ d }: { d: Direcao }) {
  const p = d.paleta;
  const l: [string, string][] = [
    ['Fundo', p.fundo],
    ['Texto', p.texto],
    ['Ação', p.acao],
    ['Faixa de cor', p.campo],
    ['Superfície', p.superficie],
  ];
  return (
    <ul class="cores">
      {l.map(([n, c]) => (
        <li key={n}>
          <span class="cor" style={{ background: c }} />
          {n} <code>{c}</code>
        </li>
      ))}
    </ul>
  );
}

export function Direcoes({ e, ir }: { e: Estado; ir: (t: 'prototipo' | 'briefing') => void }) {
  const p = e.projeto;
  const b = analisarBrief(p.brief).efetivo;
  const [comparar, setComparar] = useState<string[]>([]);
  const [janela, setJanela] = useState<'comparar' | 'combinar' | null>(null);
  const [editando, setEditando] = useState<Direcao | null>(null);
  const todas = [...p.direcoes, ...p.salvas.filter((s) => !p.direcoes.some((d) => d.id === s.id))];
  const recomendada = p.direcoes[0];
  const a = todas.find((d) => d.id === comparar[0]);
  const c = todas.find((d) => d.id === comparar[1]);

  // Mesmo briefing e mesma semente dão sempre as mesmas direções. Se mudou, o briefing mudou.
  const atuais = useMemo(() => proporDirecoes(b, p.semente), [JSON.stringify(b), p.semente]);
  const velhas = p.direcoes.length > 0 && JSON.stringify(atuais) !== JSON.stringify(p.direcoes);
  const atualizar = () => {
    e.mudar((x) => ({ ...x, direcoes: proporDirecoes(analisarBrief(x.brief).efetivo, x.semente) }));
    setComparar([]);
    anunciar('Direções atualizadas com o briefing novo.');
  };

  const outras = () => {
    setComparar([]);
    anunciar('Novas direções propostas. Desfazer traz as anteriores.');

    e.mudar((x) => {
      const semente = x.semente + 1;
      return { ...x, semente, direcoes: proporDirecoes(analisarBrief(x.brief).efetivo, semente) };
    });
  };
  const usar = (d: Direcao) => {
    // Já em uso: só abre, sem refazer o que a pessoa ajustou.
    if (p.escolhida?.id !== d.id) e.mudar((x) => escolherDirecao(x, d, novoId(), agora()));
    ir('prototipo');
  };
  const guardar = (d: Direcao) => {
    anunciar(p.salvas.some((s) => s.id === d.id) ? 'Direção tirada das guardadas.' : 'Direção guardada.');
    e.mudar((x) => ({
      ...x,
      salvas: x.salvas.some((s) => s.id === d.id) ? x.salvas.filter((s) => s.id !== d.id) : [...x.salvas, d],
    }));
  };
  const marcar = (id: string) =>
    setComparar((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id].slice(-2)));

  if (!todas.length)
    return (
      <div class="folha">
        <h1>Direções visuais</h1>
        <p>Ainda não há direções.</p>
        <div class="acoes">
          <button type="button" class="forte" onClick={outras}>
            Propor direções
          </button>
          <button type="button" onClick={() => ir('briefing')}>
            Voltar ao briefing
          </button>
        </div>
      </div>
    );

  return (
    <div>
      <div class="cabeca">
        <div>
          <h1>Direções visuais</h1>
          <p class="guia">
            São caminhos diferentes para o mesmo briefing. A recomendada é a que mais combina com o que você escreveu. A
            escolha é sua.
          </p>
          {velhas && (
            <Aviso tipo="atencao">
              O briefing mudou desde que estas direções foram propostas. As guardadas e o protótipo não mudam ao
              atualizar.
              <div class="acoes">
                <button type="button" onClick={atualizar}>
                  Atualizar direções
                </button>
              </div>
            </Aviso>
          )}
        </div>
        <div class="acoes">
          <button type="button" onClick={outras}>
            Outras direções
          </button>
          <button type="button" disabled={todas.length < 2} onClick={() => setJanela('combinar')}>
            Combinar
          </button>
          <button type="button" disabled={!a || !c} onClick={() => setJanela('comparar')}>
            Comparar {comparar.length}/2
          </button>
        </div>
      </div>
      <p class="ajuda">“Outras direções” troca a lista. Guarde as que quiser manter.</p>

      <ul class="direcoes">
        {todas.map((d) => {
          const guardada = p.salvas.some((s) => s.id === d.id);
          const par = acharPar(d.tipo);
          return (
            <li key={d.id} class={p.escolhida?.id === d.id ? 'direcao escolhida' : 'direcao'}>
              <Amostra p={p} d={d} />
              <div class="direcao-texto">
                <div class="etiquetas">
                  {d.id === recomendada?.id && <span class="etiqueta azul">Recomendada</span>}
                  {p.escolhida?.id === d.id && <span class="etiqueta">Em uso</span>}
                  {guardada && <span class="etiqueta">Guardada</span>}
                </div>
                <h2>{d.nome}</h2>
                <p>{PARTIDOS[d.partido].descricao}</p>
                <dl class="ficha">
                  <dt>Efeito</dt>
                  <dd>{d.efeito}</dd>
                  <dt>Cor</dt>
                  <dd>{NOMES_COR[d.paleta.estrategia]}</dd>
                  <dt>Letra</dt>
                  <dd>{par.nome}</dd>
                  <dt>Forma</dt>
                  <dd>{descreverForma(d.forma)}</dd>
                  <dt>Ponto fraco</dt>
                  <dd>{d.concessoes.join(' ')}</dd>
                </dl>
                <Cores d={d} />
                <details>
                  <summary>Por que e quais riscos</summary>
                  <h3>Por que combina</h3>
                  <ul>
                    {d.justificativa.map((j) => (
                      <li key={j}>{j}</li>
                    ))}
                  </ul>
                  <h3>Riscos de leitura</h3>
                  <ul>
                    {d.riscos.map((j) => (
                      <li key={j}>{j}</li>
                    ))}
                  </ul>
                  <h3>Contraste medido</h3>
                  <ul>
                    {medirPaleta(d.paleta).map((m) => (
                      <li key={m.par}>
                        {m.par}: {m.valor.toFixed(1)} (mínimo {m.minimo})
                      </li>
                    ))}
                  </ul>
                  <p class="ajuda">Combinação com o briefing: {d.pontos} pontos.</p>
                </details>
                <div class="acoes">
                  <button
                    type="button"
                    class="forte"
                    onClick={() => usar(d)}
                    aria-label={`${p.escolhida?.id === d.id ? 'Abrir protótipo' : 'Usar esta'}: ${d.nome}`}
                  >
                    {p.escolhida?.id === d.id ? 'Abrir protótipo' : 'Usar esta'}
                  </button>
                  <button type="button" onClick={() => setEditando(d)} aria-label={`Ajustar: ${d.nome}`}>
                    Ajustar
                  </button>
                  <button
                    type="button"
                    aria-pressed={guardada}
                    onClick={() => guardar(d)}
                    aria-label={`Guardar: ${d.nome}`}
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    aria-pressed={comparar.includes(d.id)}
                    onClick={() => marcar(d.id)}
                    aria-label={`Comparar: ${d.nome}`}
                  >
                    Comparar
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {janela === 'comparar' && a && c && (
        <Janela titulo="Comparar direções" larga fechar={() => setJanela(null)}>
          <div class="lado-a-lado">
            {[a, c].map((d) => (
              <div key={d.id}>
                <h3>{d.nome}</h3>
                <Amostra p={p} d={d} altura={1500} />
                <button type="button" class="forte" onClick={() => usar(d)}>
                  Usar esta
                </button>
              </div>
            ))}
          </div>
          <Rolavel rotulo="Tabela">
            <table>
              <thead>
                <tr>
                  <th scope="col">Ponto</th>
                  <th scope="col">{a.nome}</th>
                  <th scope="col">{c.nome}</th>
                </tr>
              </thead>
              <tbody>
                {compararDirecoes(a, c).map((l) => (
                  <tr key={l.item}>
                    <th scope="row">{l.item}</th>
                    <td>{l.a}</td>
                    <td>{l.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Rolavel>
        </Janela>
      )}
      {janela === 'combinar' && (
        <Combinar
          e={e}
          todas={todas}
          fechar={() => setJanela(null)}
          pronto={(d) => {
            e.mudar((x) => ({ ...x, salvas: [...x.salvas.filter((s) => s.id !== d.id), d] }));
            setJanela(null);
            anunciar('Combinação guardada. Ela está no fim da lista.');
          }}
        />
      )}
      {editando && (
        <Ajustar
          d={editando}
          p={p}
          fechar={() => setEditando(null)}
          pronto={(d) => {
            const nova = { ...d, id: `a-${novoId()}`, nome: `${d.nome} (ajustada)` };
            e.mudar((x) => ({ ...x, salvas: [...x.salvas, nova] }));
            setEditando(null);
            anunciar('Direção ajustada guardada. Ela está no fim da lista.');
          }}
          b={b}
        />
      )}
    </div>
  );
}

function Combinar(p: { e: Estado; todas: Direcao[]; fechar: () => void; pronto: (d: Direcao) => void }) {
  const ids = p.todas.map((d): [string, string] => [d.id, d.nome]);
  const prim = p.todas[0]?.id ?? '';
  const seg = p.todas[1]?.id ?? prim;
  const [f, setF] = useState({ composicao: prim, cor: seg, letra: seg, forma: prim });
  const pegar = (id: string) => p.todas.find((d) => d.id === id) as Direcao;
  const nova = combinar(
    { composicao: pegar(f.composicao), cor: pegar(f.cor), letra: pegar(f.letra), forma: pegar(f.forma) },
    analisarBrief(p.e.projeto.brief).efetivo,
  );
  return (
    <Janela titulo="Combinar direções" larga fechar={p.fechar}>
      <div class="duas-colunas">
        <div>
          {(
            [
              ['composicao', 'Composição de'],
              ['cor', 'Cores de'],
              ['letra', 'Letras de'],
              ['forma', 'Forma e desenho de'],
            ] as const
          ).map(([k, t]) => (
            <Escolha key={k} rotulo={t} valor={f[k]} opcoes={ids} mudar={(v) => setF({ ...f, [k]: v })} />
          ))}
          <button type="button" class="forte" onClick={() => p.pronto(nova)}>
            Guardar combinação
          </button>
        </div>
        <div class="previa-janela">
          <Amostra p={p.e.projeto} d={nova} />
        </div>
      </div>
    </Janela>
  );
}

const FORMAS: [Forma, string][] = [
  ['reta', 'Cantos retos'],
  ['suave', 'Levemente arredondada'],
  ['redonda', 'Bem arredondada'],
  ['contorno', 'Contornos marcados'],
];
const MOTIVOS: [Motivo, string][] = [
  ['fios', 'Fios'],
  ['arcos', 'Arcos'],
  ['colinas', 'Colinas'],
  ['blocos', 'Blocos'],
  ['reticula', 'Retícula'],
  ['folhas', 'Folhas'],
];

export function Ajustar(p: {
  d: Direcao;
  p: Projeto;
  b: ReturnType<typeof analisarBrief>['efetivo'];
  fechar: () => void;
  pronto: (d: Direcao) => void;
  rotulo?: string;
}) {
  const [d, setD] = useState(p.d);
  const [croma, setCroma] = useState(1);
  const m = (x: Parameters<typeof ajustar>[1]) => setD((v) => ajustar(v, x, p.b));
  return (
    <Janela titulo={`Ajustar ${p.d.nome}`} larga fechar={p.fechar}>
      <div class="duas-colunas">
        <div>
          <p class="ajuda">Ao mudar a cor, o contraste é corrigido de novo.</p>
          <Regua
            rotulo="Tom da cor"
            min={0}
            max={359}
            passo={1}
            valor={Math.round(d.paleta.matiz)}
            texto={`${Math.round(d.paleta.matiz)} graus`}
            mudar={(v) => m({ matiz: v, croma })}
          />
          <Regua
            rotulo="Força da cor"
            min={0.2}
            max={1.4}
            passo={0.1}
            valor={croma}
            texto={`${Math.round(croma * 100)}%`}
            mudar={(v) => {
              setCroma(v);
              m({ croma: v, matiz: d.paleta.matiz });
            }}
          />
          <Escolha
            rotulo="Uso da cor"
            valor={d.paleta.estrategia}
            opcoes={Object.entries(NOMES_COR)}
            mudar={(v) => m({ estrategia: v as EstrategiaCor, croma })}
          />
          <Escolha
            rotulo="Letras"
            valor={d.tipo}
            opcoes={PARES.map((x): [string, string] => [x.id, x.nome])}
            mudar={(v) => m({ tipo: v })}
          />
          <Escolha rotulo="Forma" valor={d.forma} opcoes={FORMAS} mudar={(v) => m({ forma: v as Forma })} />
          <Escolha rotulo="Desenho" valor={d.motivo} opcoes={MOTIVOS} mudar={(v) => m({ motivo: v as Motivo })} />
          <Escolha
            rotulo="Espaço"
            valor={d.densidade}
            opcoes={[
              ['ampla', 'Amplo'],
              ['media', 'Médio'],
              ['compacta', 'Compacto'],
            ]}
            mudar={(v) => m({ densidade: v as Densidade })}
          />
          <Regua
            rotulo="Tamanho do texto"
            min={0.95}
            max={1.3}
            passo={0.05}
            valor={d.escala}
            texto={`${(17 * d.escala).toFixed(1)} px`}
            mudar={(v) => m({ escala: v })}
          />
          <button type="button" class="forte" onClick={() => p.pronto(d)}>
            {p.rotulo ?? 'Guardar como nova'}
          </button>
        </div>
        <div class="previa-janela">
          <Amostra p={p.p} d={d} altura={1200} />
        </div>
      </div>
    </Janela>
  );
}
