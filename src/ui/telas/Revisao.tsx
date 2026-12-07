import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { LinhaDif } from '../../audit/estatico.ts';
import { juntar, lerRelatorio, relatorioMarkdown } from '../../audit/navegador.ts';
import type { Achado, Projeto } from '../../core/tipos.ts';
import { type AberturaRevisao, api, ErroApi, type Feita } from '../api.ts';
import { baixar } from '../baixar.ts';
import { Aviso, Campo, Escolha, Janela } from '../comum.tsx';
import { anunciar } from '../foco.ts';
import { medirPagina } from '../medir.ts';

const PRIORIDADE = { imprescindivel: 'Imprescindível', recomendada: 'Recomendada', opcional: 'Opcional' };
const AREAS: Record<Achado['area'], string> = {
  acessibilidade: 'Acessibilidade',
  responsividade: 'Telas pequenas',
  navegacao: 'Navegação',
  estados: 'Estados e erros',
  hierarquia: 'Hierarquia',
  consistencia: 'Consistência',
  conteudo: 'Conteúdo',
  desempenho: 'Desempenho',
  manutencao: 'Manutenção',
};
const CONFIANCA = { alta: 'alta', media: 'média', baixa: 'baixa' };
const LARGURAS = [375, 768, 1280];
const MAX_PAGINAS = 12;
/** Achados desenhados de cada vez. Milhares de itens na tela deixavam os filtros lentos. */
const POR_VEZ = 200;

