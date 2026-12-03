import { analisarBrief, OBJETIVOS } from '../../core/brief.ts';
import { proporDirecoes } from '../../core/direcoes.ts';
import { mudarBrief } from '../../core/projeto.ts';
import { SETORES } from '../../core/setores.ts';
import type { Brief, Tom } from '../../core/tipos.ts';
import { Aviso, Campo, Escolha, Marcar, Regua } from '../comum.tsx';
import type { Estado } from '../estado.ts';

const TONS: [keyof Tom, string, string, string][] = [
  ['serio_leve', 'Humor', 'sério', 'leve'],
  ['discreto_ousado', 'Presença', 'discreto', 'ousado'],
  ['classico_atual', 'Época', 'clássico', 'atual'],
];

const COR = /^#[0-9a-f]{6}$/i;

const textoTom = (v: number, a: string, b: string) =>
  v === 0 ? `entre ${a} e ${b}` : `${Math.abs(v) === 2 ? 'bem ' : 'um pouco '}${v < 0 ? a : b}`;

const NOMES: Partial<Record<keyof Brief, string>> = {
  nome: 'Nome',
  oferta: 'O que oferece',
  objetivo: 'Objetivo',
  setor: 'Setor',
  publico: 'Público',
  conteudo: 'Ofertas',
  corMarca: 'Cor',
  metrica: 'Medida de sucesso',
};

