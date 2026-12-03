import type { Relatorio } from '../audit/navegador.ts';
import { ORIGEM_PREVIA } from './api.ts';

/** Abre a página em um quadro isolado, na largura pedida, e espera a medição. */
export function medirPagina(base: string, pagina: string, largura: number): Promise<Relatorio> {
  return new Promise((ok, falha) => {
    const id = crypto.randomUUID();
    const antes = document.activeElement;
    const q = document.createElement('iframe');
    q.title = 'Medição da página';
    q.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    // Sem esta permissão, o Chrome pode impedir o teste de foco do teclado.
    q.allow = 'focus-without-user-activation';
    q.className = 'quadro-medicao';
    q.style.width = `${largura}px`;
    q.src = `${base}${pagina.split('/').map(encodeURIComponent).join('/')}?__tl=medir&__id=${id}`;
    const fim = () => {
      removeEventListener('message', ouvir);
      clearTimeout(relogio);
      q.remove();
      if (antes instanceof HTMLElement) antes.focus({ preventScroll: true });
    };
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== ORIGEM_PREVIA || e.source !== q.contentWindow || e.data?.id !== id) return;
      fim();
      if (e.data.relatorio) ok(e.data.relatorio as Relatorio);
      else falha(new Error(e.data.erro ?? 'Sem resposta'));
    };
    const relogio = setTimeout(() => {
      fim();
      falha(new Error('a página não respondeu em 25 segundos'));
    }, 25_000);
    addEventListener('message', ouvir);
    document.body.append(q);
  });
}
