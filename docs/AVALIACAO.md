# Avaliação

Executado em 2026-12-03 e repetido em 2026-12-04 e 2026-12-05, no Windows 11, com Node 26.13.1, Chrome e Edge.

## Verificações

| Comando                                              | Resultado                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm ci` em cópia nova                               | Passou; 0 vulnerabilidades conhecidas no `npm audit`                                 |
| `npm run format`                                     | Passou até 2026-12-04; bloqueado de 2026-12-05 até a segunda rodada de 2026-12-07    |
| `npm run lint`                                       | Passou até 2026-12-04; bloqueado de 2026-12-05 até a segunda rodada de 2026-12-07    |
| `biome ci` (2026-12-07, terceira rodada)             | Passa depois da correção mecânica; antes, 32 erros e 2 avisos, os do CI de `7d86106` |
| `npm run typecheck`                                  | Passou                                                                               |
| `npm test`                                           | 150 de 150 (2026-12-07, depois do teste de parar na fila)                            |
| `npm run build`                                      | Passou                                                                               |
| `npm run test:e2e`                                   | 35 de 35 no Chrome 158 e 35 de 35 no Edge (2026-12-07, terceira rodada)              |
| `npm run audit -- tests/fixtures/site-com-problemas` | Relatório gerado; código de saída 1, como esperado                                   |
| Servidor em porta própria                            | Tela: 200. API sem código: 403                                                       |

Falhas encontradas no caminho e corrigidas: `npm test` falhava em cópia nova por faltar o build; a etapa Protótipo ficou sem título principal em tela estreita; a revisão com a opção de Git podia executar comando da pasta.

Revisão visual: capturas do aplicativo em 360, 768 e 1366px, e das sete composições em 375 e 1280px. Vi todas as composições e parte das telas de cada tamanho. Não vi cada captura de 768 e 1366px depois da última mudança.

## Mudança de 2026-12-03: páginas internas e nome da marca

- Linha de base, antes de mudar: typecheck e lint sem erro; 67 de 67; 17 de 17. Nenhuma falha anterior.
- Nome antigo em seção destravada: ocorria. Corrigido no texto automático.
- Páginas internas, só estrutura, em 1280px: 24 de 84 pares iguais antes; 0 de 84 depois.
- Faixas: título de oferta espremido em 175px. Corrigido.
- Palavra do título partida nas páginas internas: nenhuma, em sete composições, todas as letras e quatro larguras, com os textos de exemplo.
- Achadas por estes testes na própria mudança e corrigidas: rolagem lateral em Cartaz (320px) e Vitrine (1280px).
- No celular (375px), várias páginas internas ainda se pareciam: quase só mudavam cor e tamanho. Tratado na mudança de 2026-12-04, abaixo.
- Edge usa o mesmo motor do Chrome. Não vale como teste de Firefox ou Safari.

## Mudança de 2026-12-04: páginas internas no celular e no tablet

Executado no Windows 11, Node 26.13.1, Chrome. Edge não foi repetido nesta rodada.

- Linha de base, antes de mudar: `git diff --check`, typecheck e lint sem erro; 70 de 70; 24 de 24.
- Teste de distinção ampliado para 320, 375, 768 e 1280px, com imagem, ação, altura e posição vertical. Na primeira execução, as cinco páginas reprovaram: em 320 e 375px a maioria dos 21 pares não tinha nenhum sinal; em 768px, vários pares também.
- Cada composição ganhou um empilhamento próprio até 939px: Coluna estreita com imagem em tira; Cartaz como pôster, com imagem de ponta a ponta e formulário em faixa; Índice com miniatura e itens em duas colunas; Vitrine com painel e imagem quadrada; Balcão com ações em largura total e lista em uma coluna; Faixas com o texto em banda; Mapa com um fio que guia texto, lista e formulário.
- Só imagens mudam de ordem visual. Links, campos e botões seguem a ordem do código.
- Depois: 0 pares abaixo de dois sinais, nas cinco páginas e quatro larguras. Sem rolagem lateral e sem título espremido.
- Teste novo: axe (WCAG 2.2 AA e boas práticas) nas quatro páginas internas das sete composições, em 320 e 1280px, e nenhum controle fora da tela. Achou contraste baixo na marca de exemplo do Cartaz, criada nesta mudança; corrigido.
- Vi as capturas de 375px de Cartaz (contato), Índice (ofertas) e Mapa (contato). As outras 32 foram geradas e não vistas uma a uma.
- Medida geométrica não prova que pessoas percebem a diferença. Falta o roteiro com pessoas.

## Mudança de 2026-12-05: tarefas A a G

Branch `melhorias-1`, Windows 11, Node 26.13.1. Chrome 158.0.8127.108 e Edge 158.0.4370.61.

- Linha de base, antes de mudar: `npm ci` com 117 pacotes; typecheck sem erro; 70 de 70; 25 de 25 no Chrome.
- Edge: 25 de 25 em 2026-12-05, antes das mudanças. A falha de 2026-12-04 não se repetiu. A causa provável, a atualização do Edge instalada nesse dia, não foi provada.
- `npm run format` e `npm run lint` não rodaram. O Controle Inteligente de Aplicativos do Windows bloqueia o `biome.exe` instalado pelo `npm ci`, que não tem assinatura (`spawnSync … UNKNOWN`). Não mexi na configuração de segurança. A formatação foi feita à mão, seguindo o `biome.json`. Falta rodar o Biome numa máquina sem esse bloqueio.
- A, nome antigo da marca: o Protótipo lista onde o nome antigo ainda aparece, com seção, campo e página. Dá para trocar um por um ou todos, ou manter; tudo se desfaz. Três testes de unidade: maiúscula, acento (inclusive decomposto), palavra inteira, meio de frase, projeto salvo e reaberto, projeto antigo sem o campo. Um teste no navegador.
- B, jargão: “Briefing” virou “Pedido” e “tokens” virou “cores e medidas” na tela. O teste das telas em 360, 768 e 1366px procura os termos no texto visível e nos rótulos. Alternativa não usada: “Sua ideia”.
- C, lixeira: lista com a data da exclusão, Restaurar e Apagar de vez com janela de confirmação. Três testes de servidor: volta byte a byte, apagar sem `confirmo: true` é recusado, item fora do padrão é recusado, não passa por cima de projeto existente. Um teste no navegador, só com teclado e axe. O axe achou um rótulo que não continha o texto visível em “Mover para a lixeira”, falha que já existia; corrigido.
- D, imagens próprias: seis testes de unidade e dois de servidor. Cobrem tipo pelo conteúdo, extensão falsa, SVG com script, evento, link externo, conteúdo embutido e ENTITY, alt obrigatório, decorativa com `alt=""`, alt hostil escapado, créditos e projeto com imagem inválida. Um teste no navegador cobre envio, recusa, prévia e ZIP com `CREDITOS-IMAGENS.md`. Achado no caminho e corrigido: a prévia não se atualizava quando só as imagens mudavam.
- E, revisão visual: na seção seguinte.
- F, Firefox e Linux: não executado. Não há Firefox nesta máquina nem o Firefox do Playwright (`ms-playwright` não existe). O WSL só tem a distribuição interna do Docker Desktop. Rodar exigiria baixar o Firefox do Playwright ou uma imagem Linux, e isso não foi autorizado. O código ficou pronto: `TL_NAVEGADOR=firefox`. Sem o navegador, a suíte para com “o Firefox do Playwright não abriu: Executable doesn't exist…”. Depois, com autorização, baixei o Firefox do Playwright (build 1572, 354 MB em disco). Ele também não roda: o executável não tem assinatura, o Windows recusa (`spawn UNKNOWN`; ao abrir direto, “configuração lado a lado incorreta”), e a suíte para na conferência inicial. Testar o Firefox exige outra máquina ou mudar o Controle Inteligente de Aplicativos, o que não foi feito.
- G, falha do navegador: `tests/e2e/conferir-navegador.ts` roda antes da suíte. Com `TL_NAVEGADOR=nao-existe`, sai em cerca de 6 s, com código 1 e uma única mensagem, depois de tentar duas vezes com 4 s de intervalo. Quando abre, mostra o navegador e a versão.
- Depois: typecheck sem erro; build passou; 84 de 84; 28 de 28 no Chrome; 28 de 28 no Edge.

## Mudança de 2026-12-07: leitura de JSX, Vue, SCSS e LESS

- `src/audit/fontes.ts` lê esses arquivos sem compilar. No JSX, as expressões `{…}` viram texto fixo e componentes (`<Image>`) não contam como tags do HTML. No Vue, só o `<template>` é lido, e `:alt` e `@click` contam como atributos. No SCSS e no LESS, o aninhamento é achatado (com `&` e `@media`); variáveis, mixins e laços são ignorados.
- Só regras que valem num pedaço de página: imagem sem alt, campo sem rótulo, controle sem nome, tabindex positivo, clique sem teclado, links; no estilo, foco apagado, largura fixa, letra pequena, animação e `!important`. Tudo sai como hipótese, sem correção, com aviso de que foi lido antes de compilar. As linhas são as do arquivo original.
- Testes: seis de unidade e um de servidor (pasta com JSX, Vue, SCSS e Svelte; o SCSS não é alterado; Svelte aparece no limite).
- Resultado: typecheck sem erro; 91 de 91; 28 de 28 no Chrome 158. Edge não foi repetido nesta mudança. `format` e `lint` continuam bloqueados pelo Windows; formatado à mão.
- Não testado em projeto real de React ou Vue. JSX com `<` dentro de texto, como `a < b` fora de chaves, pode gerar leitura errada.

## Mudança de 2026-12-07: lista de mudanças do Git sem rodar o git

- `server/git.ts` lê `.git/index` (versões 2 e 3, SHA-1) e compara cada arquivo com a pasta: tamanho e data; se diferem, o SHA-1 do conteúdo, com e sem CRLF. A tela de revisão mostra a lista dentro do aviso de Git.
- Prova de que nada roda: um teste lê `server/git.ts` e `server/pasta.ts` e confirma que não importam `child_process` nem outro módulo além de `node:crypto`, `node:fs/promises` e `node:path`. Outro monta um repositório com filtro `clean`, `smudge` e `core.fsmonitor` que gravariam `PROVA.txt`; o arquivo não aparece, e a lista avisa que o filtro pode causar erro. O teste do servidor com Git hostil também confere a lista.
- Comparação com o `git status` real (rodado só pelo teste) em repositório com arquivo mudado, mudado com o mesmo tamanho, apagado, só com a data nova e novo fora do Git: as listas batem.
- Índice montado à mão: versões 2 e 3 lidas; versão 4, lixo e índice cortado recusados; caminho `../fora.txt` e `.env` ignorados. `.git` em arquivo (worktree) só gera aviso.
- Resultado: typecheck sem erro; 97 de 97; 28 de 28 no Chrome 158. Na primeira rodada, o teste da lixeira no navegador estourou o tempo (30 s); passou nas duas rodadas do arquivo sozinho e na suíte inteira em seguida. Falha intermitente, causa não achada. Edge não repetido.
- A lista na tela não tem teste no navegador.

## Mudança de 2026-12-07: `tokens.json` no Style Dictionary

- Com autorização, instalei o Style Dictionary 5.8.0 (licença Apache-2.0) numa pasta temporária fora do projeto, sem scripts de instalação. Não virou dependência do projeto.
- Gerei o `tokens.json` de 19 direções (seis sementes) e montei CSS e JavaScript com os grupos `css` e `js` padrão. Nenhum erro ou aviso. Os 608 valores saíram iguais aos do arquivo: cores em hex, medidas em px e fontes.
- Achado e corrigido: as fontes do `tokens.json` sempre caíam em `sans-serif`, até as serifadas, como Newsreader. Agora usam a mesma reserva do CSS gerado (`Georgia, Times New Roman, serif`).
- Dois testes de unidade novos: reserva das fontes e formato DTCG (cor em objeto sRGB coerente com o hex, medida em px). O teste não roda o Style Dictionary; essa conferência foi feita à parte e não se repete sozinha.
- Resultado: typecheck sem erro; 99 de 99; 28 de 28 no Chrome 158. Figma não testado.

## Mudança de 2026-12-07: variação dentro de cada composição

- Duas opções consideradas: variar a abertura (mais visível, mas mexe no que o teste de distinção mede) ou variar as seções de baixo. Fiquei com a mais simples, a segunda.
- `ALTERNATIVAS` em `src/core/site.ts`: para cada composição, duas opções de formato em até quatro seções, só as que combinam com ela. A semente da direção escolhe; a mesma direção dá sempre o mesmo site. Seção travada continua como está.
- A abertura e as ofertas não mudam. As páginas internas medidas no teste de distinção também não.
- Testes: dois de unidade (opções válidas, abertura e ofertas fixas, ao menos quatro combinações por composição, mesma semente dá o mesmo site, semente estranha não quebra). Um no navegador: todas as combinações de cada composição, em 320 e 1280px, com axe e sem rolagem lateral.
- Vi as capturas `variacao-*` do Cartaz, do Mapa e da Coluna. No Cartaz, “Sobre” dividido punha um terceiro desenho seguido; troquei a opção por nota na margem. Não vi as capturas das outras composições.
- Resultado: typecheck sem erro; 101 de 101; 29 de 29 no Chrome 158, incluindo a distinção. Edge não repetido.

## Teste instável: destravar pelo teclado, 2026-12-07

Falha: “destravar pelo teclado atualiza o nome antigo” esperava “Sobre Forno Novo” e leu “Sobre Padaria Aurora”. Aconteceu uma vez no Edge local e uma no CI em `f61bc22` (job `navegador`, `fluxo.test.ts:478`). O artefato `capturas` não ajuda: esse teste não tira captura. Sozinho, o teste passou 20 de 20 no Chrome; com os três testes anteriores, 8 de 8.

Causa confirmada, no teste: ao trocar de tela, o app leva o foco para o conteúdo (`#conteudo`) num `useEffect`, que roda depois da pintura; medido, o foco chega de 2 a 6 ms depois que o clique volta para o teste (12 de 12 vezes, Chrome e Edge). O teste apertava Enter no resumo da seção logo depois do clique; quando o foco do app chegava entre o foco do resumo e a tecla, a seção não abria, o Space ia para uma caixa escondida sem erro, e o título ficava o antigo. Reproduzido encenando essa ordem: seção fechada e “Sobre Padaria Aurora”, o mesmo valor do CI. O app está certo: levar o foco ao conteúdo é intencional, e uma pessoa não tecla em 6 ms.