export function Briefing({ e, ir }: { e: Estado; ir: (t: 'direcoes') => void }) {
  const b = e.projeto.brief;
  const a = analisarBrief(b);
  const set = (m: Partial<Brief>) => e.mudar((p) => mudarBrief(p, { ...p.brief, ...m }), `brief-${Object.keys(m)[0]}`);
  const r = b.restricoes;
  const gerar = () => {
    e.mudar((p) =>
      p.direcoes.length ? p : { ...p, direcoes: proporDirecoes(analisarBrief(p.brief).efetivo, p.semente) },
    );
    ir('direcoes');
  };
  return (
    <div class="duas-colunas">
      <div class="folha">
        <h1>O que este site precisa fazer?</h1>
        <p class="guia">Preencha o que souber. O resto vira suposição, que você pode trocar depois.</p>
        <Campo rotulo="Nome" valor={b.nome} mudar={(v) => set({ nome: v })} dica="Ex.: Padaria Aurora" />
        <Campo
          rotulo="O que a pessoa encontra aqui"
          ajuda="Uma frase. Ela vira o título da página."
          valor={b.oferta}
          mudar={(v) => set({ oferta: v })}
          linhas={2}
          dica="Ex.: Pão de fermentação natural, todo dia às 7h"
        />
        <div class="par">
          <Escolha
            rotulo="Ação principal"
            valor={b.objetivo}
            mudar={(v) => set({ objetivo: v as Brief['objetivo'] })}
            opcoes={[['', 'Ainda não sei'], ...Object.entries(OBJETIVOS)]}
          />
          <Escolha
            rotulo="Setor"
            valor={b.setor}
            mudar={(v) => set({ setor: v as Brief['setor'] })}
            opcoes={[
              ['', 'Deduzir do texto'],
              ...Object.entries(SETORES).map(([k, s]): [string, string] => [k, s.nome]),
            ]}
          />
        </div>
        <Campo
          rotulo="Quem visita e com qual dúvida"
          valor={b.publico}
          mudar={(v) => set({ publico: v })}
          linhas={2}
          dica="Ex.: Vizinhos que querem saber o que saiu do forno"
        />
        <Campo
          rotulo="Ofertas"
          ajuda="Uma por linha: nome — descrição — preço. Só o nome é obrigatório."
          valor={b.conteudo}
          mudar={(v) => set({ conteudo: v })}
          linhas={5}
          dica={'Pão de casa — 800 g, casca firme — R$ 18\nFocaccia — alecrim e sal grosso'}
        />
        <Campo
          rotulo="Contato"
          valor={b.contato}
          mudar={(v) => set({ contato: v })}
          dica="Telefone, e-mail ou endereço"
        />

        <fieldset>
          <legend>Tom</legend>
          {TONS.map(([k, nome, x, y]) => (
            <Regua
              key={k}
              rotulo={`${nome}: de ${x} a ${y}`}
              min={-2}
              max={2}
              passo={1}
              valor={b.tom[k]}
              texto={textoTom(b.tom[k], x, y)}
              mudar={(v) => set({ tom: { ...b.tom, [k]: v } })}
            />
          ))}
        </fieldset>

        <details>
          <summary>Marca, referências e limites</summary>
          <Campo
            rotulo="Cor da marca"
            ajuda="Formato #RRGGBB. Deixe vazio para receber uma sugestão."
            valor={b.corMarca}
            mudar={(v) => set({ corMarca: v.trim() })}
            dica="#1F6F5C"
            erro={
              b.corMarca && !COR.test(b.corMarca)
                ? 'Escreva # e mais seis letras ou números, como #1F6F5C. Até lá, esta cor não é usada.'
                : undefined
            }
          />
          <label class="em-linha">
            Ou escolha a cor
            <input
              type="color"
              value={COR.test(b.corMarca) ? b.corMarca : '#1f6f5c'}
              onChange={(x) => set({ corMarca: x.currentTarget.value })}
            />
          </label>
          <Campo rotulo="Notas sobre a marca" valor={b.notasMarca} mudar={(v) => set({ notasMarca: v })} linhas={2} />
          <fieldset>
            <legend>Referências</legend>
            <p class="ajuda">Diga o que você gosta em cada uma. O Tira-linhas não abre nem copia o site.</p>
            {b.referencias.map((ref, i) => (
              <div class="par" key={`ref-${i}`}>
                <Campo
                  rotulo={`Referência ${i + 1}`}
                  valor={ref.nome}
                  mudar={(v) => set({ referencias: b.referencias.map((x, k) => (k === i ? { ...x, nome: v } : x)) })}
                />
                <Campo
                  rotulo="O que você gosta nela"
                  valor={ref.gosto}
                  mudar={(v) => set({ referencias: b.referencias.map((x, k) => (k === i ? { ...x, gosto: v } : x)) })}
                />
              </div>
            ))}
            <div class="acoes">
              <button
                type="button"
                class="leve"
                disabled={b.referencias.length >= 4}
                onClick={() => set({ referencias: [...b.referencias, { nome: '', gosto: '' }] })}
              >
                Adicionar referência
              </button>
              {b.referencias.length > 0 && (
                <button type="button" class="leve" onClick={() => set({ referencias: b.referencias.slice(0, -1) })}>
                  Remover a última
                </button>
              )}
            </div>
          </fieldset>
          <Marcar
            rotulo="Leitura reforçada: letra maior e mais contraste"
            valor={r.leituraReforcada}
            mudar={(v) => set({ restricoes: { ...r, leituraReforcada: v } })}
          />
          <Marcar
            rotulo="Sem movimento"
            valor={r.semMovimento}
            mudar={(v) => set({ restricoes: { ...r, semMovimento: v } })}
          />
          <Marcar
            rotulo="Uma página só"
            valor={r.paginaUnica}
            mudar={(v) => set({ restricoes: { ...r, paginaUnica: v } })}
          />
          <Campo
            rotulo="Outras restrições"
            valor={r.tecnicas}
            mudar={(v) => set({ restricoes: { ...r, tecnicas: v } })}
            linhas={2}
          />
          <Campo
            rotulo="Como saber se deu certo"
            valor={b.metrica}
            mudar={(v) => set({ metrica: v })}
            dica="Ex.: pedidos feitos por semana"
          />
        </details>
        <div class="acoes fixas">
          <button type="button" class="forte" onClick={gerar}>
            {e.projeto.direcoes.length ? 'Ver direções' : 'Propor direções'}
          </button>
        </div>
      </div>

      <aside class="margem" aria-label="Leitura do briefing">
        <h2>Leitura do briefing</h2>
        <p>{a.completo}% dos pontos principais preenchidos</p>
        {a.alertas.map((x) => (
          <Aviso key={x.texto} tipo="atencao">
            <strong>{x.texto}</strong>
            <p>{x.sugestao}</p>
          </Aviso>
        ))}
        {a.perguntas.length > 0 && (
          <>
            <h3>O que mais ajudaria</h3>
            <ul class="lista-limpa">
              {a.perguntas.map((p) => (
                <li key={p.campo}>
                  <strong>{p.texto}</strong>
                  <span class="ajuda">{p.porque}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {a.premissas.length > 0 && (
          <>
            <h3>O que supusemos</h3>
            <p class="ajuda">Preencha o campo para trocar a suposição.</p>
            <dl class="premissas">
              {a.premissas.map((p) => (
                <div key={p.campo}>
                  <dt>{NOMES[p.campo] ?? p.campo}</dt>
                  <dd>
                    {p.valor}
                    <span class="ajuda">{p.motivo}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <details>
          <summary>Materiais que ainda faltam ({a.materiais.length})</summary>
          <ul>
            {a.materiais.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </details>
      </aside>
    </div>
  );
}
