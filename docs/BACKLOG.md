# Backlog

Ordem por risco e valor. Opinião nossa, ainda sem retorno de usuários.

## P0: antes de chamar de pronto

1. Teste com pessoas: donos de negócio, freelancers e quem usa leitor de tela e teclado. Roteiro pronto em [ROTEIRO-TESTE.md](ROTEIRO-TESTE.md); ninguém testou ainda.
2. Leitor de tela real (NVDA, VoiceOver).
3. Firefox, Safari, macOS e Linux. `TL_NAVEGADOR=firefox` já existe. Nesta máquina o Windows bloqueia o Firefox do Playwright, que não tem assinatura; falta uma máquina sem esse bloqueio e uma máquina Linux.
4. Nova avaliação de design por alguém de fora.

## P1

5. Mais composições. Desde 2026-12-07 cada composição varia as seções de baixo (como funciona, sobre, perguntas, chamada final) pela semente da direção; a abertura e as ofertas ficam fixas. Falta variar a abertura sem perder a distinção. As páginas internas seguem a composição no computador e no celular, pela medida geométrica; falta ver se pessoas percebem.
6. JSX, Vue e SCSS: a leitura sem correção existe desde 2026-12-07. Falta testar em projetos reais, ler Svelte e Astro e decidir se algum achado pode ter correção.
7. `tokens.json`: testado no Style Dictionary 5.8 em 2026-12-07. Falta o Figma (Tokens Studio ou variáveis).
8. Git: a lista confere conteúdo, mostra apagados e avisa o que não conferiu (2026-12-07). Falta: ler índice versão 4, SHA-256, índice dividido e worktree (hoje só avisam), e arquivos novos fora do Git.
9. Rodar `npm run format` e `npm run lint` numa máquina onde o Windows não bloqueie o `biome.exe`. As mudanças de 2026-12-05 foram formatadas à mão.
10. Imagens: ajustar o enquadramento. SVG fica recusado; só voltar a aceitar com um sanitizador mantido por terceiros e testado, e converter para PNG na entrada é alternativa. Imagens sem uso já podem ser apagadas com confirmação.
11. Nome antigo: se o nome mudar duas vezes sem a pessoa resolver o aviso, só o primeiro nome é procurado.
12. Achados leves da revisão visual de 2026-12-05: Coluna em 768px, cartões apertados no Índice, no Mapa e na Vitrine, e desenho liso no Balcão. Confirmar se as miniaturas em branco em `03-direcoes` são só da captura.
13. Integração contínua: `.github/workflows/ci.yml` existe desde 2026-12-07, mas ainda não rodou. Aceite: uma execução verde no GitHub, ou as falhas de formatação separadas num commit só mecânico.
14. Muitos achados travam a tela: 62 mil achados levam 7 s para filtrar e 1,45 GB. Aceite: no máximo 200 achados desenhados por vez com “Mostrar mais”; limite total no servidor com resumo por regra; filtro de volta a “Todas” abaixo de 300 ms com 62 mil achados.
15. A revisão trava o servidor durante a leitura (8 s com 40 páginas de 1,4 MB), e Parar só age depois. Aceite: ceder a vez entre arquivos e conferir o Parar a cada arquivo; Parar responde em menos de 1 s.
16. Memória: sessões de revisão guardam todos os achados (506 MB em 20) e prévias guardam até 40 sites. Aceite: limite por bytes, sessão sai pela menos usada, e medição antes e depois.
17. Prévia e app no mesmo `127.0.0.1`: cookies gravados por um site revisado chegam ao app e podem travá-lo (431). Script do site revisado pode navegar para fora. Aceite: prévia em outro endereço local (ex.: `127.0.0.2`) e documentar o limite da navegação.
18. Versões no limite de 30, todas manuais: a cópia “Antes de…” não é guardada, mas a tela diz que foi. Aceite: avisar e pedir confirmação.
19. Sair da aba Revisão perde a lista de correções e o Desfazer da tela (as cópias continuam em `dados/copias`, que nunca é limpa). Aceite: guardar a lista na sessão ou confirmar antes de sair.
20. Entrega: `ENTREGA.md` diz que não há fotos de terceiros mesmo com fotos; o ZIP leva imagens que nenhuma página mostra e o projeto inteiro (com notas internas). O pedido sugere “Logotipo em SVG”, que não é mais aceito. Aceite: texto certo e teste do ZIP.
21. Formato do projeto: sem fixtures de versões antigas e sem passo de migração. Aceite: fixtures em `tests/fixtures/projetos` abrindo e exportando no teste.
22. Revisão de pasta aceita caminho de rede (`\\servidor\pasta`), o que faz acesso pela rede. Aceite: recusar ou avisar.

Feito em 2026-12-05: aviso do nome antigo, lixeira com lista, imagens próprias, jargão fora da tela. Em 2026-12-07: leitura de JSX, Vue, SCSS e LESS; lista de mudanças do Git sem rodar o git; `tokens.json` no Style Dictionary; variação das seções de baixo dentro de cada composição.

## P2

23. IA opcional, com consentimento e aviso do que é enviado.
24. Exportar para React ou WordPress.
25. Persistência externa opcional.
26. Interface em outros idiomas.