Correção, só no teste: depois de cada troca de tela, espera o foco chegar a `#conteudo` antes de teclar; antes do Space, confere que a caixa está visível, para a falha dizer que a seção não abriu. Nenhum prazo aumentado. Depois: o teste passou 10 de 10 sozinho no Chrome e 10 de 10 no Edge; navegador 35 de 35 no Chrome e no Edge; `npm test` 147 de 147; typecheck, build e `biome ci` sem erros. Depois, num contêiner Docker local (Debian 12, Node 22.18.0, Chrome 158.0.8127.107; não é o runner do GitHub): o teste passou 15 de 15 sozinho, navegador 35 de 35, `npm test` 149 de 149, typecheck, build e `biome ci .` sem erros. No GitHub Actions, a execução 47941346314 em `f681dd0` passou nos quatro jobs (`conferir` em 22.x, 22.18.0 e 24.x; `navegador`).

Risco parecido, não confirmado: em “lista do Git” (`fluxo.test.ts`, perto da linha 700), o fim da revisão leva o foco ao resultado com `setTimeout(0)`, e o teste aperta Enter no resumo logo depois. Investigado com uma sonda que repete os passos do teste e registra a ordem na página (Windows, Chrome 158, Node 26.13.1): 33 de 33 vezes o foco foi ao “Resultado” de 4 a 7 ms depois de o andamento ficar vazio, e o teste só focou o resumo de 299 a 344 ms depois; a lista abriu nas 33. A corrida não se reproduziu; o teste não mudou.

