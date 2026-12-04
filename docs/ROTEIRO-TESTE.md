# Roteiro de teste com pessoas

Ainda não executado. Serve para uma conversa de 40 minutos, com uma pessoa por vez.

## Quem chamar

| Grupo                             | Quantas | Observação                                         |
| --------------------------------- | ------- | -------------------------------------------------- |
| Donos de negócio                  | 3       | Sem experiência em criar sites                     |
| Freelancers                       | 3       | Já entregaram site a cliente                       |
| Usam leitor de tela, no dia a dia | 2       | No próprio computador, com NVDA, JAWS ou VoiceOver |
| Usam só teclado, zoom ou voz      | 2       | Com a configuração que já usam                     |

Grupos pequenos acham problemas. Não provam que o produto agrada nem dão porcentagem confiável.

## Antes

- Explique: “Testamos o programa, não você. Pode parar quando quiser.”
- Peça autorização para anotar. Não grave sem pedir. Não anote nome, contato nem dado do negócio.
- Use um negócio inventado. Anote só: grupo, sistema, navegador e tecnologia assistiva.
- Não ajude antes de 2 minutos de bloqueio. Se ajudar, marque “com ajuda”.

## Tarefas

| #   | Diga à pessoa                                                                   | Passou se                                 |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | “Descreva uma padaria e peça ideias de visual.”                                 | Chega às quatro direções sem ajuda        |
| 2   | “Escolha uma direção e diga por quê.”                                           | O motivo cita algo além da cor            |
| 3   | “Troque o texto de Sobre e trave a seção.”                                      | Edita e trava                             |
| 4   | “Agora trave Sobre sem editar, mude o nome da padaria e destrave. O que houve?” | Entende que o texto mudou e sabe desfazer |
| 5   | “Abra a página de uma oferta no protótipo e faça um pedido vazio.”              | Entende o erro e o que corrigir           |
| 6   | “Baixe o resultado.”                                                            | Acha e abre o ZIP                         |

A tarefa 4 usa um projeto novo. Para quem usa leitor de tela, pergunte em cada tarefa: “O que o programa acabou de dizer?” Confira se ele fala o nome da etapa, “travada”, “texto do briefing antigo” e “Texto atualizado”.

## Teste das direções, sem cor

1. Tire capturas de quatro direções: início, uma oferta e contato. Deixe em tons de cinza.
2. Misture. Peça: “Junte as três páginas que são do mesmo site.”
3. Depois, mostre as quatro iniciais: “O que muda entre elas, sem falar de cor?”
4. Repita os passos 1 e 2 com capturas de celular (375px). As composições mudam de estrutura também ali; é preciso ver se as pessoas percebem.

Passou se 4 de cada 5 pessoas montarem ao menos três dos quatro grupos. É um limite escolhido antes, não um padrão da área. Com leitor de tela, pule esta parte: ela é só visual.

## Anotar

| Tarefa | Sem ajuda / com ajuda / parou | Tempo | Onde travou | Frase da pessoa |
| ------ | ----------------------------- | ----- | ----------- | --------------- |

Ao fim, pergunte: “O que foi mais difícil?” e “Usaria de novo? Para quê?”

## Prioridade do que aparecer

1. Perda de trabalho ou bloqueio total de qualquer pessoa: corrigir antes de tudo.
2. Duas pessoas travam no mesmo ponto: P0.
3. Uma pessoa, com outro caminho possível: P1.
