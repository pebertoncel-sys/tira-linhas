# Comparação com web-experience-studio

Referência lida em 2026-12-03, sem alterar nem copiar: commit `e91f81a862f936aa56d9ea5d725cae791857f9fb`, licença MIT, seis arquivos.

**A comparação é desigual.** A referência é um conjunto de instruções para um agente de código. O Tira-linhas é um programa. Ninguém executou a referência com um agente aqui. Por isso não há benchmark nem vencedor.

| Tarefa               | web-experience-studio                                   | Tira-linhas                                              |
| -------------------- | ------------------------------------------------------- | -------------------------------------------------------- |
| Pedido vago          | Instrui a perguntar pouco e supor                       | Faz no programa, com teste                               |
| Direção visual       | Pede uma direção própria; a qualidade depende do agente | Propõe quatro; a variedade é limitada a sete composições |
| Referência protegida | Instrui a não copiar                                    | Avisa pelo texto; não abre o site                        |
| Protótipo            | O agente escreve o código, em qualquer tecnologia       | Gera HTML/CSS com estados                                |
| Código existente     | O agente pode mudar qualquer linguagem                  | Só HTML e CSS                                            |
| Correção segura      | Instrui a preservar o trabalho                          | Mostra, pede autorização, guarda cópia e desfaz          |
| Banco de dados       | Tem roteiro de consentimento para Supabase              | Não tem; está desligado                                  |
| Testes               | 12 casos escritos, não executados                       | Casos executados; ver AVALIACAO.md                       |
| Privacidade          | Depende do agente e do serviço de IA                    | Local, sem IA                                            |

**Onde a referência é melhor:** texto livre, qualquer tecnologia, produto sob medida e orientação para banco de dados.

**Onde o Tira-linhas é melhor:** resultado repetível, correção reversível, uso sem agente e testes executados.

Os dois podem ser usados juntos: definir a direção aqui e construir o produto com um agente.