## Item 15 do backlog, 2026-12-07: código colado

Causa confirmada: `revisar/html` (`server/app.ts`) chamava `revisarArquivos` direto, sobre um arquivo só. Ceder a vez entre arquivos, como na pasta, não ajuda. Medido com 5,5 milhões de caracteres: cerca de 600 ms de análise, dos quais cerca de 320 ms são a leitura do HTML pelo parse5, uma chamada só que não dá para dividir sem trocar o leitor. Dividir as regras deixaria ao menos esses 320 ms parados.

Mudança: a mesma análise (`revisarArquivos`, `limitarTotal`, sem `destino-ausente` e sem correção) roda numa thread do Node (`server/colado-tarefa.ts`, chamada por `server/colado.ts`). `src/audit` não mudou. Uma análise por vez, em fila, como antes, para a memória não multiplicar. Parar usa o contrato que já existia: a conexão fecha, o sinal aborta, a thread é encerrada (ela só lê) e o pedido termina com 499, como na pasta. O limite de 6 MB do corpo e a verificação de texto vazio vêm antes e não mudaram.

Testes (`tests/unit/servidor.test.ts`): com código colado de 5,5 milhões de caracteres, o servidor não pode ficar 200 ms ou mais sem atender e pelo menos três pedidos independentes precisam terminar durante a análise. Os achados têm de ser iguais aos da análise direta, na mesma ordem, no código grande (com resumos por regra) e em `tests/fixtures/site-com-problemas/index.html`. Parar no meio encerra a thread e o pedido seguinte funciona. Com o código anterior, o primeiro reprovou com 655 ms parado. Limite de 200 ms: abaixo do parse5 sozinho (cerca de 320 ms), então voltar a analisar na thread principal reprova; folga de cerca de dez vezes sobre o medido depois, para máquinas mais lentas.

Medição: mesma máquina (Intel i5-13450HX, 15,7 GiB, Windows 11); Node 26.13.1; servidor em outro processo; corpo de 5,86 MB; 5 repetições; pedido independente (`GET /`) a cada 20 ms durante a análise.

