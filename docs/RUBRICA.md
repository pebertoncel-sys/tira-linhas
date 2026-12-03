# Rubrica

## Escala

0 não existe · 1 existe com falhas graves · 2 funciona com falhas claras · 3 funciona bem, com limites conhecidos · 4 funciona bem e foi confirmado por pessoas reais.

Nota 4 não é possível agora: nenhuma pessoa testou.

## Critérios, pesos e notas

| Critério              | Peso | Aprovação (3) exige, por exemplo                                                       | Nota | Evidência                                                           |
| --------------------- | ---- | -------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------- |
| Entender o briefing   | 12   | “Quero um site” segue com no máximo 3 perguntas e suposições visíveis                  | 3    | Testes de núcleo                                                    |
| Direções diferentes   | 14   | Nenhum par repete composição, cor ou tipo de letra; diferença visível além da abertura | 2    | Testes; nota 2 do agente antes das correções. Sem nova nota, fica 2 |
| Protótipo e estados   | 14   | Várias páginas; carregando, vazio, erro e sucesso                                      | 3    | Testes de navegador                                                 |
| Acabamento visual     | 12   | Sem corte, sobra ou texto colado em 375 e 1280px                                       | 2    | Nota 2 do agente; corrigido depois, sem nova nota                   |
| Acessibilidade        | 14   | Teclado do começo ao fim, sem falha do axe, reflow em 320px                            | 2    | Testes passam, mas sem leitor de tela                               |
| Revisão com segurança | 14   | Mostra antes, pede autorização, desfaz byte a byte, não toca o resto                   | 3    | Testes de unidade, servidor e navegador                             |
| Entrega               | 10   | ZIP igual à prévia e abre fora do programa                                             | 3    | Testes                                                              |
| Manutenção e licença  | 10   | Camadas claras, tipos, testes e avisos                                                 | 3    | Este repositório                                                    |

**Total:** (12×3 + 14×2 + 14×3 + 12×2 + 14×2 + 14×3 + 10×3 + 10×3) ÷ 400 = 260 ÷ 400 = **65%**.

Esta nota é minha, sobre o meu próprio trabalho. Serve para comparar versões, não para provar qualidade.

## Reprovação automática

Qualquer um destes reprova a versão: perda de trabalho, gravação sem autorização, envio de dado para fora, falha “imprescindível” confirmada no site gerado, ou afirmação sem teste.

## O que não será afirmado

Não há base para dizer “100x melhor”, “profissional” ou “validado”. Para isso seria preciso um estudo com pessoas, tarefas iguais, medida escolhida antes e amostra informada.
