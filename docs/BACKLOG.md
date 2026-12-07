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
9. Formatação e lint. Desde 2026-12-07 (terceira rodada) o `biome.exe` roda nesta máquina. `biome ci` aponta os mesmos 32 erros e 2 avisos do CI de `7d86106` (formatação em 23 arquivos, ordem de imports em 7, duas regras de lint; os avisos são `innerText` em `fluxo.test.ts`); esta rodada não acrescentou nenhum. Corrigidos depois, na mesma rodada: `biome check --write` (formatação e imports) e duas correções à mão; `biome ci` passa, com os 2 avisos de `innerText` mantidos de propósito (`textContent` incluiria texto escondido). Falta: separar num commit só mecânico e ver o CI verde. `biome ci .` na pasta inteira trava em `.manus/`, pasta fora do Git.
10. Imagens: ajustar o enquadramento. SVG fica recusado; só voltar a aceitar com um sanitizador mantido por terceiros e testado, e converter para PNG na entrada é alternativa. Imagens sem uso já podem ser apagadas com confirmação.
11. Nome antigo: se o nome mudar duas vezes sem a pessoa resolver o aviso, só o primeiro nome é procurado.
12. Achados leves da revisão visual de 2026-12-05: Coluna em 768px, cartões apertados no Índice, no Mapa e na Vitrine, e desenho liso no Balcão. Confirmar se as miniaturas em branco em `03-direcoes` são só da captura.
13. Integração contínua: `.github/workflows/ci.yml` rodou depois do envio de `7d86106` e reprovou no `biome ci`. Os 32 erros foram corrigidos localmente (ver 9); não foi enviado. Aceite: uma execução verde no GitHub.
14. ~~Muitos achados travam a tela.~~ Feito em 2026-12-07: 200 achados por vez com “Mostrar mais”; o servidor lista até 1000 (100 por regra) e resume o resto por regra. Com 62 mil achados na tela, voltar a “Todas” levou 11 ms (antes 8,3 s). Ver AVALIACAO.
15. ~~A revisão trava o servidor.~~ Feito em 2026-12-07: a análise cede a vez e confere o Parar a cada arquivo. Servidor parado no máximo 0,2 s (antes 5,4 s); Parar no meio responde em 50 ms (antes 4,5 s). Código colado: feito em 2026-12-07, a análise roda numa thread à parte, uma por vez, e Parar a encerra; servidor parado no máximo 21 ms (antes 697 ms) com 5,5 milhões de caracteres.
16. Memória. Sessões de revisão: feito em 2026-12-07, orçamento de 64 MB, sai a menos usada e por último a que tem correção feita; 20 sessões retêm 1 MB (antes 498 MB). Prévias: feito em 2026-12-07, orçamento estimado de 32 MB além do limite de 40; sai a menos usada; prévia de pasta conta só o caminho; uma prévia maior que o orçamento é recusada com 413. 40 códigos colados de 5,9 milhões de caracteres retêm cerca de 11 MB (antes cerca de 225 MB).
17. Prévia e app no mesmo `127.0.0.1`: cookies gravados por um site revisado chegam ao app e podem travá-lo (431). Script do site revisado pode navegar para fora. Aceite: prévia em outro endereço local (ex.: `127.0.0.2`) e documentar o limite da navegação.
18. Versões no limite de 30, todas manuais: a cópia “Antes de…” não é guardada, mas a tela diz que foi. Aceite: avisar e pedir confirmação.
19. Sair da aba Revisão perde a lista de correções e o Desfazer da tela (as cópias continuam em `dados/copias`, que nunca é limpa). Aceite: guardar a lista na sessão ou confirmar antes de sair.
20. Entrega: `ENTREGA.md` diz que não há fotos de terceiros mesmo com fotos; o ZIP leva imagens que nenhuma página mostra e o projeto inteiro (com notas internas). O pedido sugere “Logotipo em SVG”, que não é mais aceito. Aceite: texto certo e teste do ZIP.
21. Formato do projeto: sem fixtures de versões antigas e sem passo de migração. Aceite: fixtures em `tests/fixtures/projetos` abrindo e exportando no teste.
22. ~~Revisão de pasta aceita caminho de rede.~~ Feito em 2026-12-07: `\\servidor\pasta`, `//servidor/pasta` e `\\?\UNC\…` são recusados antes de qualquer acesso ao disco, na tela e na linha de comando; atalho local que leva à rede também, depois do `realpath`. Falta: unidade mapeada (`Z:`) e `subst` não são detectadas; o caso do atalho não tem teste (sem permissão para criar atalho nesta máquina).

Feito em 2026-12-05: aviso do nome antigo, lixeira com lista, imagens próprias, jargão fora da tela. Em 2026-12-07: leitura de JSX, Vue, SCSS e LESS; lista de mudanças do Git sem rodar o git; `tokens.json` no Style Dictionary; variação das seções de baixo dentro de cada composição.

## P2

23. IA opcional, com consentimento e aviso do que é enviado.
24. Exportar para React ou WordPress.
25. Persistência externa opcional.
26. Interface em outros idiomas.
