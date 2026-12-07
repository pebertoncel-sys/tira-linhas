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
8. Git: a lista de mudanças sem rodar o git existe desde 2026-12-07 (índice versões 2 e 3, SHA-1). Falta: índice versão 4, SHA-256, worktree e submódulo, arquivos novos fora do Git e teste no navegador da lista na tela.
9. Rodar `npm run format` e `npm run lint` numa máquina onde o Windows não bloqueie o `biome.exe`. As mudanças de 2026-12-05 foram formatadas à mão.
10. Imagens: apagar do disco as que nenhum projeto usa (hoje “Remover” só tira do projeto, para o Desfazer funcionar), ajustar o enquadramento e aceitar SVG limpo em vez de recusar.
11. Nome antigo: se o nome mudar duas vezes sem a pessoa resolver o aviso, só o primeiro nome é procurado.
12. Achados leves da revisão visual de 2026-12-05: Coluna em 768px, cartões apertados no Índice, no Mapa e na Vitrine, e desenho liso no Balcão. Confirmar se as miniaturas em branco em `03-direcoes` são só da captura.

Feito em 2026-12-05: aviso do nome antigo, lixeira com lista, imagens próprias, jargão fora da tela. Em 2026-12-07: leitura de JSX, Vue, SCSS e LESS; lista de mudanças do Git sem rodar o git; `tokens.json` no Style Dictionary; variação das seções de baixo dentro de cada composição.

## P2

13. IA opcional, com consentimento e aviso do que é enviado.
14. Exportar para React ou WordPress.
15. Persistência externa opcional.
16. Interface em outros idiomas.
