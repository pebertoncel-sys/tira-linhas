/** CSS do protótipo. Usa só os tokens; as composições mudam por classe. */
export const ESTILOS = `@import "tokens.css";

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--cor-fundo); color: var(--cor-texto); font: 400 var(--tam-1)/1.6 var(--fonte-corpo); overflow-wrap: break-word; }
h1, h2, h3, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
ul, ol { list-style: none; }
h1, h2 { font-family: var(--fonte-titulo); font-weight: var(--peso-titulo); font-stretch: var(--largura-titulo); letter-spacing: var(--espaco-letra-titulo); text-transform: var(--caixa-titulo); line-height: 1.06; text-wrap: balance; }
h1 { font-size: clamp(calc(var(--tam-3) * 1.05), 1.1rem + 4.6vw, calc(var(--tam-5) * 1.35)); }
h2 { font-size: clamp(var(--tam-3), 1rem + 2.6vw, calc(var(--tam-4) * 1.12)); }
h3 { font-size: var(--tam-2); font-weight: 650; line-height: 1.25; }
p { max-width: 66ch; text-wrap: pretty; }
h2 + p { margin-top: var(--esp-3); }
h3 + p { margin-top: var(--esp-2); }
a { color: var(--cor-acao); text-underline-offset: .2em; }
svg.arte { display: block; width: 100%; height: 100%; }
:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
main:focus { outline: none; }
.pular { position: absolute; left: -999px; top: 0; z-index: 9; background: var(--cor-texto); color: var(--cor-fundo); padding: var(--esp-3) var(--esp-4); }
.pular:focus { left: 0; }
.miolo { width: min(1180px, 100% - 2 * clamp(18px, 4vw, 56px)); margin-inline: auto; }
.secao { padding-block: clamp(var(--esp-5), 7vw, var(--esp-7)); }
.suave { color: var(--cor-texto-suave); }
.exemplo { display: inline-block; font-size: var(--tam-0); color: var(--cor-texto-suave); border: 1px dashed var(--cor-borda); padding: 0 .5em; border-radius: var(--raio); margin-bottom: var(--esp-3); justify-self: start; align-self: start; }
.hero--cartaz .exemplo, .azulejo.texto .exemplo { color: inherit; border-color: currentColor; }
.botao { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 10px 22px; border: var(--traco) solid var(--cor-acao); border-radius: var(--raio); background: var(--cor-acao); color: var(--cor-sobre-acao); font: 650 var(--tam-1)/1.2 var(--fonte-corpo); text-decoration: none; cursor: pointer; }
.botao:hover { background: var(--cor-acao-ponteiro); }
.botao:active { transform: translateY(1px); }
.botao[aria-disabled="true"] { opacity: .65; cursor: progress; }
.botao.leve { background: transparent; color: var(--cor-acao); }
.botao.leve:hover { background: var(--cor-superficie); }
.f-contorno .botao, .f-contorno .cartao { border-color: var(--cor-texto); box-shadow: var(--sombra); }
.f-redonda .botao { border-radius: 999px; }
.preco { font-weight: 650; white-space: nowrap; color: var(--cor-destaque); }

/* Topo */
.topo { border-bottom: var(--traco) solid var(--cor-linha); }
.topo .miolo { display: flex; flex-wrap: wrap; gap: var(--esp-2) var(--esp-5); align-items: center; justify-content: space-between; padding-block: var(--esp-3); }
.marca { font-family: var(--fonte-titulo); font-weight: var(--peso-titulo); font-stretch: var(--largura-titulo); font-size: var(--tam-2); color: inherit; text-decoration: none; line-height: 1.15; }
.topo ul { display: flex; flex-wrap: wrap; gap: 0 var(--esp-4); }
.topo li a { display: inline-flex; align-items: center; min-height: 44px; color: inherit; text-decoration: none; }
.topo li a:hover { text-decoration: underline; }
.topo li a[aria-current] { text-decoration: underline; text-decoration-thickness: 3px; }
.p-cartaz .topo { background: var(--cor-campo); color: var(--cor-sobre-campo); border: 0; }
.p-coluna .topo { border: 0; }
.p-coluna .topo .miolo { flex-direction: column; text-align: center; padding-top: var(--esp-5); }
.p-balcao .topo { background: var(--cor-superficie); }
.p-faixa .topo { background: var(--cor-texto); color: var(--cor-fundo); border: 0; }

/* Abertura */
.hero .chamada { display: flex; flex-wrap: wrap; gap: var(--esp-3); margin-top: var(--esp-5); }
.hero .apoio { font-size: var(--tam-2); line-height: 1.45; margin-top: var(--esp-4); }
.hero--coluna .miolo { display: grid; gap: var(--esp-5); }
.hero--coluna h1 { max-width: 18ch; }
.hero--coluna .nota { font-size: var(--tam-0); border-top: 3px solid var(--cor-destaque); padding-top: var(--esp-3); align-self: end; }
.hero--coluna .tira { height: clamp(120px, 22vw, 280px); margin-top: var(--esp-5); overflow: hidden; }
.hero--cartaz { background: var(--cor-campo); color: var(--cor-sobre-campo); padding-block: var(--esp-5) 0; overflow: hidden; }
.hero--cartaz h1 { font-size: clamp(calc(var(--tam-4) * .92), 1rem + 8vw, calc(var(--tam-5) * 2)); line-height: .98; max-width: 15ch; position: relative; z-index: 1; }
.hero--cartaz .apoio { max-width: 40ch; }
.hero--cartaz .quadro { height: clamp(220px, 40vw, 520px); margin-top: var(--esp-5); width: 100%; border-top: var(--traco) solid currentColor; }
.hero--cartaz .botao { background: var(--cor-sobre-campo); color: var(--cor-campo); border-color: var(--cor-sobre-campo); }
.hero--cartaz .botao.leve { background: transparent; color: var(--cor-sobre-campo); }
.hero--indice h1 { font-size: clamp(var(--tam-3), 1rem + 3.4vw, calc(var(--tam-5) * 1.1)); max-width: 24ch; }
.hero--indice .lista { margin-top: var(--esp-5); border-top: var(--traco) solid var(--cor-texto); }
.linha-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px var(--esp-4); padding-block: var(--esp-4); border-bottom: var(--traco) solid var(--cor-linha); color: inherit; text-decoration: none; position: relative; }
.linha-item .nome { font-family: var(--fonte-titulo); font-weight: var(--peso-titulo); font-stretch: var(--largura-titulo); font-size: clamp(var(--tam-2), 1rem + 2vw, var(--tam-4)); line-height: 1.1; }
a.linha-item:hover .nome { color: var(--cor-acao); text-decoration: underline; text-decoration-thickness: 2px; }
.linha-item .det { color: var(--cor-texto-suave); grid-column: 1; }
.hero--vitrine .grade { display: grid; gap: var(--esp-3); }
.azulejo { border-radius: var(--raio-grande); overflow: hidden; background: var(--cor-superficie); min-height: 150px; display: flex; flex-direction: column; color: inherit; text-decoration: none; }
.azulejo .img { flex: 1; min-height: 120px; }
.azulejo .leg { padding: var(--esp-3) var(--esp-4); font-weight: 650; }
a.azulejo:hover .leg { color: var(--cor-acao); text-decoration: underline; }
.azulejo.texto { padding: clamp(20px, 4vw, 48px); background: var(--cor-campo); color: var(--cor-sobre-campo); justify-content: end; }
.azulejo.texto .botao { background: var(--cor-sobre-campo); border-color: var(--cor-sobre-campo); color: var(--cor-campo); align-self: start; }
.hero--balcao { background: var(--cor-superficie); }
.hero--balcao .miolo { display: grid; gap: var(--esp-5); }
.painel { background: var(--cor-fundo); border: var(--traco) solid var(--cor-linha); border-radius: var(--raio-grande); padding: clamp(20px, 3vw, 36px); box-shadow: var(--sombra-alta); }
.painel form { margin-top: var(--esp-4); }
.painel h2 { font-size: var(--tam-3); }
.p-balcao .processo { background: var(--cor-superficie); }
.hero--faixa { padding: 0; border-bottom: var(--traco) solid var(--cor-texto); }
.hero--faixa .lado { padding: clamp(28px, 6vw, 88px) clamp(18px, 4vw, 56px); }
.hero--faixa .img { min-height: 240px; }
.hero--mapa .guia { display: grid; gap: var(--esp-3); margin-top: var(--esp-5); }
.atalho { display: block; border-top: var(--traco) solid var(--cor-texto); padding-block: var(--esp-3); color: inherit; text-decoration: none; }
.atalho strong { font-size: var(--tam-2); }
.atalho:hover strong { text-decoration: underline; }
.atalho strong, .atalho span { display: block; }

/* Ofertas */
.cab h2 + p, .cartao h3 + p { margin-top: 0; }
.cab { margin-bottom: var(--esp-5); align-content: start; display: grid; gap: var(--esp-2); }
.cartoes, .colunas { display: grid; gap: var(--esp-4); }
.cartao { display: grid; align-content: start; gap: var(--esp-2); border: var(--traco) solid var(--cor-linha); border-radius: var(--raio-grande); padding: var(--esp-4); background: var(--cor-superficie); }
.colunas > li { border-top: 3px solid var(--cor-destaque); padding-top: var(--esp-3); }
.colunas .preco, .zig .preco, .azulejo .preco { display: block; margin-top: var(--esp-2); }
.zig h3 { font-family: var(--fonte-titulo); font-weight: var(--peso-titulo); font-stretch: var(--largura-titulo); font-size: var(--tam-3); line-height: 1.1; }
.mosaico { display: grid; gap: var(--esp-3); }
.mosaico .azulejo p { font-weight: 400; }
.zig > li { display: grid; gap: var(--esp-4); align-items: center; }
.zig > li + li { margin-top: var(--esp-6); }
.zig .img { aspect-ratio: 4 / 3; overflow: hidden; border-radius: var(--raio-grande); }

/* Como funciona */
.numeros { counter-reset: n; display: grid; gap: var(--esp-5); }
.numeros > li { counter-increment: n; display: grid; grid-template-columns: 2.2ch 1fr; gap: 0 var(--esp-4); align-items: start; }
.numeros > li::before { content: counter(n); font-family: var(--fonte-titulo); font-weight: var(--peso-titulo); font-size: var(--tam-5); line-height: .9; color: var(--cor-destaque); }
.trilha { counter-reset: n; display: grid; }
.trilha > li { counter-increment: n; position: relative; padding: 0 0 var(--esp-5) 60px; }
.trilha > li::before { content: counter(n); position: absolute; left: 0; top: 0; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: var(--cor-acao); color: var(--cor-sobre-acao); font-weight: 650; z-index: 1; }
.trilha > li:not(:last-child)::after { content: ""; position: absolute; left: 18px; top: 38px; bottom: 0; border-left: 2px dashed var(--cor-borda); }

/* Sobre, perguntas e chamada */
.sobre--margem .miolo { display: grid; gap: var(--esp-4); }
.sobre--margem p { font-size: var(--tam-2); line-height: 1.5; }
.sobre--dividido .miolo { display: grid; gap: var(--esp-5); align-items: center; }
.sobre--dividido .img { aspect-ratio: 5 / 4; border-radius: var(--raio-grande); overflow: hidden; }
.sobre--frase { background: var(--cor-superficie); }
.sobre--frase p { font-family: var(--fonte-titulo); font-size: clamp(var(--tam-2), 1rem + 2vw, var(--tam-4)); line-height: 1.25; max-width: 30ch; margin-top: var(--esp-4); }
details { border-top: var(--traco) solid var(--cor-linha); }
details:last-of-type { border-bottom: var(--traco) solid var(--cor-linha); }
summary::-webkit-details-marker { display: none; }
summary::after { content: "+" / ""; font-size: var(--tam-2); line-height: 1; }
details[open] > summary::after { content: "−" / ""; }
summary { display: flex; justify-content: space-between; gap: var(--esp-4); list-style: none; padding: var(--esp-4) 0; font-weight: 650; cursor: pointer; min-height: 48px; }
details p { padding-bottom: var(--esp-4); }
.duas { display: grid; gap: var(--esp-5); }
.duas dt { font-weight: 650; margin-bottom: var(--esp-2); }
.acao--faixa { background: var(--cor-campo); color: var(--cor-sobre-campo); }
.acao--faixa .botao { background: var(--cor-sobre-campo); color: var(--cor-campo); border-color: var(--cor-sobre-campo); }
.acao--caixa .miolo > div { border: var(--traco) solid var(--cor-texto); border-radius: var(--raio-grande); padding: clamp(24px, 5vw, 64px); }
.acao--linha .miolo > div { border-top: 3px solid var(--cor-destaque); padding-top: var(--esp-5); }
.acao .botao { margin-top: var(--esp-4); }
.rodape { border-top: var(--traco) solid var(--cor-linha); padding-block: var(--esp-5); font-size: var(--tam-0); }
.rodape .miolo { display: flex; flex-wrap: wrap; gap: var(--esp-3) var(--esp-6); justify-content: space-between; }

/* Formulário e estados */
form { display: grid; gap: var(--esp-2); }
.campo { display: grid; gap: 6px; }
label { font-weight: 650; }
input, textarea, select { font: inherit; color: inherit; background: var(--cor-fundo); border: max(1px, var(--traco)) solid var(--cor-borda); border-radius: var(--raio); padding: 10px 12px; min-height: 48px; width: 100%; }
textarea { min-height: 120px; resize: vertical; }
[aria-invalid="true"] { border-color: var(--cor-erro); border-width: 2px; }
.erro { color: var(--cor-erro); min-height: 1.6em; }
.aviso:empty { display: none; }
.aviso { border: 2px solid var(--cor-borda); border-radius: var(--raio); padding: var(--esp-3) var(--esp-4); }
.aviso[data-tipo="erro"] { border-color: var(--cor-erro); }
.aviso[data-tipo="sucesso"] { border-color: var(--cor-sucesso); }
.ferramentas { margin-top: var(--esp-5); font-size: var(--tam-0); color: var(--cor-texto-suave); border: 1px dashed var(--cor-borda); border-radius: var(--raio); padding: var(--esp-3) var(--esp-4); }
.esqueleto { display: grid; gap: var(--esp-3); }
.esqueleto span { height: 64px; background: var(--cor-superficie); border-radius: var(--raio); animation: pulsa 1.2s ease-in-out infinite alternate; }
@keyframes pulsa { to { opacity: .45; } }
.migalha { font-size: var(--tam-0); margin-bottom: var(--esp-4); }
.detalhe { display: grid; gap: var(--esp-5); }
.detalhe .img { aspect-ratio: 4 / 3; border-radius: var(--raio-grande); overflow: hidden; }
[hidden] { display: none !important; }

@media (max-width: 719px) {
  .hero--vitrine .grade > div.azulejo:not(.texto) { display: none; }
  .hero--vitrine a.azulejo .img { flex: none; height: 120px; }
}
@media (min-width: 720px) {
  .p-indice .topo .miolo { display: grid; grid-template-columns: 1fr auto; }
  .hero--coluna .miolo { grid-template-columns: minmax(0, 1fr) 220px; }
  .hero--coluna .tira { grid-column: 1 / -1; }
  .p-coluna .miolo { max-width: 940px; }
  .hero--vitrine .grade { grid-template-columns: 1.4fr 1fr 1fr; grid-template-rows: repeat(2, minmax(250px, auto)); }
  .hero--vitrine .texto { grid-row: 1 / 3; }
  .hero--vitrine .grade > :nth-child(2) { grid-column: 2 / 4; }
  .hero--balcao .miolo { grid-template-columns: 1.25fr 1fr; align-items: center; }
  .hero--faixa .par { display: grid; grid-template-columns: 7fr 5fr; min-height: 480px; }
  .hero--faixa .lado { align-self: center; padding-left: max(clamp(18px, 4vw, 56px), calc((100vw - 1180px) / 2)); }
  .hero--mapa .guia { grid-template-columns: 1fr 1fr; }
  .cartoes { grid-template-columns: repeat(2, 1fr); }
  .colunas { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--esp-5); }
  .colunas:has(> :nth-child(4):last-child) { grid-template-columns: 1fr 1fr; }
  .mosaico { grid-template-columns: repeat(6, 1fr); }
  .mosaico > li { grid-column: span 2; }
  .mosaico > li:nth-child(4n + 1) { grid-column: span 4; }
  .mosaico > li:nth-child(4n) { grid-column: span 4; }
  .mosaico .azulejo { height: 100%; }
  .zig > li { grid-template-columns: 1fr 1fr; gap: var(--esp-6); }
  .zig > li:nth-child(even) .img { order: 2; }
  .sobre--margem .miolo { grid-template-columns: 1fr 2fr; }
  .sobre--dividido .miolo { grid-template-columns: 1fr 1fr; }
  .duas { grid-template-columns: 1fr 1fr; }
  .p-faixa .secao:not(.hero) > .miolo { display: grid; grid-template-columns: 4fr 8fr; gap: var(--esp-5); }
  .p-faixa .secao:nth-of-type(even):not(.acao--faixa) { background: var(--cor-superficie); }
  .p-faixa .secao .cartao { background: var(--cor-fundo); }
  .p-faixa .sobre--dividido .miolo { grid-template-columns: 5fr 7fr; }
  .p-faixa .sobre--dividido .miolo > .img { grid-column: 1; grid-row: 1; }
  .trilha.larga { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--esp-4); }
  .trilha.larga > li { padding: 60px 0 0; }
  .trilha.larga > li:not(:last-child)::after { left: 46px; right: -12px; top: 18px; bottom: auto; border: 0; border-top: 2px dashed var(--cor-borda); }
  .detalhe { grid-template-columns: 1fr 1fr; align-items: start; }
  .contato { display: grid; grid-template-columns: 1fr 1.2fr; gap: var(--esp-6); align-items: start; }
}
@media (min-width: 940px) {
  .hero--indice .miolo { display: grid; grid-template-columns: 5fr 7fr; grid-template-rows: repeat(3, auto) 1fr; column-gap: var(--esp-6); }
  .hero--indice .miolo > * { grid-column: 1; }
  .hero--indice .miolo > .lista { grid-column: 2; grid-row: 1 / span 4; margin-top: 0; }
  .hero--indice .miolo > .chamada { align-self: start; }
  .hero--cartaz h1 { max-width: none; }
  .hero--cartaz .miolo { display: grid; grid-template-columns: 1fr auto; column-gap: var(--esp-5); align-items: end; }
  .hero--cartaz .miolo > :is(.exemplo, h1) { grid-column: 1 / -1; }
  .hero--cartaz .miolo > .chamada { grid-column: 2; }
  .hero--cartaz .quadro { height: clamp(200px, 24vw, 340px); }
  .p-coluna .secao:is(.ofertas, .processo, .perguntas) > .miolo { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: var(--esp-5); }
  .p-coluna .sobre--margem .miolo { grid-template-columns: 230px minmax(0, 1fr); }
  .p-coluna .secao:not(.hero) h2 { font-size: var(--tam-3); }
  .p-coluna .colunas { grid-template-columns: 1fr; }
  .p-faixa .secao:not(.hero) .cab { position: sticky; top: var(--esp-4); align-self: start; margin-bottom: 0; }
  body.p-mapa { display: grid; grid-template-columns: 250px minmax(0, 1fr); align-items: start; }
  .p-mapa .topo { position: sticky; top: 0; height: 100vh; border: 0; border-right: var(--traco) solid var(--cor-linha); background: var(--cor-superficie); }
  .p-mapa .topo .miolo { flex-direction: column; align-items: start; justify-content: start; padding-top: var(--esp-5); }
  .p-mapa .topo ul { flex-direction: column; }
  .p-mapa .rodape { grid-column: 2; }
  .p-mapa .hero { padding-top: var(--esp-6); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
.sem-movimento *, .sem-movimento *::before { animation: none !important; scroll-behavior: auto !important; }
`;

