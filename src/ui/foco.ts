/** Diz em texto o que acabou de acontecer, na tela e para leitor de tela. */
let relogio: ReturnType<typeof setTimeout>;
export function anunciar(texto: string): void {
  const el = document.getElementById('anuncio');
  if (!el) return;
  clearTimeout(relogio);
  el.textContent = '';
  setTimeout(() => {
    el.textContent = texto;
  }, 60);
  relogio = setTimeout(() => {
    el.textContent = '';
  }, 8000);
}

/**
 * Quando o elemento em foco some ou é desativado, o navegador joga o foco para o começo da página.
 * Aqui o foco vai para o bloco mais próximo que ainda existe.
 */
export function vigiarFoco(): void {
  let trilha: HTMLElement[] = [];
  const lembrar = () => {
    const a = document.activeElement;
    if (!(a instanceof HTMLElement) || a === document.body) return;
    trilha = [];
    for (let e: HTMLElement | null = a; e && e !== document.body; e = e.parentElement) trilha.push(e);
  };
  addEventListener('focusin', lembrar);
  addEventListener(
    'pointerdown',
    () => {
      trilha = [];
    },
    true,
  );
  addEventListener('click', lembrar, true);
  let espera: ReturnType<typeof setTimeout>;
  const conferir = () => {
    const [alvo, ...pais] = trilha;
    const perdido = document.activeElement === document.body || document.activeElement === alvo;
    if (!alvo || !perdido) return;
    if (alvo.isConnected && !alvo.matches(':disabled')) return;
    const vivo = pais.find((e) => e.isConnected && e.getClientRects().length > 0);
    if (!vivo) return;
    if (!vivo.hasAttribute('tabindex')) vivo.tabIndex = -1;
    vivo.focus({ preventScroll: true });
  };
  new MutationObserver(() => {
    clearTimeout(espera);
    espera = setTimeout(conferir, 40);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
}
