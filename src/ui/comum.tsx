import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';

export function Campo(p: {
  rotulo: string;
  ajuda?: string | undefined;
  valor: string;
  mudar: (v: string) => void;
  linhas?: number;
  dica?: string;
  erro?: string | undefined;
}) {
  const id = useId();
  const comum = {
    id,
    value: p.valor,
    placeholder: p.dica,
    'aria-describedby': [p.ajuda && `${id}-a`, p.erro && `${id}-e`].filter(Boolean).join(' ') || undefined,
    'aria-invalid': p.erro ? true : undefined,
    onInput: (e: Event) => p.mudar((e.currentTarget as HTMLInputElement).value),
  };
  return (
    <div class="campo">
      <label for={id}>{p.rotulo}</label>
      {p.linhas ? <textarea rows={p.linhas} {...comum} /> : <input type="text" {...comum} />}
      {p.ajuda && (
        <span class="ajuda" id={`${id}-a`}>
          {p.ajuda}
        </span>
      )}
      {p.erro && (
        <span class="erro-campo" id={`${id}-e`}>
          {p.erro}
        </span>
      )}
    </div>
  );
}

export function Escolha(p: {
  rotulo: string;
  valor: string;
  mudar: (v: string) => void;
  opcoes: [string, string][];
  ajuda?: string;
}) {
  const id = useId();
  return (
    <div class="campo">
      <label for={id}>{p.rotulo}</label>
      <select id={id} value={p.valor} onChange={(e) => p.mudar(e.currentTarget.value)}>
        {p.opcoes.map(([v, t]) => (
          <option key={v} value={v} selected={v === p.valor}>
            {t}
          </option>
        ))}
      </select>
      {p.ajuda && <span class="ajuda">{p.ajuda}</span>}
    </div>
  );
}

export function Marcar(p: { rotulo: string; valor: boolean; mudar: (v: boolean) => void }) {
  return (
    <label class="marcar">
      <input type="checkbox" checked={p.valor} onChange={(e) => p.mudar(e.currentTarget.checked)} />
      <span>{p.rotulo}</span>
    </label>
  );
}

export function Regua(p: {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  texto: string;
  mudar: (v: number) => void;
}) {
  const id = useId();
  return (
    <div class="campo regua">
      <label for={id}>{p.rotulo}</label>
      <input
        id={id}
        type="range"
        min={p.min}
        max={p.max}
        step={p.passo}
        value={p.valor}
        aria-valuetext={p.texto}
        onInput={(e) => p.mudar(Number(e.currentTarget.value))}
      />
      <span class="ajuda">{p.texto}</span>
    </div>
  );
}

export function Aviso(p: { tipo?: 'erro' | 'atencao' | 'ok' | 'nota'; children: ComponentChildren }) {
  const tipo = p.tipo ?? 'nota';
  return (
    <div class={`aviso ${tipo}`} role={tipo === 'erro' ? 'alert' : undefined}>
      {p.children}
    </div>
  );
}

/** Janela nativa: prende o foco, fecha com Esc e devolve o foco ao sair. */
export function Janela(p: { titulo: string; fechar: () => void; larga?: boolean; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    const origem = document.activeElement;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
      // Depois de fechar, o foco volta para quem abriu a janela.
      setTimeout(() => {
        if (origem instanceof HTMLElement && origem.isConnected && document.activeElement === document.body)
          origem.focus();
      }, 0);
    };
  }, []);
  return (
    <dialog ref={ref} class={p.larga ? 'larga' : ''} aria-labelledby={id} onClose={p.fechar}>
      <div class="janela-topo">
        <h2 id={id}>{p.titulo}</h2>
        <button type="button" class="leve" onClick={() => ref.current?.close()}>
          Fechar
        </button>
      </div>
      {p.children}
    </dialog>
  );
}

const SANDBOX = 'allow-scripts allow-same-origin allow-forms';

/** Mostra o site em uma largura real e reduz para caber, sem mudar o desenho. */
export function Quadro(p: {
  src: string;
  largura: number;
  altura: number;
  titulo: string;
  miniatura?: boolean;
  refQuadro?: { current: HTMLIFrameElement | null };
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  useEffect(() => {
    const c = caixa.current;
    if (!c) return;
    const medir = () => setEscala(Math.min(1, c.clientWidth / p.largura));
    medir();
    const o = new ResizeObserver(medir);
    o.observe(c);
    return () => o.disconnect();
  }, [p.largura]);
  return (
    <div
      ref={caixa}
      class="quadro"
      style={{ height: `${p.altura * escala}px` }}
      {...(p.miniatura ? { 'aria-hidden': true, inert: true } : {})}
    >
      <iframe
        ref={p.refQuadro}
        src={p.src}
        title={p.titulo}
        sandbox={SANDBOX}
        tabIndex={p.miniatura ? -1 : 0}
        style={{ width: `${p.largura}px`, height: `${p.altura}px`, transform: `scale(${escala})` }}
      />
    </div>
  );
}

/** Área que rola para o lado e aceita as setas do teclado. */
export function Rolavel(p: { rotulo: string; children: ComponentChildren }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: quem usa teclado precisa do foco para rolar
    <section class="rolavel" aria-label={p.rotulo} tabIndex={0}>
      {p.children}
    </section>
  );
}
