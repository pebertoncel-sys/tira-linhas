# Avaliação

Executado em 2026-12-03 e repetido em 2026-12-04, no Windows 11, com Node 26.13.1 e Chrome.

## Verificações

| Comando                                              | Resultado                                            |
| ---------------------------------------------------- | ---------------------------------------------------- |
| `npm ci` em cópia nova                               | Passou; 0 vulnerabilidades conhecidas no `npm audit` |
| `npm run format`                                     | Passou                                               |
| `npm run lint`                                       | Passou                                               |
| `npm run typecheck`                                  | Passou                                               |
| `npm test`                                           | 70 de 70                                             |
| `npm run build`                                      | Passou                                               |
| `npm run test:e2e`                                   | 25 de 25 no Chrome; no Edge, 24 de 24 antes          |
| `npm run audit -- tests/fixtures/site-com-problemas` | Relatório gerado; código de saída 1, como esperado   |
| Servidor em porta própria                            | Tela: 200. API sem código: 403                       |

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
- Firefox, Safari, macOS, Linux e celular físico. O zoom foi simulado pelo tamanho da tela.
- `tokens.json` em ferramentas externas.
- Carga alta, uso longo e site com milhares de páginas.
- Nova nota de design depois das correções.
- web-experience-studio rodando com um agente.
- Consulta ao INPI sobre o nome.
