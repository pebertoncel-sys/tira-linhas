# Avaliação

Executado em 2026-12-03, no Windows 11, com Node 26.13.1 e Chrome.

## Verificações

| Comando                                              | Resultado                                            |
| ---------------------------------------------------- | ---------------------------------------------------- |
| `npm ci` em cópia nova                               | Passou; 0 vulnerabilidades conhecidas no `npm audit` |
| `npm run format`                                     | Passou                                               |
| `npm run lint`                                       | Passou                                               |
| `npm run typecheck`                                  | Passou                                               |
| `npm test`                                           | 67 de 67                                             |
| `npm run build`                                      | Passou                                               |
| `npm run test:e2e`                                   | 17 de 17                                             |
| `npm run audit -- tests/fixtures/site-com-problemas` | Relatório gerado; código de saída 1, como esperado   |
| Servidor em porta própria                            | Tela: 200. API sem código: 403                       |

Falhas encontradas no caminho e corrigidas: `npm test` falhava em cópia nova por faltar o build; a etapa Protótipo ficou sem título principal em tela estreita; a revisão com a opção de Git podia executar comando da pasta.

Revisão visual: capturas do aplicativo em 360, 768 e 1366px, e das sete composições em 375 e 1280px. Vi todas as composições e parte das telas de cada tamanho. Não vi cada captura de 768 e 1366px depois da última mudança.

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
- Firefox, Safari, Edge, macOS, Linux e celular físico. O zoom foi simulado pelo tamanho da tela.
- `tokens.json` em ferramentas externas.
- Carga alta, uso longo e site com milhares de páginas.
- Nova nota de design depois das correções.
- web-experience-studio rodando com um agente.
- Consulta ao INPI sobre o nome.