export function Revisao({ projeto }: { projeto: Projeto | null }) {
  const temProto = Boolean(projeto?.escolhida && projeto.site);
  const [modo, setModo] = useState<'prototipo' | 'pasta' | 'html'>(temProto ? 'prototipo' : 'pasta');
  const [pasta, setPasta] = useState('');
  const [html, setHtml] = useState('');
  const [ab, setAb] = useState<AberturaRevisao | null>(null);
  const [nav, setNav] = useState<Achado[]>([]);
  const [limitesNav, setLimitesNav] = useState<string[]>([]);
  const [andamento, setAndamento] = useState('');
  const [erro, setErro] = useState('');
  const [feitas, setFeitas] = useState<Feita[]>([]);
  const [corrigindo, setCorrigindo] = useState<Achado | null>(null);
  const [filtro, setFiltro] = useState({ prioridade: '', situacao: '', area: '' });
  const vez = useRef(0);
  /** Cancela o pedido ao servidor e a medição em curso quando a pessoa para ou começa outra. */
  const controle = useRef<AbortController | null>(null);
  const botaoRevisar = useRef<HTMLButtonElement>(null);
  const resultado = useRef<HTMLHeadingElement>(null);
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const listaAchados = useRef<HTMLOListElement>(null);
  const focarNo = useRef<number | null>(null);
  const tituloFeitas = useRef<HTMLHeadingElement>(null);
  const ocupado = andamento !== '';

  useEffect(
    () => () => {
      vez.current++;
      controle.current?.abort();
    },
    [],
  );

  /** Começa uma tentativa nova: a anterior é cancelada e qualquer resposta dela é ignorada. */
  function novaVez(): [number, AbortSignal] {
    controle.current?.abort();
    controle.current = new AbortController();
    return [++vez.current, controle.current.signal];
  }

  function parar() {
    controle.current?.abort();
    controle.current = null;
    vez.current++;
    setAndamento('');
    anunciar('Revisão interrompida. Nada foi alterado.');
    setTimeout(() => botaoRevisar.current?.focus(), 0);
  }

  async function medirTudo(x: AberturaRevisao, minha: number, sinal: AbortSignal) {
    const achados: Achado[] = [];
    const limites: string[] = [];
    const paginas = x.paginas.slice(0, MAX_PAGINAS);
    if (x.paginas.length > MAX_PAGINAS)
      limites.push(`No navegador, só as primeiras ${MAX_PAGINAS} de ${x.paginas.length} páginas foram medidas.`);
    let n = 0;
    for (const pg of paginas)
      for (const l of LARGURAS) {
        if (vez.current !== minha) return;
        setAndamento(`Medindo ${pg} em ${l}px (${++n} de ${paginas.length * LARGURAS.length})`);
        try {
          const r = await medirPagina(x.base, pg, l, sinal);
          if (vez.current !== minha) return;
          achados.push(...lerRelatorio(r, pg, l));
          if (r.falhaAxe) limites.push(`${pg}, ${l}px: o verificador axe não rodou (${r.falhaAxe}).`);
          if (!r.foco.testado) limites.push(`${pg}, ${l}px: o foco não foi testado porque a janela não estava em uso.`);
        } catch (e) {
          if (vez.current !== minha) return;
          limites.push(`${pg}, ${l}px: sem medição (${(e as Error).message}).`);
        }
      }
    if (vez.current !== minha) return;
    setNav(achados);
    setLimitesNav(limites);
  }

  /** Fim de uma tentativa ainda atual: limpa o andamento, leva o foco ao resultado e diz como terminou. */
  function terminar(minha: number, falhou: boolean) {
    if (vez.current !== minha) return;
    setAndamento('');
    setTimeout(() => resultado.current?.focus(), 0);
    anunciar(
      falhou ? 'A revisão não terminou. Veja a mensagem de erro.' : 'Revisão concluída. O resultado está abaixo.',
    );
  }

  async function revisar() {
    const [minha, sinal] = novaVez();
    let falhou = false;
    setErro('');
    setNav([]);
    setFeitas([]);
    setLimitesNav([]);
    setAb(null);
    setAndamento('Lendo os arquivos');
    anunciar('Revisão em andamento.');
    try {
      let x: AberturaRevisao;
      if (modo === 'prototipo' && projeto) {
        const r = await api.previa({ ...projeto, versoes: [] });
        x = {
          sessao: null,
          raiz: `Protótipo “${projeto.nome}”`,
          ...r,
          achados: [],
          git: false,
          limites: ['O protótipo foi medido no navegador, do jeito que é exportado.'],
        };
      } else x = modo === 'html' ? await api.revisarHtml(html, sinal) : await api.revisarPasta(pasta, sinal);
      if (vez.current !== minha) return;
      setAb(x);
      await medirTudo(x, minha, sinal);
    } catch (e) {
      if (vez.current === minha) setErro((e as Error).message);
      falhou = true;
    } finally {
      terminar(minha, falhou);
    }
  }

  async function medirDeNovo() {
    if (!ab) return;
    const [minha, sinal] = novaVez();
    let falhou = false;
    setErro('');
    try {
      setAndamento('Lendo os arquivos');
      const x = ab.sessao ? { ...ab, ...(await api.revisarDeNovo(ab.sessao, sinal)) } : ab;
      // Resposta de uma tentativa já parada ou trocada não sobrescreve a atual.
      if (vez.current !== minha) return;
      setAb(x);
      await medirTudo(x, minha, sinal);
    } catch (e) {
      if (vez.current === minha) setErro((e as Error).message);
      falhou = true;
    } finally {
      terminar(minha, falhou);
    }
  }

  async function desfazer(f: Feita) {
    if (!ab?.sessao) return;
    try {
      const r = await api.desfazer(ab.sessao, f.id);
      setAb({ ...ab, ...r.revisao });
      setFeitas((l) => l.filter((x) => x.id !== f.id));
      anunciar('Correção desfeita. O arquivo voltou ao que era.');
      resultado.current?.focus();
      setErro('');
    } catch (e) {
      // Sessão encerrada: o arquivo já mudou, então diz onde está a cópia do original.
      const fim = e instanceof ErroApi && e.status === 404 ? ` A cópia do original está em ${f.copia}.` : '';
      setErro((e as Error).message + fim);
    }
  }

  const todos = useMemo(() => (ab ? juntar([...ab.achados, ...nav]) : []), [ab, nav]);
  const lista = useMemo(
    () =>
      todos.filter(
        (a) =>
          (!filtro.prioridade || a.prioridade === filtro.prioridade) &&
          (!filtro.situacao || a.situacao === filtro.situacao) &&
          (!filtro.area || a.area === filtro.area),
      ),
    [todos, filtro],
  );
  const contagem = useMemo(() => {
    const c = { imprescindivel: 0, recomendada: 0, opcional: 0 };
    for (const a of todos) c[a.prioridade]++;
    return c;
  }, [todos]);
  // Resultado ou filtro novo: volta a mostrar só o primeiro bloco.
  useEffect(() => setMostrar(POR_VEZ), [todos, filtro]);
  // Depois de "Mostrar mais", o foco vai para o primeiro achado que apareceu.
  useEffect(() => {
    if (focarNo.current === null) return;
    listaAchados.current?.children[focarNo.current]?.querySelector<HTMLElement>('h3')?.focus();
    focarNo.current = null;
  }, [mostrar]);
  const limites = [...new Set([...(ab?.limites ?? []), ...limitesNav])];
  const conta = (p: Achado['prioridade']) => contagem[p];

  return (
    <div>
      <div class="folha larga">
        <h1>Revisar um site</h1>
        <p class="guia">A leitura não altera nada. Cada correção só é feita depois que você vê a mudança e autoriza.</p>
        <fieldset class="abas">
          <legend class="so-leitor">O que revisar</legend>
          {temProto && (
            <button
              type="button"
              aria-pressed={modo === 'prototipo'}
              disabled={ocupado}
              onClick={() => setModo('prototipo')}
            >
              Este protótipo
            </button>
          )}
          <button type="button" aria-pressed={modo === 'pasta'} disabled={ocupado} onClick={() => setModo('pasta')}>
            Pasta do computador
          </button>
          <button type="button" aria-pressed={modo === 'html'} disabled={ocupado} onClick={() => setModo('html')}>
            Código colado
          </button>
        </fieldset>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ocupado) void revisar();
          }}
        >
          {modo === 'pasta' && (
            <Campo
              rotulo="Caminho da pasta"
              ajuda="Lê HTML e CSS. Arquivos ocultos, como .env, ficam de fora."
              valor={pasta}
              mudar={setPasta}
              dica="C:\sites\meu-site"
            />
          )}
          {modo === 'html' && <Campo rotulo="Código HTML da página" valor={html} mudar={setHtml} linhas={8} />}
          <div class="acoes">
            <button
              ref={botaoRevisar}
              type="submit"
              class="forte"
              disabled={ocupado || (modo === 'pasta' && !pasta.trim()) || (modo === 'html' && !html.trim())}
            >
              Revisar
            </button>
            {ocupado && (
              <button type="button" onClick={parar}>
                Parar
              </button>
            )}
          </div>
        </form>
        <p class="andamento">{andamento}</p>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      {ab && (
        <div class="resultado">
          <div class="cabeca">
            <div>
              <h2 ref={resultado} tabIndex={-1}>
                {ocupado && !nav.length ? 'Resultado parcial' : 'Resultado'}
              </h2>
              <p class="ajuda">Resultado de: {ab.raiz}</p>
              <p>
                {conta('imprescindivel')} imprescindíveis, {conta('recomendada')} recomendadas, {conta('opcional')}{' '}
                opcionais em {ab.paginas.length} página(s).
              </p>
            </div>
            <div class="acoes">
              <button type="button" disabled={ocupado} onClick={() => void medirDeNovo()}>
                Revisar de novo
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  baixar(
                    new Blob([relatorioMarkdown(todos, ab.raiz, limites, new Date().toLocaleDateString('pt-BR'))], {
                      type: 'text/markdown',
                    }),
                    'revisao.md',
                  )
                }
              >
                Baixar relatório
              </button>
            </div>
          </div>
          <Aviso>
            Testes automáticos acham só uma parte dos problemas. Nenhum achado não quer dizer site acessível.
            <details>
              <summary>O que não foi verificado ({limites.length})</summary>
              <ul>
                {limites.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </details>
          </Aviso>
          {ab.git && (
            <Aviso tipo="atencao">
              Esta pasta usa Git. Guarde seu trabalho antes de corrigir. As correções mexem só no trecho mostrado.
              {(ab.gitMudados?.length ?? 0) > 0 && (
                <details class="git-mudados">
                  <summary>Arquivos do Git alterados e ainda não adicionados ({ab.gitMudados?.length})</summary>
                  <p class="ajuda">
                    Compara a pasta com o que foi adicionado no Git (git add), sem rodar o git. Não aparecem: o que já
                    foi adicionado, arquivos novos e arquivos ocultos.
                  </p>
                  <ul>
                    {ab.gitMudados?.slice(0, 20).map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                  {(ab.gitMudados?.length ?? 0) > 20 && <p>E mais {(ab.gitMudados?.length ?? 0) - 20}.</p>}
                </details>
              )}
            </Aviso>
          )}
          {feitas.length > 0 && (
            <section aria-label="Correções feitas">
              <h3 ref={tituloFeitas} tabIndex={-1}>
                Correções feitas
              </h3>
              <ul class="lista-limpa">
                {[...feitas].reverse().map((f) => (
                  <li key={f.id} class="sugestao">
                    <strong>{f.resumo}</strong>
                    <span class="ajuda">
                      {f.arquivo}. Cópia do original: {f.copia}
                    </span>
                    <button type="button" aria-label={`Desfazer: ${f.resumo}`} onClick={() => void desfazer(f)}>
                      Desfazer
                    </button>
                  </li>
                ))}
              </ul>
              <p class="ajuda">Use “Revisar de novo” para medir o efeito na tela.</p>
            </section>
          )}
          <div class="filtros">
            <Escolha
              rotulo="Prioridade"
              valor={filtro.prioridade}
              mudar={(v) => setFiltro({ ...filtro, prioridade: v })}
              opcoes={[['', 'Todas'], ...Object.entries(PRIORIDADE)]}
            />
            <Escolha
              rotulo="Situação"
              valor={filtro.situacao}
              mudar={(v) => setFiltro({ ...filtro, situacao: v })}
              opcoes={[
                ['', 'Todas'],
                ['confirmado', 'Confirmados'],
                ['hipotese', 'Hipóteses'],
              ]}
            />
            <Escolha
              rotulo="Área"
              valor={filtro.area}
              mudar={(v) => setFiltro({ ...filtro, area: v })}
              opcoes={[['', 'Todas'], ...Object.entries(AREAS)]}
            />
          </div>
          <p role="status" aria-live={ocupado ? 'off' : 'polite'} class="ajuda">
            {lista.length} de {todos.length} achados na lista.
            {lista.length > mostrar && ` Mostrando os primeiros ${mostrar}.`}
          </p>
          <ol class="achados" ref={listaAchados}>
            {lista.slice(0, mostrar).map((a) => (
              <li key={a.id} class={`achado ${a.prioridade}`}>
                <div class="etiquetas">
                  <span class={`etiqueta ${a.prioridade}`}>{PRIORIDADE[a.prioridade]}</span>
                  <span class="etiqueta">{a.situacao === 'confirmado' ? 'Confirmado' : 'Hipótese'}</span>
                  <span class="etiqueta">Confiança {CONFIANCA[a.confianca]}</span>
                  <span class="etiqueta">{AREAS[a.area]}</span>
                </div>
                <h3 tabIndex={-1}>{a.titulo}</h3>
                <p class="onde">
                  {a.arquivo}
                  {a.linha ? `, linha ${a.linha}` : ''}
                </p>
                <pre>{a.evidencia}</pre>
                <p>
                  <strong>Impacto:</strong> {a.impacto}
                </p>
                <p>
                  <strong>O que fazer:</strong> {a.recomendacao}
                </p>
                {a.correcao && ab.sessao && (
                  <button
                    type="button"
                    disabled={ocupado}
                    aria-label={`Ver correção: ${a.titulo}, ${a.arquivo}, linha ${a.linha ?? 1}`}
                    onClick={() => setCorrigindo(a)}
                  >
                    Ver correção
                  </button>
                )}
              </li>
            ))}
          </ol>
          {lista.length > mostrar && (
            <button
              type="button"
              onClick={() => {
                const n = Math.min(mostrar + POR_VEZ, lista.length);
                focarNo.current = mostrar;
                setMostrar(n);
                anunciar(`Mostrando ${n} de ${lista.length} achados.`);
              }}
            >
              Mostrar mais {Math.min(POR_VEZ, lista.length - mostrar)} ({lista.length - mostrar} restantes)
            </button>
          )}
          {!lista.length && !ocupado && (
            <p>{todos.length ? 'Nenhum achado com estes filtros.' : 'Nenhum problema encontrado por estes testes.'}</p>
          )}
        </div>
      )}
      {corrigindo && ab?.sessao && (
        <Corrigir
          a={corrigindo}
          sessao={ab.sessao}
          fechar={() => setCorrigindo(null)}
          pronto={(f, r) => {
            setFeitas((l) => [...l, f]);
            setAb({ ...ab, ...r });
            setCorrigindo(null);
            anunciar('Correção aplicada. Desfazer está disponível.');
            setTimeout(() => tituloFeitas.current?.focus(), 50);
          }}
        />
      )}
    </div>
  );
}

