// Medidor colocado na página dentro da prévia. Mede a tela real e envia o resultado
// só para a janela do Tira-linhas. Não envia nada para a internet.
(() => {
  const parametros = new URLSearchParams(location.search);
  const medir = parametros.get('__tl') === 'medir';
  const erros = [];
  addEventListener(
    'error',
    (e) => {
      const alvo = e.target;
      if (alvo && alvo !== window && alvo.tagName)
        erros.push(`Recurso não carregou: ${alvo.src || alvo.href || alvo.tagName}`);
      else erros.push(e.message);
    },
    true,
  );
  addEventListener('unhandledrejection', (e) => erros.push(`Promessa rejeitada: ${e.reason}`));
  const bloqueados = new Set();
  document.addEventListener('securitypolicyviolation', (e) => {
    if (/^https?:/.test(e.blockedURI)) bloqueados.add(e.blockedURI);
  });
  const pai = window.parent;
  const enviar = (m) => pai !== window && pai.postMessage({ fonte: 'tira-linhas', ...m }, '*');

  function caminho(el) {
    const partes = [];
    let x = el;
    while (x && x !== document.body && partes.length < 4) {
      let p = x.tagName.toLowerCase();
      if (x.id) {
        partes.unshift(`${p}#${x.id}`);
        break;
      }
      if (typeof x.className === 'string' && x.className.trim()) p += `.${x.className.trim().split(/\s+/)[0]}`;
      partes.unshift(p);
      x = x.parentElement;
    }
    return partes.join(' > ');
  }
  const visivel = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };

  function medirLargura() {
    const largura = document.documentElement.clientWidth;
    const total = document.documentElement.scrollWidth;
    const culpados = [];
    if (total > largura + 1)
      for (const el of document.body.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.right > largura + 1 && visivel(el) && culpados.length < 5) {
          const dono = el.parentElement;
          const cortado = dono && getComputedStyle(dono).overflowX !== 'visible';
          if (!cortado) culpados.push(`${caminho(el)} (vai até ${Math.round(r.right + scrollX)}px)`);
        }
      }
    return { largura, total, culpados };
  }

  function medirAlvos() {
    const pequenos = [];
    for (const el of document.querySelectorAll(
      'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[onclick]',
    )) {
      if (!visivel(el)) continue;
      const r = el.getBoundingClientRect();
      const emTexto = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
      const fora = r.bottom < 0 || r.right < 0;
      if (!emTexto && !fora && (r.width < 24 || r.height < 24) && pequenos.length < 8)
        pequenos.push(`${caminho(el)} (${Math.round(r.width)}×${Math.round(r.height)}px)`);
    }
    return pequenos;
  }

  function medirFoco() {
    const semFoco = [];
    let testado = true;
    let naoPegou = 0;
    const antes = document.activeElement;
    const ver = (el) => {
      const s = getComputedStyle(el);
      return [
        s.outlineStyle,
        s.outlineWidth,
        s.boxShadow,
        s.borderColor,
        s.borderWidth,
        s.backgroundColor,
        s.textDecorationLine,
        s.color,
      ].join('|');
    };
    const lista = [
      ...document.querySelectorAll(
        'a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select,textarea,summary,[tabindex]',
      ),
    ]
      .filter((e) => e.tabIndex >= 0 && visivel(e))
      .slice(0, 120);
    for (const el of lista) {
      const a = ver(el);
      el.focus({ preventScroll: true });
      if (document.activeElement !== el) {
        naoPegou++;
        continue;
      }
      // Sem foco de verdade nesta janela, o teste daria falso resultado.
      if (!document.hasFocus()) {
        testado = false;
        break;
      }
      const s = getComputedStyle(el);
      const contorno = s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) > 0;
      if (!contorno && ver(el) === a && semFoco.length < 8) semFoco.push(caminho(el));
      el.blur();
    }
    if (antes?.focus) antes.focus({ preventScroll: true });
    return { semFoco, total: lista.length, testado: testado && (lista.length === 0 || naoPegou < lista.length) };
  }

  async function relatorio() {
    const base = { largura: medirLargura(), alvos: medirAlvos(), foco: medirFoco(), linhas: [] };
    for (const p of document.querySelectorAll('p')) {
      if (!visivel(p) || p.textContent.length < 160) continue;
      const tam = Number.parseFloat(getComputedStyle(p).fontSize);
      const letras = p.getBoundingClientRect().width / (tam * 0.48);
      if (letras > 100 && base.linhas.length < 4)
        base.linhas.push(`${caminho(p)} (cerca de ${Math.round(letras)} letras por linha)`);
    }
    let axe = null;
    let falhaAxe = '';
    try {
      if (!window.axe) throw new Error('o verificador axe não carregou');
      const r = await window.axe.run(document, { resultTypes: ['violations', 'incomplete'], reporter: 'v2' });
      const enxuto = (v) => ({
        id: v.id,
        impacto: v.impact,
        ajuda: v.help,
        tags: v.tags,
        nos: v.nodes.slice(0, 5).map((n) => ({
          alvo: n.target.join(' '),
          html: n.html.slice(0, 220),
          resumo: (n.failureSummary || '').slice(0, 300),
        })),
        quantos: v.nodes.length,
      });
      axe = { violacoes: r.violations.map(enxuto), duvidas: r.incomplete.map(enxuto), versao: r.testEngine.version };
    } catch (e) {
      falhaAxe = String(e.message || e);
    }
    return { ...base, axe, falhaAxe, erros: erros.slice(0, 10), bloqueados: [...bloqueados].slice(0, 10) };
  }

  const pronto = () => {
    enviar({ tipo: 'pagina', caminho: location.pathname.split('/').slice(2).join('/'), titulo: document.title });
    if (!medir) return;
    const id = parametros.get('__id');
    setTimeout(() => {
      relatorio().then(
        (r) => enviar({ tipo: 'relatorio', id, relatorio: r }),
        (e) => enviar({ tipo: 'relatorio', id, erro: String(e) }),
      );
    }, 450);
  };
  if (document.readyState === 'complete') pronto();
  else addEventListener('load', pronto);
})();