export const SCRIPT = `// Comportamento do protótipo. Nenhum dado sai desta página.
(function () {
  function simulacao() {
    var s = document.querySelector('[data-simular]');
    return s ? s.value : 'sucesso';
  }
  Array.prototype.forEach.call(document.querySelectorAll('form[data-prototipo]'), function (form) {
    var aviso = form.querySelector('.aviso');
    var botao = form.querySelector('button');
    var rotulo = botao.textContent;
    var enviando = false;
    form.noValidate = true;
    var campos = Array.prototype.slice.call(form.querySelectorAll('[required]'));
    function conferir(c) {
      var erro = document.getElementById(c.id + '-erro');
      var texto = '';
      if (!c.value.trim()) texto = 'Preencha este campo: ' + form.querySelector('label[for="' + c.id + '"]').textContent.toLowerCase() + '.';
      c.setAttribute('aria-invalid', texto ? 'true' : 'false');
      erro.textContent = texto;
      return !texto;
    }
    campos.forEach(function (c) {
      // Ao digitar, e não ao sair do campo: se o aviso sumisse no clique, o botão sairia do lugar.
      c.addEventListener('input', function () { if (c.getAttribute('aria-invalid') === 'true') conferir(c); });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (enviando) return;
      aviso.textContent = '';
      var ruins = campos.filter(function (c) { return !conferir(c); });
      if (ruins.length) { ruins[0].focus(); return; }
      enviando = true;
      botao.setAttribute('aria-disabled', 'true');
      botao.textContent = 'Enviando…';
      setTimeout(function () {
        enviando = false;
        botao.removeAttribute('aria-disabled');
        botao.textContent = rotulo;
        if (simulacao() === 'erro') {
          aviso.dataset.tipo = 'erro';
          aviso.textContent = 'O envio falhou nesta simulação. Seus dados continuam aqui: tente de novo.';
        } else {
          aviso.dataset.tipo = 'sucesso';
          aviso.textContent = 'Simulação concluída. Nada foi enviado: este é um protótipo.';
          form.reset();
        }
      }, 700);
    });
  });
  var lista = document.querySelector('[data-lista]');
  if (lista) {
    var busca = document.getElementById('busca');
    var estado = document.getElementById('estado-lista');
    var itens = Array.prototype.slice.call(lista.children);
    var esqueleto = document.querySelector('.esqueleto');
    function limpo(t) { return t.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); }
    function mostrar() {
      var modo = simulacao();
      esqueleto.hidden = modo !== 'carregando';
      estado.textContent = '';
      lista.hidden = modo === 'carregando' || modo === 'erro';
      if (modo === 'carregando') { estado.textContent = 'Carregando ofertas…'; return; }
      if (modo === 'erro') { estado.textContent = 'Não foi possível carregar as ofertas nesta simulação. Escolha outro estado para voltar.'; return; }
      var q = limpo(busca.value);
      var n = 0;
      itens.forEach(function (li) {
        var sim = modo !== 'vazio' && limpo(li.textContent).indexOf(q) >= 0;
        li.hidden = !sim;
        if (sim) n++;
      });
      if (!n) estado.textContent = q ? 'Nada encontrado para “' + busca.value + '”. Tente outra palavra.' : 'Nenhuma oferta no momento.';
      else if (q) estado.textContent = n + (n === 1 ? ' oferta encontrada.' : ' ofertas encontradas.');
    }
    busca.addEventListener('input', mostrar);
    document.querySelector('[data-simular]').addEventListener('change', mostrar);
  }
})();
`;