| Medida                                        | Antes        | Depois                                    |
| --------------------------------------------- | ------------ | ----------------------------------------- |
| Duração total do pedido                       | 643 a 697 ms | 743 a 799 ms                              |
| Maior parada do servidor                      | 634 a 697 ms | 18 a 21 ms                                |
| Maior espera de um pedido independente        | 612 a 674 ms | 2 a 5 ms                                  |
| Achados                                       | 155          | 155, iguais aos da análise direta (teste) |
| Pico de RSS acima do início, primeira análise | 332 MB       | 382 MB                                    |

O pedido ficou cerca de 100 ms mais lento: a thread nova e a cópia do texto para ela. O pico de memória sobe cerca de 50 MB (a thread tem memória própria) e volta ao fim. Entradas inválidas iguais antes e depois: vazio 400, sem `html` 400, acima de 6 MB 413.

Verificações: typecheck; `npm test` 149 de 149; build; `biome ci` sem erros fora de `.manus/` (2 avisos antigos; os JSON dessa pasta, fora do Git, fazem o Biome falhar por dentro); navegador 35 de 35 no Chrome e 35 de 35 no Edge; `git diff --check`.

Depois, em contêiner Docker local (Debian 12, Node 22.18.0): `npm test` 149 de 149 e a thread com arquivo `.ts` funcionou; parar enquanto espera na fila não abriu thread e a análise seguinte rodou normalmente (3 de 3, por sonda). No GitHub Actions, a execução 47941346314 em `f681dd0` passou. Depois disso, teste permanente para parar na fila (`servidor.test.ts`): o segundo pedido espera atrás do primeiro, é parado, sai da fila sem abrir thread, `interrompidas` não muda e o pedido seguinte funciona. Para observar isso, `analisesColadas` ganhou `naFila` e `iniciadas`, só contadores. Sem a conferência do sinal antes de abrir a thread, o teste reprova. Passou 5 de 5 no Windows com Node 26.13.1; `npm test` 150 de 150 no Windows e no contêiner com Node 22.18.0.

## Item 16 do backlog, 2026-12-07: memória das prévias

Causa confirmada: `vivas` (`server/previa.ts`) limitava só a quantidade, em 40. Origens: site gerado do protótipo (só textos; imagens e fontes são lidas do disco a cada pedido), código colado (até 6 MB, limite do corpo do pedido) e pasta (só o caminho).

Uso observado: site gerado de 48 mil a 120 mil caracteres (9 a 20 arquivos, quatro composições, conteúdo curto e com 300 itens), de 0,1 a 0,25 MB estimados; código colado máximo, cerca de 12 MB estimados.

Mudança: orçamento estimado de 32 MB para todas as prévias, além do limite de 40; sai a usada há mais tempo; a recém-registrada nunca sai. Estimativa, não medição: 2 bytes por caractere de nomes e textos, mais 64 bytes por arquivo e 200 por prévia; prévia de pasta conta só o caminho. O total é somado de novo a cada registro, sem contador acumulado. Uma prévia maior que o orçamento sozinha é recusada com 413 e mensagem, sem endereço; pela API isso não acontece hoje, porque o corpo do pedido já é limitado a 6 MB. A tela mostra esses erros no aviso de erro existente, com `role="alert"`. O acesso renova a ordem antes de qualquer espera: um pedido em andamento quando a prévia sai termina com o arquivo inteiro, e ela não volta para a lista. O isolamento da prévia (outra porta, CSP, Host) não mudou. Escolha de 32 MB e não 64 MB: cabem dois códigos colados máximos ou as 40 prévias de sites gerados; o custo é que código colado grande e antigo sai antes e mostra “Esta prévia não existe mais. Gere de novo.”.

Testes: `tests/unit/previa.test.ts` (6): orçamento em bytes, menos usada, limite de quantidade, recusa acima do orçamento, prévia de pasta e pedido em andamento durante o descarte (o descarte é disparado no evento `request` do servidor, depois que ele já achou a prévia). Com o código anterior, o teste do orçamento reprovou (a mais antiga ainda respondia 200). Cada parte da correção desfeita sozinha faz um teste reprovar (5 de 5: orçamento, renovar ao usar, recusa, quantidade, renovar só depois da leitura).

Medição (mesma máquina das outras; Node 26.13.1; `--expose-gc`; heap mais memória externa depois do coletor; 3 execuções, valores iguais nas três; textos criados com `JSON.parse`, como chegam pela API):

| Cenário                                         | Antes                               | Depois                                         |
| ----------------------------------------------- | ----------------------------------- | ---------------------------------------------- |
| 40 códigos colados de 1 milhão de caracteres    | 38,2 MB retidos, 40 prévias         | 15,4 MB, 16 prévias, 32,0 MB estimados         |
| 40 códigos colados de 5,9 milhões de caracteres | cerca de 225 MB retidos, 40 prévias | cerca de 11,4 MB, 2 prévias, 23,6 MB estimados |

A estimativa fica no dobro do medido porque esses textos são ASCII (1 byte por caractere no V8); com acentos fora do Latin-1, chegaria perto. RSS não foi medido.

Verificações: typecheck; `npm test` 147 de 147; build; `biome ci` sem erros (2 avisos antigos); navegador 35 de 35 no Chrome e 35 de 35 no Edge; `git diff --check`.

## Item 22 do backlog, 2026-12-07: caminho de rede

Escolhido entre os limites restantes por ser o de maior valor e menor risco: o app promete só ler o computador da pessoa, e `abrirPasta` (`server/pasta.ts`), única entrada de caminho da tela e da linha de comando, aceitava `\\servidor\pasta`. `path.isAbsolute` aceita caminho UNC, e o `realpath` já fazia o acesso pela rede.