function Corrigir(p: {
  a: Achado;
  sessao: string;
  fechar: () => void;
  pronto: (f: Feita, r: Awaited<ReturnType<typeof api.aplicar>>['revisao']) => void;
}) {
  const c = p.a.correcao;
  const [texto, setTexto] = useState(c?.pedeTexto?.sugestao ?? '');
  // A mudança na tela e o texto que a gerou: Autorizo só vale quando os dois batem com o campo.
  const [visto, setVisto] = useState<{ texto: string; dif: LinhaDif[] } | null>(null);
  const dif = visto?.texto === texto ? visto.dif : null;
  const [erro, setErro] = useState('');
  const [fazendo, setFazendo] = useState(false);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(
      () =>
        api.verCorrecao(p.sessao, p.a.id, texto).then(
          (r) => {
            if (!vivo) return;
            setVisto({ texto, dif: r.dif });
            setErro('');
          },
          (e: Error) => {
            if (!vivo) return;
            setVisto(null);
            setErro(e.message);
          },
        ),
      250,
    );
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [texto, p.sessao, p.a.id]);
  if (!c) return null;
  const aplicar = async () => {
    setFazendo(true);
    try {
      const r = await api.aplicar(p.sessao, p.a.id, texto);
      p.pronto(r.feita, r.revisao);
    } catch (e) {
      setErro((e as Error).message);
      setFazendo(false);
    }
  };
  return (
    <Janela titulo={c.resumo} larga fechar={p.fechar}>
      <dl class="ficha">
        <dt>Arquivo</dt>
        <dd>{c.arquivo}</dd>
        <dt>Alcance</dt>
        <dd>{c.alcance}</dd>
        <dt>Risco</dt>
        <dd>{c.risco === 'baixo' ? 'Baixo' : 'Médio: confira a página depois'}</dd>
      </dl>
      {c.pedeTexto && <Campo rotulo={c.pedeTexto.rotulo} valor={texto} mudar={setTexto} />}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!dif && !erro && visto && <p class="ajuda">Atualizando a mudança…</p>}
      {dif && (
        <section class="dif" aria-label="Mudança proposta">
          {dif.map((l, i) => (
            <div key={`${l.tipo}-${l.n}-${i}`} class={l.tipo}>
              <span class="so-leitor">{l.tipo === 'sai' ? 'Sai: ' : l.tipo === 'entra' ? 'Entra: ' : ''}</span>
              <span class="n" aria-hidden="true">
                {l.tipo === 'sai' ? '-' : l.tipo === 'entra' ? '+' : ' '} {l.n}
              </span>
              <code>{l.texto}</code>
            </div>
          ))}
        </section>
      )}
      <p class="ajuda">Antes de gravar, uma cópia do arquivo é guardada na pasta “dados/copias”.</p>
      <div class="acoes">
        <button type="button" class="forte" disabled={!dif || fazendo} onClick={() => void aplicar()}>
          {fazendo ? 'Aplicando…' : 'Autorizo: aplicar esta mudança'}
        </button>
        <button type="button" onClick={p.fechar}>
          Cancelar
        </button>
      </div>
    </Janela>
  );
}
