# Agentes usados

Ferramenta: Claude Code 2.1.312, com modelo Claude Opus 5.5. Subagentes do tipo `general-purpose`, em paralelo, só leitura no repositório.

| Agente                                     | Quando  | Entrega                                   | O que mudou                                               |
| ------------------------------------------ | ------- | ----------------------------------------- | --------------------------------------------------------- |
| Pesquisa de usuários                       | Etapa 1 | 22 fontes, implicações                    | Base de DESIGN.md                                         |
| Pesquisa de mercado                        | Etapa 1 | Matriz por tarefa, licenças, nomes        | Escopo; o nome “Prumo” foi descartado                     |
| Guia do Claude Code                        | Etapa 1 | Como subagentes funcionam                 | Divisão do trabalho                                       |
| Direção de design                          | Etapa 6 | 10 melhorias, notas 3/2/2/2               | Quase todas aplicadas                                     |
| Acessibilidade e usabilidade               | Etapa 6 | 12 achados                                | 10 corrigidos; textos para leigos e anúncios, só em parte |
| QA adversarial                             | Etapa 6 | 12 achados com reprodução, mais 3 menores | 12 tratados e 2 dos menores                               |
| Arquitetura, frontend e integração crítica | Todas   | Código e decisões                         | **Não foi agente separado:** foi a sessão principal       |

## Limites

- Os agentes usam o mesmo modelo da sessão principal. Não são opinião independente de uma pessoa.
- O agente de design não deu nova nota depois das correções.
- O repositório mudou enquanto dois agentes testavam. Eles avisaram; tudo foi testado de novo depois.
- Ninguém usou leitor de tela. Pessoas não participaram.

## Como continuar com agentes

Fontes lidas em parte em 2026-12-03: [subagentes](https://code.claude.com/docs/en/sub-agents), [times de agentes](https://code.claude.com/docs/en/agent-teams), [sessões](https://code.claude.com/docs/en/sessions).

- Dê um escopo por agente e um conjunto de arquivos por escritor. Dois escritores não tocam no mesmo arquivo.
- Retome uma sessão com `claude --continue` ou `claude --resume`.
- Times de agentes eram experimentais e desligados por padrão.
- **Não confirmado:** notas da versão 2.1.312. As páginas citavam versões até 2.1.317.