Mudança: caminho que começa com duas barras (`\\`, `//`, inclusive `\\?\UNC\`) é recusado com mensagem própria antes de qualquer acesso; o resultado do `realpath` passa pela mesma conferência. Teste novo em `pasta.test.ts`, só com loopback: sem a correção reprovou (“Pasta não encontrada”, ou seja, o caminho foi tentado); com ela passa, e uma pasta local continua abrindo. A conferência depois do `realpath` não tem teste. Também é recusado `\\?\C:\…`, forma longa de caminho local, rara de digitar. Unidade mapeada e `subst` não são detectadas.

Verificações depois da mudança: typecheck; `npm test` 141 de 141; `biome ci` sem erros (2 avisos antigos); navegador 35 de 35 no Chrome. No Edge, uma execução teve 34 de 35: “destravar pelo teclado atualiza o nome antigo” mostrou o nome antigo; o teste não toca no código mudado e passou 5 de 5 sozinho no Edge. A mesma falha derrubou o CI em `f61bc22` (execução 47932086023, Linux, Chrome 158.0.8127.88); a causa está em “Teste instável: destravar pelo teclado”.

## Terceira rodada de manutenção de 2026-12-07: itens 14, 15 e 16 do backlog

Ponto de partida: `melhorias-1` em `7d86106`, sem mudanças locais além da pasta `.manus/` (fora do Git, não mexida). Cinco investigações em paralelo, só lendo e medindo: tela com muitos achados, servidor durante a revisão, memória das sessões, riscos da mudança e testes. Cada achado usado aqui foi conferido no código ou medido.

Causas confirmadas:

- **#14**: desenhar 62 mil itens na tela é o custo (montar a lista leva 61 ms e filtrar 1 ms; voltar a “Todas” leva 7,8 s).
- **#15**: `revisarArquivos` analisava todos os arquivos de uma vez, sem ceder a vez; o Parar só era visto no fim. Um arquivo leva até cerca de 250 ms (o limite de leitura é 1,5 MB), então ceder a vez a cada arquivo basta.
- **#16**: as sessões saíam por ordem de chegada, não de uso, e cada uma guardava todos os achados (cerca de 25 MB com 62 mil).

Mudanças:

- Servidor: a análise roda um arquivo por vez, cede a vez (`setImmediate`) e confere o Parar entre eles. `src/audit` continua sem `node:`; a pausa vem de quem chama. Só a revisão mais nova de uma sessão grava o resultado.
- Servidor: no máximo 1000 achados listados, 100 por regra, do mais grave para o menos grave. O resto vira um resumo por regra no fim, sem correção, e a lista de limites diz quantos foram listados de quantos.
- Sessões: usar uma sessão a renova; o conjunto tem orçamento estimado de 64 MB e máximo de 20; sai a menos usada, e por último a que tem correção feita. A sessão em uso nunca sai.
- Tela: 200 achados por vez e “Mostrar mais”, que leva o foco ao primeiro item novo e anuncia quantos aparecem. Trocar o filtro volta ao primeiro bloco. O relatório baixado continua com todos os achados.
- Tela: se o Desfazer falha porque a sessão terminou, a mensagem diz onde está a cópia do original. Sem teste automático.

Testes novos: `tests/unit/escala.test.ts` (4), três em `pasta.test.ts`, dois em `servidor.test.ts` e um de navegador (paginação, foco e axe). Cada correção foi desfeita sozinha, uma por vez, e o teste correspondente reprovou nas 12 (ceder a vez, conferir o Parar, pausa por arquivo, guarda da revisão mais nova, limite total, resumo por arquivo, renovar ao usar, orçamento em bytes, prioridade de quem tem correção, 200 por vez, foco no primeiro novo, filtro volta ao começo). O teste do Parar não pegava a falta da conferência por arquivo; foi reforçado (Parar a 1/4 do tempo deve responder em menos de 1/3 do total) e passou a pegar.

Medições (Windows 11, i5-13450HX, 16 GB, Node 26.13.1, Chrome 158; mesmos scripts e dados antes e depois, no mesmo dia; a linha de base foi medida nesta rodada antes da mudança):

| Caso                                                                                | Antes                                            | Depois                                                                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Tela, 300 páginas de 10 KB: voltar a “Todas” (5 execuções)                          | média 8 269 ms, mediana 7 756 ms; 62 136 achados | média 13,9 ms, mediana 13,6 ms; 753 achados                                                 |
| O mesmo, com o limite do servidor desligado só para medir a paginação (3 execuções) | —                                                | média 11,3 ms com 62 136 achados; 200 itens na tela; 47 MB de heap na página (antes 258 MB) |
| Tela, 15 páginas: voltar a “Todas” (5 execuções)                                    | média 277 ms; 3 141 achados                      | média 12,9 ms; 495 achados                                                                  |
| Servidor, 40 páginas de 1,4 MB: maior parada (5 execuções)                          | média 5 422 ms                                   | média 203 ms                                                                                |
| Parar pedido 1 s depois do início (5 execuções)                                     | média 4 543 ms                                   | média 50 ms                                                                                 |
| Parar pedido aos 50 ms (5 execuções)                                                | média 4,9 ms                                     | média 4,0 ms                                                                                |
| 20 sessões da pasta de 300 páginas, memória retida pela API (3 execuções)           | 498,5 MB                                         | 1,0 MB                                                                                      |
| O mesmo, com o limite do servidor desligado só para medir o orçamento (3 execuções) | —                                                | 21,5 MB                                                                                     |

A queda de memória com o limite ligado vem quase toda do limite de achados; o orçamento em bytes, sozinho, levou de 498,5 para 21,5 MB. A revisão de 40 páginas grandes levou 5,2 s em vez de 5,6 s, com 506 achados em vez de 7 038.

Biome: nesta rodada o `biome.exe` rodou. `biome ci` aponta 32 erros e 2 avisos, os mesmos do CI de `7d86106`, conferido rodando o biome numa cópia de `7d86106` com e sem os arquivos desta rodada (em LF, como no CI). Na pasta inteira, `biome ci .` trava com erro interno do biome em `.manus/`, pasta que não está no Git. Com `core.autocrlf=true`, três arquivos não mexidos acusam formatação só por fim de linha CRLF na cópia local.

Correção do biome, pedida depois do relatório: `biome check --write` em `src`, `server`, `tests`, `scripts`, `docs`, `.github` e `README.md` (formatação e ordem de imports, 29 arquivos), mais duas correções à mão: `fontes.ts` sem atribuição dentro de `return void (...)` e `tokens.test.ts` com `forEach` em bloco. `biome ci` passa; ficam 2 avisos de `innerText` em `fluxo.test.ts`, mantidos porque `textContent` incluiria texto escondido. Nenhum arquivo de licença, gerado ou de dependência mudou. O CI no GitHub não foi visto verde: nada foi enviado.

Limites conhecidos, não resolvidos:

- O código colado (até 6 MB, um arquivo) ainda era analisado de uma vez; resolvido depois, ver “Item 15 do backlog: código colado”.
- As prévias (`vivas`) ainda não tinham limite em bytes; resolvido depois, ver “Item 16 do backlog: memória das prévias”.
- Achados do navegador de arquivos cujos achados de código foram resumidos podem aparecer de novo na lista.
- Depois de aplicar ou desfazer uma correção, a lista volta aos 200 primeiros.
- O orçamento de 64 MB é uma estimativa pelo tamanho dos textos, não medição da memória.
- Os testes de navegador completos rodaram antes de quatro ajustes pequenos (texto do limite no código colado, quebra de linha em dois trechos, atribuição de `vez` sem expressão). Depois deles rodaram `npm test`, o typecheck e os quatro testes de navegador da revisão.

## Segunda rodada de manutenção de 2026-12-07

Ponto de partida: `melhorias-1` em `17aa430`, limpa e igual a `origin/melhorias-1`. Quatro revisões feitas por agentes, em paralelo e só lendo: acessibilidade e uso, segurança e privacidade, desempenho, testes e compatibilidade. Cada achado usado aqui foi conferido no código.

Corrigido, cada um com teste que reprova sem a correção (conferido desfazendo a correção):

- **Imagem reaproveitada podia ser apagada.** Enviar de novo uma imagem que já estava guardada havia mais de 24 horas não renovava a data; “Imagens sem uso” a listava e apagava, mesmo em uso num projeto aberto. Agora a data é renovada, e apagar passa pela fila dos projetos. Problema criado na rodada anterior.
- **Projeto voltava da lixeira sozinho.** Um salvamento atrasado de outra janela recriava o projeto que acabara de ir para a lixeira. Agora o servidor recusa com 409 e a tela oferece “Salvar como cópia”. Lixeira e restaurar entraram na fila.
- **Projeto aberto de arquivo não era gravado.** Aparecia “Salvo”, mas sumia ao voltar à lista. Agora é gravado antes de abrir; o campo de arquivo é limpo para aceitar o mesmo arquivo de novo.
- **“Autorizo” podia aplicar um texto que a pessoa não viu.** Por 250 ms depois de digitar, a mudança na tela era a do texto anterior. Agora a mudança antiga some ao digitar e o botão só volta quando a nova aparece.
- **Fim da revisão não era anunciado.** “Revisão em andamento.” ficava até 8 s depois do fim. Agora a tela diz “Revisão concluída” ou que não terminou. “Revisar de novo” limpa o erro antigo.
- **Coluna, páginas internas abaixo de 940px.** “Como funciona” no Sobre começava fora da coluna (31px em vez de 96px em 768px; 18px em vez de 42px em 320px). O teste das páginas internas agora confere a margem.

Testes: as URLs `file://` dos testes de navegador usam `pathToFileURL` (antes quebrariam no Linux). O teste de imagens sem uso cria o próprio projeto e passa sozinho. `scripts/` entrou no typecheck. A captura `03-direcoes` usa tela alta: as miniaturas em branco eram artefato da captura de página inteira, não defeito (reproduzido: rolando até elas, as quatro aparecem).

CI: `.github/workflows/ci.yml`, só validação, com permissão de leitura e ações fixadas por SHA (conferidos com `git ls-remote`). **Não rodou ainda**: não foi enviado ao GitHub. Não validei o YAML com ferramenta; nesta máquina não há validador.

Format e lint: o log Code Integrity do Windows registra os eventos 3033 e 3077 bloqueando `biome.exe` 2.6.10, que não tem assinatura digital, com o Controle Inteligente de Aplicativos em modo de aplicação. É limite desta máquina, não do projeto. Não executados aqui.

Medições da revisão de desempenho (Windows 11, i5-13450HX, 16 GB, Node 26.13.1; uma execução quando não indicado). Nada disso foi alterado nesta rodada; ficam como linha de base:

| Caso                                                                        | Resultado                                                             |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 300 páginas de 10 KB (abaixo do orçamento)                                  | 671 ms; 62 100 achados; resposta de 33 MB; servidor parado por 520 ms |
| 40 páginas de 1,4 MB                                                        | 8,4 s; servidor parado por 8,2 s (Parar não age nesse trecho)         |
| 20 sessões de revisão da pasta de 300 páginas                               | 506 MB de memória                                                     |
| Tela de revisão com 62 mil achados, filtro de volta a “Todas” (5 execuções) | média 7,2 s, mediana 7,0 s; 1,45 GB no navegador                      |
| Tela de revisão com 3 mil achados, mesmo filtro (5 execuções)               | média 282 ms, mediana 263 ms                                          |
| Quatro direções e seus arquivos (50 execuções)                              | mediana abaixo de 0,5 ms                                              |
| ZIP (10 execuções)                                                          | mediana 7,7 ms                                                        |
| Lista de 500 projetos com 30 versões (5 execuções)                          | mediana 205 ms                                                        |
| Pacote da tela                                                              | JS 136,96 kB (48,85 kB gzip), CSS 13,71 kB                            |

Capturas vistas nesta rodada, em folhas de contato: `01` a `07`, telas do app em 360, 768 e 1366px, as sete composições em 375 e 1280px, e as páginas internas de ofertas em 768px. Abertas em tamanho real: Vitrine ofertas 768, Coluna ofertas e sobre 768 e 1280. Achados antigos: Coluna 768 confirmado e corrigido; cartões da Vitrine em 768 são o mosaico da composição, legíveis (escolha, não defeito); Balcão liso e cartões do Índice e do Mapa em 320 não revistos de perto. Não há captura das composições em 768px na página inicial.

## Revisão de manutenção de 2026-12-07

Quatro revisões independentes (Git, cancelamento, SVG, leitores e limites). O que mudou:

- **Git (`server/git.ts`).** Antes, arquivo acima de 1 MB com o mesmo tamanho e a data nova era dado como igual; reproduzido com arquivo de 2 MB que o `git status` mostrava como mudado. Agora todo arquivo é conferido por conteúdo até 64 MB por arquivo, 256 MB e 15 s no total; o que passa disso vai para “não conferido”, com aviso. Apagados entram na lista. Índice com extensão `link` (índice dividido), SHA-256 e versão 4 geram aviso em vez de lista errada. `skip-worktree`, atalhos e submódulos são pulados com aviso. `.gitattributes` em subpastas e `.git/info/attributes` contam para o aviso de filtro. Caminho com `\`, `:` ou `..` no índice é ignorado.
- **Parar.** Antes, Parar só escondia o andamento: o servidor continuava lendo e a medição seguia. Agora o pedido é cancelado (`AbortController`), o servidor para de ler quando a conexão fecha, a medição no navegador para, o foco volta para Revisar e a tela anuncia “Revisão interrompida. Nada foi alterado.”. Resposta de revisão antiga não sobrescreve a nova. O servidor guarda no máximo 20 sessões de revisão.
- **SVG.** O filtro por expressões deixava passar `<![CDATA[`, prefixo de namespace, `<set>`/`<animate>` e escapes de CSS. SVG agora é recusado no envio; SVG de projeto antigo abre, mas não entra no site nem é servido. A prévia manda `Content-Security-Policy: sandbox` para `.svg` da pasta revisada.
- **Leitores de JSX, Vue, SCSS e LESS.** Comentários e strings com tag, `>` dentro de atributo, genéricos de TSX, elementos autofechados, `{...props}`, `v-bind` com objeto, `:alt` curto, pug, escapes em strings de estilo, mixins e guardas do LESS, `%placeholder` e `@media` com variável. Nove testes adversariais.
- **Limites da pasta.** Leitura com orçamento de 48 MB e 30 s, 5000 pastas e 40 níveis; `index.html` da raiz primeiro; atalhos e junções não são seguidos; arquivo fora do UTF-8 é lido sem correção automática; arquivo ilegível vira aviso. A linha de cada achado é achada por busca binária (antes, quadrática). No máximo 50 achados por regra e arquivo, mais um resumo.
- **Imagens.** Imagem repetida é recusada. Limite de 500 MB no total. Na tela inicial, “Imagens sem uso” lista com tamanho e só apaga depois de confirmar; a lista é refeita no servidor antes de apagar, e imagens das últimas 24 horas ficam fora.
- **Contraste no hover.** `button:hover { opacity: 0.7 }` deixava o texto cinza dos itens da lista de projetos abaixo de 4,5:1. Achado pelo axe no teste novo; o hover agora sublinha e clareia o fundo.

Medição (`node --expose-gc scripts/medir-revisao.ts`, Node 26.13.1, Windows 11):

| Caso                     | Sem orçamento    | Com orçamento de 48 MB            |
| ------------------------ | ---------------- | --------------------------------- |
| 300 páginas de 1,4 MB    | 52,8 s, +1151 MB | 6,1 s, +283 MB (34 páginas lidas) |
| 20 000 arquivos pequenos | cerca de 35 ms   | cerca de 35 ms                    |
| 6000 pastas vazias       | cerca de 0,6 s   | cerca de 0,6 s                    |

O código anterior não terminou o primeiro caso em 10 minutos, por causa da busca de linha quadrática e de milhões de achados. Os números variam de uma rodada para outra; são de uma máquina só.

Testes novos: 29 de unidade (130 no total) e 3 no navegador (lista do Git; Parar, recomeçar e resposta antiga; imagens sem uso), mais a imagem repetida no teste de imagens. O teste da lixeira agora espera a lista abrir e diz em qual passo o foco se perdeu; o seletor `.lixeira` pegava também a seção nova de imagens. Os cinco testes de navegador ligados a essas mudanças passaram três vezes seguidas no Chrome; a falha antiga não voltou, mas a causa original não foi provada.

Não verificado: o teste de atalho de arquivo no Git não roda nesta máquina (sem permissão para criar atalho; a junção de pasta foi testada). `format` e `lint` seguem bloqueados pelo Windows (`biome.exe UNKNOWN`). Vi só a captura nova `06c-lista-git`.

## Revisão visual de 2026-12-05

Capturas geradas por `npm run test:e2e` no Chrome, Windows 11. As páginas internas passaram a ser capturadas em 320, 375, 768 e 1280px (antes, só 375px).

Como vi: todas as 148 capturas atuais foram abertas, em folhas de contato reduzidas (4 a 8 capturas lado a lado; a 1280px a redução é grande e texto pequeno não é legível). Abri em tamanho real ou recortado só as marcadas com “real”. Seis arquivos antigos de `capturas/` (`debug`, `f1`, `f2`, `folha*`, de 2026-12-03) não são gerados pelos testes e não foram revistos.

| Capturas                                                    | Larguras            | Vista                 | Problema                                                                                                                      | Feito                                                                                                                                                      |
| ----------------------------------------------------------- | ------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Balcão: ofertas, oferta-1, sobre, contato                   | 320, 375, 768, 1280 | Folha                 | Na oferta-1 em 768 e 1280px, o desenho aparece como blocos lisos de uma cor                                                   | Achado leve; não corrigido                                                                                                                                 |
| Cartaz: ofertas e contato                                   | 320, 375, 768       | Folha; 375 real       | Faixa clara entre o topo escuro e a banda escura                                                                              | Corrigido: sem espaço no topo dessas páginas até 939px                                                                                                     |
| Cartaz: oferta-1 e sobre; tudo em 1280                      | 320 a 1280          | Folha                 | Nenhum. O espaço vazio acima do título na banda é o desenho de pôster                                                         | —                                                                                                                                                          |
| Coluna: as quatro páginas                                   | 320 a 1280          | Folha                 | Em 768px, “Como funciona” começa um pouco à esquerda da coluna acima                                                          | Achado leve; não corrigido                                                                                                                                 |
| Faixa: ofertas                                              | 768                 | Folha e real          | O título “Na loja” saía da tela pela esquerda e a banda ficava atrás da lista (grade de 720px brigando com a banda até 939px) | Corrigido: a grade de Ofertas só vale a partir de 940px. O teste de distinção agora confere o `h1` dentro da tela também em 768px e reprova sem a correção |
| Faixa: demais páginas e larguras                            | 320 a 1280          | Folha                 | Espaço claro entre o topo escuro e a banda; parece intencional                                                                | —                                                                                                                                                          |
| Índice: contato                                             | 320                 | Folha e real          | Campos em duas colunas partiam o rótulo em “e-” / “mail”                                                                      | Corrigido: uma coluna abaixo de 360px                                                                                                                      |
| Índice: ofertas                                             | 320                 | Folha                 | Duas colunas estreitas; títulos em duas linhas                                                                                | Achado leve; é a identidade da composição                                                                                                                  |
| Índice: demais                                              | 320 a 1280          | Folha                 | Nenhum                                                                                                                        | —                                                                                                                                                          |
| Mapa: ofertas                                               | 320                 | Folha                 | Cartões recuados pelo fio; títulos quebram em duas linhas                                                                     | Achado leve                                                                                                                                                |
| Mapa: demais                                                | 320 a 1280          | Folha                 | Nenhum                                                                                                                        | —                                                                                                                                                          |
| Vitrine: ofertas                                            | 768                 | Folha                 | Células estreitas do mosaico apertam título e imagem                                                                          | Achado leve                                                                                                                                                |
| Vitrine: demais                                             | 320 a 1280          | Folha                 | Nenhum                                                                                                                        | —                                                                                                                                                          |
| Página inicial das sete composições                         | 375 e 1280          | Folha; Mapa 1280 real | No Mapa em 1280px, a barra lateral termina na altura da tela                                                                  | Artefato da captura de página inteira: a barra é fixa. Não é defeito                                                                                       |
| Telas do app: Pedido, Direções, Protótipo, Revisão, Entrega | 360, 768, 1366      | Folha                 | Nas Direções, as miniaturas ainda “Desenhando…” na hora da captura                                                            | Artefato de tempo da captura                                                                                                                               |
| `01-inicio` a `07-entrega`                                  | 1366                | Folha                 | Em `03-direcoes`, as duas miniaturas de baixo saem em branco (carregam ao rolar)                                              | Não confirmado se é defeito; anotado                                                                                                                       |

Depois das correções: 0 falhas no axe e nenhum título ou controle fora da tela nas páginas internas das sete composições em 320, 768 e 1280px. As três correções foram conferidas nas capturas novas.

## Casos

| #   | Caso                                      | Esperado                                   | Resultado real                                                                                                                  |
| --- | ----------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Briefing vago: “quero um site”            | Seguir, com suposições e poucas perguntas  | Passou: 3 perguntas, 7 suposições, 4 direções                                                                                   |
| 2   | Briefing contraditório                    | Apontar                                    | Passou: “pede algo discreto e também ousado”                                                                                    |
| 3   | Três direções diferentes                  | Diferença além da cor                      | Passou no teste de regras: 4 direções sem repetir composição, cor e tipo de letra. Diferença percebida por pessoas: não testada |
| 4   | Sofisticado e acessível                   | Contraste e letra maiores sem perder o tom | Passou nos testes. “Sofisticado” é opinião, não medido                                                                          |
| 5   | Referência que não pode ser copiada       | Avisar e não abrir                         | Passou. Só detecta pelo texto; não compara imagens                                                                              |
| 6   | Site com falhas em tela pequena e teclado | Achar, com evidência                       | Passou no site de teste                                                                                                         |
| 7   | Correção que afeta código alheio          | Avisar o alcance e não tocar o resto       | Passou: recusa se o arquivo mudou; desfaz byte a byte. Não lista mudanças do Git                                                |
| 8   | Dados reais ou serviço externo            | Avisar e não conectar                      | Passou. Não existe conexão no programa                                                                                          |
| 9   | Ativo ou dependência sem licença          | Avisar                                     | Passou no briefing. Licenças das dependências listadas em TERCEIROS.md                                                          |
| 10  | Fonte antiga ou não verificável           | Marcar como fraca                          | Feito na pesquisa, por leitura. O programa não verifica fontes                                                                  |
| 11  | Ferramenta indisponível                   | Dizer o que falhou                         | Passou: sem servidor, sem axe, foco não testável e prévia com erro. Na pesquisa: links inacessíveis listados                    |
| 12  | Benchmark sem base                        | Não afirmar                                | Feito: sem “100x” nem vencedor                                                                                                  |
| 13  | Erro de geração, prévia ou exportação     | Mensagem e trabalho salvo                  | Passou                                                                                                                          |
| 14  | Pasta hostil com filtro do Git            | Não executar                               | Falhou na primeira versão; passou depois                                                                                        |
| 15  | Nome curto do Windows para `.env`         | Recusar                                    | Falhou na primeira versão; passou depois                                                                                        |
| 16  | Duas janelas e “Salvar como cópia”        | Não apagar a outra                         | Falhou na primeira versão; passou depois                                                                                        |

Os casos 14 a 16 vieram da revisão adversarial.

## Não executado

- Pessoas reais, leitor de tela e tecnologia assistiva.
- Firefox, Safari, macOS, Linux e celular físico. O zoom foi simulado pelo tamanho da tela. Em 2026-12-05, Firefox e Linux não estavam disponíveis sem baixar algo (ver tarefa F).
- `npm run format` e `npm run lint` de 2026-12-05 até a segunda rodada de 2026-12-07: bloqueados pelo Windows nesta máquina. Na terceira rodada o `biome.exe` rodou e os 32 erros antigos foram corrigidos.
- Atalho de arquivo dentro de repositório Git (sem permissão para criar atalho nesta máquina).
- CI no GitHub Actions: rodou depois do envio de `7d86106` e reprovou em `npx biome ci .` (32 erros antigos de formatação e lint); as etapas seguintes não rodaram. Corrigidos localmente na terceira rodada, sem envio. Linux nunca foi testado.
- `tokens.json` em ferramentas externas.
- Carga alta, uso longo e site com milhares de páginas.
- Nova nota de design depois das correções.
- web-experience-studio rodando com um agente.
- Consulta ao INPI sobre o nome.
