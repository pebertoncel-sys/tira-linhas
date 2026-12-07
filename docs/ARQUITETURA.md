# Arquitetura

## Módulos

| Pasta       | Faz                                                                                 | Não pode                                |
| ----------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| `src/core`  | Regras: pedido, direções, paleta, páginas, versões, imagens, nome da marca, entrega | Usar navegador, rede ou disco           |
| `src/audit` | Acha problemas em HTML/CSS e monta correções; lê JSX, Vue, SCSS e LESS sem corrigir | Gravar arquivos                         |
| `src/ui`    | Telas em Preact                                                                     | Conter regra de negócio                 |
| `server`    | API local, prévia, disco e exportação                                               | Aceitar pedido de fora deste computador |
| `tests`     | Testes de unidade e de navegador                                                    | —                                       |

## Caminho dos dados

1. A pessoa escreve o briefing. `analisarBrief` separa dito, suposto e faltando.
2. `proporDirecoes` devolve quatro direções. O mesmo briefing e a mesma semente dão sempre o mesmo resultado.
3. `montarSite` cria as seções. `gerarArquivos` cria as páginas.
4. A prévia e o ZIP usam os mesmos arquivos. O que se vê é o que se entrega.

## Interfaces

- `Projeto` (`src/core/tipos.ts`): arquivo salvo, com `esquema: 1`. Mudou o formato? Suba o número e converta em `conferirProjeto`.
- `Direcao`: tudo o que define um visual. Composição nova: registre em `PARTIDOS` (`direcoes.ts`), `RECEITAS` e `VARIANTES` (`site.ts`), `hero` (`paginas.ts`) e CSS (`estilos.ts`), inclusive o das páginas internas (`.interna`). `tests/e2e/distincao.test.ts` reprova a composição que sair igual a outra.
- `Secao.desatualizada`: opcional, por isso `esquema` continua 1. Marca texto automático que ficou para trás enquanto a seção estava travada. `destravarSecao` atualiza; texto editado pela pessoa perde a marca.
- `Projeto.marcaNoTexto`: opcional. Nome da marca que o texto usa. Se o nome do pedido mudar, `nomeAntigoNoTexto` (`projeto.ts`, regra em `marca.ts`) lista onde o antigo ficou.
- `Projeto.imagens`: opcional, só os dados (alt, licença, lugar). O arquivo fica em `dados/imagens`, com o resumo do conteúdo no nome (`server/imagens.ts`). `conferirImagem` (`imagens.ts`) decide pelo conteúdo, não pela extensão. Imagem sem alt e não decorativa não entra no site.
- `Achado` e `Correcao`: regra de revisão nova entra em `estatico.ts` com `add({...})`. Correção é uma lista de trechos com posição e texto esperado.
- API: `server/app.ts`, sempre com o cabeçalho `x-tira-linhas`.
- Salvar em outro lugar (por exemplo, um banco): troque `server/projetos.ts`. Está desligado de propósito. Exige pedido e autorização.
- Usar IA: o lugar certo é depois de `analisarBrief` e `proporDirecoes`, como sugestão que a pessoa aceita. Também desligado.

## Decisões

| Decisão                         | Por quê                                                                   | Custo                                                                                                                                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicação local, sem IA         | Privacidade, previsão e zero serviço externo                              | Menos variedade e textos simples                                                                                                                                                                                                                     |
| Node roda TypeScript direto     | Sem etapa de build no servidor                                            | Exige Node 22.18+                                                                                                                                                                                                                                    |
| Preact + Vite                   | Interface pequena (cerca de 47 KB comprimidos)                            | Menos componentes prontos que React                                                                                                                                                                                                                  |
| HTML e CSS puros na entrega     | Qualquer pessoa abre e edita                                              | Não gera React                                                                                                                                                                                                                                       |
| Prévia em outra porta           | O navegador trata como outra origem                                       | Duas portas                                                                                                                                                                                                                                          |
| Não rodar Git na pasta revisada | Um filtro no `.git/config` executaria comandos. Achado pela revisão de QA | A lista de mudanças vem de `server/git.ts`, que lê `.git/index` como arquivo e compara o SHA-1 do conteúdo, com limites de tamanho e tempo. O que passa do limite aparece como “não conferido”. Com filtro na pasta, pode marcar arquivo sem mudança |
| Fontes dentro do pacote         | Sem pedido a serviço externo                                              | Instalação maior                                                                                                                                                                                                                                     |
| `playwright-core` só para teste | Usa o navegador instalado                                                 | Precisa de Chrome ou Edge                                                                                                                                                                                                                            |

## Proteções

- Servidor só em `127.0.0.1`. Confere Host, Origin e código.
- Caminho conferido antes e depois de resolver atalhos e nomes curtos do Windows.
- Gravação em arquivo temporário e troca de uma vez. Correções em fila.
- Cada correção confere a impressão digital do arquivo, guarda cópia e só troca o trecho mostrado.
- Projeto excluído vai para `dados/lixeira`. Apagar de vez exige `confirmo: true`, além da janela de confirmação. Gravar, mover para a lixeira, restaurar e apagar imagens sem uso passam pela mesma fila no servidor. Um salvamento atrasado de projeto que já foi gravado e não existe mais (foi para a lixeira em outra janela) é recusado com 409, em vez de recriar o projeto.
- Imagem enviada: tipo conferido pelo conteúdo; SVG recusado. Filtrar SVG por expressões não é confiável. A mesma imagem duas vezes no mesmo projeto é recusada na tela. No servidor, conteúdo igual reaproveita o arquivo e renova a data dele, para “Imagens sem uso” não apagá-lo. O total guardado tem limite de 500 MB.
- Imagens sem uso: o servidor refaz a lista antes de apagar, só apaga nomes válidos e exige `confirmo: true`. Imagens das últimas 24 horas não entram.
- Prévia da pasta revisada: `.svg` vai com `Content-Security-Policy: sandbox`.
- Revisão de pasta: orçamento de bytes e tempo, limite de pastas e profundidade, atalhos não seguidos. Parar cancela o pedido; o servidor para quando a conexão fecha.
