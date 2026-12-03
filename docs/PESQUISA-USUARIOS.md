# Pesquisa de usuários (desk research)

Consulta: 2026-12-03. Produto: aplicação local, sem IA externa, que transforma briefing em direções visuais, gera protótipos navegáveis e revisa sites existentes.

## 1. Em resumo

- O apoio mais forte é para comparar alternativas em paralelo e para checar acessibilidade cedo. [inferência] (1, 2, 6)
- Teste automático ajuda, mas não prova que um site é acessível. [fato] (6, 12)
- Donos de pequenos negócios e montadores de sites sofrem com falta de tempo. Donos também citam jargão e excesso de opções. [fato, amostra pequena ou não informada] (21, 22)
- Ninguém foi entrevistado. A vontade de usar este produto continua sendo [hipótese].

## 2. Limites do método

- Não houve entrevistas, testes de uso, contato com pessoas nem coleta de dados pessoais. Só fontes públicas.
- Páginas HTML foram lidas por uma ferramenta que abre a página e devolve um resumo. Os PDFs 1, 2, 5 e 18 tiveram o texto extraído e foram lidos em trechos.
- A busca foi curta, quase toda em inglês. Não é uma revisão sistemática.
- Não há teste com leitor de tela feito por nós. Também não achamos estudo sobre ferramenta igual a esta.
- Vários estudos usam iniciantes, estudantes ou voluntários. Não representam todos os usuários, nem o Brasil.

**Marcas.** [fato]: dado ou texto da fonte, dentro dos limites dela. [opinião]: julgamento da fonte ou de quem respondeu. [inferência]: conclusão nossa a partir das fontes. [hipótese]: precisa de teste com pessoas. O número remete à tabela da seção 6.

## 3. Segmentos: tarefas, dificuldades e o que seria melhor

### 3.1 Designers

**Tarefas e como fazem**

- Entrevistas com seis designers profissionais descrevem três passos: organizar requisitos vagos, explorar partes soltas e recombinar alternativas. [fato, amostra pequena] (4)

**Dificuldades**

- O briefing costuma trazer metas e limites, mas poucos detalhes visuais. [fato] (4)
- Ferramentas que entregam a peça pronta podem prender o designer a ela. [opinião dos autores] (4)
- Copiar traços de exemplos, até os defeituosos, é um efeito bem documentado. Só pedir "não copie" geralmente não funciona. [fato] (3)
- Em problemas abertos, escapar da fixação nem sempre melhora o resultado. [fato] (3)

**Evidência sobre alternativas em paralelo**

- Com 33 participantes, nenhum designer profissional, fazer várias versões antes do retorno gerou anúncios mais clicados (445 contra 397,9 cliques por milhão de exibições), mais variados e com maior ganho de confiança. [fato] (1)
- Um estudo com 46 alunos de engenharia também favoreceu o paralelo. Os grupos sabiam um do outro e o tema era peça física. [fato] (2)
- Os dois estudos usam novatos e tarefas curtas; nenhum testou sites inteiros. [fato sobre o desenho dos estudos] (1, 2)

**O que seria melhor**

- Mostrar de três a cinco direções realmente diferentes lado a lado antes de refinar. O paralelo tem apoio; o número exato e o ganho em sites são [hipótese]. (1, 2)
- Permitir misturar partes de direções. [inferência] (4)
- Aceitar que organizar mais pode custar tempo: num teste com 12 designers, o fluxo estruturado esclareceu requisitos, mas ficou mais lento, e a variedade das imagens foi parecida com a do método comum. [fato] (4)

### 3.2 Desenvolvedores

**Tarefas e como fazem**

- Implementam o design e discutem decisões com designers. [inferência] (5)
- Na pesquisa Stack Overflow de 2025, 47,1% usavam IA todo dia. [fato] (15)

**Dificuldades**

- Revisão de 45 artigos acha três problemas: decisões separadas, modos de trabalho diferentes e falta de entendimento mútuo. [fato] (5)
- Designs que ignoram limites técnicos podem gerar retrabalho. [fato relatado pela revisão] (5)
- Em 2025, 66% citaram como frustração a IA "quase certa"; 45,2% disseram que depurar código de IA toma mais tempo. [fato sobre respostas] (15)
- Em 2025, 45,7% desconfiavam da precisão da IA (26,1% + 19,6%) e 32,7% confiavam (3,1% + 29,6%). [fato; soma nossa] (15)
- Em 2026, 48% confiavam só quando era fácil verificar; 6,6% confiavam em muitas tarefas, inclusive decisões importantes. [fato] (16)
- A pesquisa de 2026 diz que mais de 87% têm algum nível de confiança, contra 31% antes. As opções de resposta parecem ter mudado; não tratamos isso como salto real. [inferência] (15, 16)

**O que seria melhor**

- Mostrar o antes e depois de cada correção, o motivo e um botão de desfazer. [inferência] (15, 16)
- Gerar por regras visíveis e repetíveis. "Sem IA" não garante código correto nem confiança. [hipótese]
- Entregar junto estados, casos-limite, limites técnicos e decisões, não só a imagem. [inferência] (5)

### 3.3 Freelancers e montadores de sites

**Tarefas e como fazem**

- Planejam, montam, lançam e mantêm sites, muitas vezes para conhecidos. Reusam o mesmo tema ou construtor. [fato, só cinco pessoas, 2019] (22)
- Ensinam o cliente a cuidar do site. [fato, só cinco pessoas] (22)

**Dificuldades**

- Pouco tempo, mudança técnica e tensão com atualizações e backups. [fato, só cinco pessoas] (22)
- Trocar de ferramenta custa caro em aprendizado; o ganho precisa ser claro. [fato relatado] (22)
- Escopo do projeto que cresce sem controle deve ser comum, mas não achamos pesquisa forte sobre isso. [hipótese]

**O que seria melhor**

- Briefing que também vira registro do combinado com o cliente. [hipótese]
- Correções reversíveis, trechos reutilizáveis e material simples para o cliente. [inferência] (22)

### 3.4 Equipes pequenas

**Tarefas e como fazem**

- Uma mesma pessoa pode cuidar de design, código e conteúdo. [hipótese]

**Dificuldades**

- Entre 160 profissionais de acessibilidade, 47% disseram que a liderança a deixa abaixo de outros requisitos; 58% relataram que ela fica para etapas finais. [fato sobre respostas] (14)
- Falta de consciência (68,75%) e baixa prioridade (66,87%) foram citadas mais que falta de habilidade (47,5%). [fato sobre respostas] (14)
- A amostra puxa para empresas grandes; aplicar a equipes pequenas é [hipótese]. (14)

**O que seria melhor**

- Checagem desde o primeiro protótipo, com lista curta por prioridade. [inferência] (14)
- Um arquivo simples com decisões e pendências para todos. [hipótese]

### 3.5 Empreendedores e pessoas sem equipe

**Tarefas e como fazem**

- Donos de pequenos negócios aprendem sozinhos, seguem tutoriais e preferem solução quase pronta. [fato, 2019, amostra não informada] (21)

**Dificuldades**

- Excesso de opções, jargão, pouco interesse no processo, pouco tempo e dinheiro. [fato relatado] (21)

**Brasil**

- Entre empresas com 10 ou mais pessoas e internet, 56% tinham site em 2025 (53% das pequenas). Amostra total da pesquisa: 4.174. [fato] (18)
- MEI e muitas microempresas ficam fora dessa pesquisa, por causa do corte de 10 pessoas. [inferência] (18)
- No Sebrae de 2026, com mais de 8,2 mil empreendedores, o WhatsApp lidera as vendas on-line (82%), o Instagram tem 57% e a loja virtual própria, 10%. [fato] (19)
- O Sebrae de 2023 achou site próprio em 10% e perfil em rede social em 73%. "Loja virtual" e "site próprio" são coisas diferentes; não comparar os dois 10%. [fato + inferência] (19, 20)
- Para muitos, o site terá de apoiar o WhatsApp e as redes, não substituí-los. [inferência] (19, 20)
- Se querem um site e por que não têm, não sabemos. [hipótese]

**O que seria melhor**

- Perguntas curtas, linguagem comum, exemplos e "não sei" como resposta. [inferência] (21)
- Poucas opções por vez e um modelo inicial bom. [inferência] (21)
- Botão de WhatsApp, horário, local e catálogo simples. O valor disso é [hipótese]. (19)

### 3.6 Pessoas com deficiência: visitam e também criam

**Tarefas e como fazem**

- Em 2026, com 1.780 respostas, 67,8% dos usuários de leitor de tela começam a procurar algo numa página longa pelos títulos; 91,8% usam leitor no celular. [fato, amostra não controlada] (7)
- 83,9% acham que sites melhores ajudariam mais que melhor tecnologia assistiva. [opinião de respondentes] (7)

**Dificuldades**

- Na edição anterior (2023–24), os itens mais problemáticos foram CAPTCHA, elementos interativos inesperados, links ou botões sem sentido, mudanças de tela e falta de teclado. [fato sobre respostas] (8)
- Em fevereiro de 2026, 95,9% das páginas iniciais avaliadas tinham falhas detectadas: média de 56,1 por página. [fato] (6)
- Seis tipos somam 96% dos erros detectados: contraste baixo (83,9% das páginas), imagem sem texto alternativo (53,1%), campo sem rótulo (51%), link vazio (46,3%), botão vazio (30,6%) e idioma ausente (13,5%). [fato] (6)
- Páginas com ARIA tinham mais erros (59,1 contra 42). Isso não prova que ARIA cause erro. [fato + inferência] (6)

**Limites de teste automático**

- Há ferramentas que erram, e o julgamento humano é necessário. [fato] (12)
- Na auditoria da Deque, regras automáticas acharam 57,38% do volume de problemas. A Deque vende ferramentas. [fato] (13)
- Na página com 142 barreiras do governo britânico, a melhor ferramenta achou 40% e a pior, 13%. É de 2018 e de uma página só. [fato] (17)
- Os números não se contradizem: um conta problemas reais repetidos no mundo, o outro conta barreiras plantadas. [inferência] (13, 17)

**Padrões**

- WCAG 2.2 traz nove critérios novos. Os seis de nível A e AA são: foco não encoberto, arrastar, tamanho do alvo, ajuda consistente, entrada redundante e autenticação acessível. O 4.1.1 saiu. [fato] (9)
- O ATAG pede duas coisas: que a ferramenta seja acessível (parte A) e que ajude a criar conteúdo acessível (parte B). Isso inclui modelos acessíveis, checagem, ajuda para corrigir, recursos ligados de início e desfazer. [fato] (10, 11)
- Em novembro de 2026, o W3C propôs um grupo para atualizar o ATAG. [fato] (10)
- Este produto se parece com o tipo de ferramenta que o ATAG cobre. [inferência] (10)

**O que seria melhor**

- Títulos e teclado certos por padrão nos protótipos, e na própria aplicação. [inferência] (7, 8, 11)
- Testes com pessoas que usam leitor de tela antes de prometer acessibilidade. [inferência] (6, 12)

## 4. Implicações de produto, por prioridade

P0 = base; P1 = primeira versão útil; P2 = depois. A prioridade é julgamento nosso. [inferência]

| #   | Prio. | Implicação                                                                                                    | Base          | Como validar                                          |
| --- | ----- | ------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------- |
| 1   | P0    | Nunca dizer "site acessível" só por passar no teste. Mostrar: achado, precisa de revisão humana, não testado. | 6, 12, 13, 17 | Pessoas explicam o relatório com as próprias palavras |
| 2   | P0    | Toda correção mostra antes/depois, motivo e desfazer. Nada muda sem aceite.                                   | 11, 15, 16    | Desfazer uma correção errada sem ajuda                |
| 3   | P0    | A própria aplicação funciona por teclado e com leitor de tela (ATAG A).                                       | 8, 11         | Teste com usuários                                    |
| 4   | P0    | Modelos gerados já evitam os seis erros comuns e cumprem os itens A/AA novos que se apliquem.                 | 6, 9, 11      | Teste automático mais roteiro manual                  |
| 5   | P0    | Briefing curto, sem jargão, com "não sei" e distinção entre fato e suposição.                                 | 4, 21         | Tempo e abandono                                      |
| 6   | P1    | Gerar direções diferentes em estrutura, tipografia e composição, não só em cor. Comparar lado a lado.         | 1, 2, 3       | Pessoas notam a diferença?                            |
| 7   | P1    | Explicar por que cada direção atende ao briefing e deixar misturar partes.                                    | 4             | Tarefa com designers                                  |
| 8   | P1    | Atalho "escolha por mim" para quem tem pouco tempo, com caminho mais completo à parte.                        | 4, 21         | Comparar os dois caminhos                             |
| 9   | P1    | Entrega com estados, casos-limite, limites técnicos e decisões.                                               | 5             | Dev monta sem pedir informação extra                  |
| 10  | P1    | Lista de correções curta, por impacto e esforço, com passo manual explicado.                                  | 11, 14        | Equipe resolve os três primeiros itens                |
| 11  | P2    | Blocos para WhatsApp, redes e catálogo; texto em pt-BR.                                                       | 18, 19, 20    | Teste com donos de negócio                            |
| 12  | P2    | Código simples que se exporta, reusa e edita fora, sem prender o usuário.                                     | 22            | Freelancer reusa em outro projeto                     |

Ordem sugerida de pesquisa real: 5 donos de negócio, 5 freelancers ou designers, 3 devs e, à parte, pessoas que usam leitor de tela e teclado. Os números são sugestão nossa. [hipótese]

## 5. Pontos não confirmados e links inacessíveis

**Não confirmados**

- Que direções paralelas melhoram sites inteiros ou o trabalho de profissionais.
- Tamanho do problema de briefing entre freelancers brasileiros.
- Que "local e sem IA" aumenta confiança ou vontade de usar.
- Por que pequenos negócios não têm site. As fontes não responderam.
- Amostra do estudo WordPress de pequenos negócios e do Sebrae 2023; margem de erro e modo de coleta do Sebrae 2026.
- Um resultado de busca citou 73% para uso de ferramentas on-line em venda (Sebrae). Não verificado; não foi usado.
- Data exata do relatório da Deque: não aparece na página.
- A edição de 2025 da Cetic foi lida no PDF de lançamento. O livro completo e o relatório metodológico não foram abertos.

**Não abriram ou não deram texto**

- https://hal.archives-ouvertes.fr/hal-01614250 e https://hal.science/hal-01614250v1 ("Design Breakdowns"): acesso negado.
- https://www.lisn.upsaclay.fr/publications/design-breakdowns-designer-developer-gaps-in-representing-and-interpreting-interactive-systems/ : erro 503.
- https://hal.science/hal-02218117 (Enact): acesso negado.
- https://ijdesign.org/index.php/IJDesign/article/view/2927/836 (estudo sobre briefing na Finlândia): erro 403.
- https://arxiv.org/pdf/2604.11019 (texto completo de Brief2Design): arquivo grande demais; só o resumo foi lido.

Esses estudos de entrega e briefing não sustentam nenhuma afirmação acima, exceto o resumo de Brief2Design (fonte 4).

## 6. Fontes abertas

Data de consulta de todas: 2026-12-03. São 22, acima da faixa pedida (12 a 18), porque algumas são páginas curtas do mesmo tema.

"Parcial/R" = a ferramenta abriu a página e eu li o resumo dela, não o texto integral. "Parcial/T" = li trechos do texto extraído. Nenhuma fonte foi marcada "lida por inteiro", porque não li nenhuma palavra por palavra.

| Nº  | Título                                                  | Autor/instituição                    | URL                                                                                                                                  | Publicação                | Consulta   | Tópico            | Limites                                                   | Leitura   |
| --- | ------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- | ---------- | ----------------- | --------------------------------------------------------- | --------- |
| 1   | Parallel Prototyping Leads to Better Design Results...  | Dow et al., Stanford                 | https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-submitted.pdf                                | 2010                      | 2026-12-03 | Paralelo          | 33 pessoas, sem profissionais; anúncios; manuscrito       | Parcial/T |
| 2   | Comparing parallel and iterative prototyping strategies | Murphy et al.                        | https://edrl.engr.wisc.edu/wp-content/uploads/sites/142/2022/02/Murphy2022_Article_ComparingParallelAndIterativeP.pdf                | 2022 (aceito 2021)        | 2026-12-03 | Paralelo          | 46 alunos; peça física; grupos cientes um do outro        | Parcial/T |
| 3   | How to effectively overcome fixation                    | Wang, Okada, Takagi; Univ. de Tóquio | https://www.frontiersin.org/articles/10.3389/feduc.2023.1183025                                                                      | 2023-10-13                | 2026-12-03 | Fixação           | 53 experimentos; resultados mistos; só inglês             | Parcial/R |
| 4   | Brief2Design                                            | Kikuchi e Ogawa                      | https://arxiv.org/abs/2604.11019                                                                                                     | 2026-04-13                | 2026-12-03 | Briefing          | Só resumo; 6 entrevistas e 12 no teste; ferramenta com IA | Parcial/R |
| 5   | Who is to Blame... Designer-Developer Collaboration     | Zhang et al.                         | https://arxiv.org/pdf/2501.11748                                                                                                     | 2025-01-20                | 2026-12-03 | Design→dev        | 45 artigos; fóruns; um projeto aberto                     | Parcial/T |
| 6   | The WebAIM Million 2026                                 | WebAIM                               | https://webaim.org/projects/million/                                                                                                 | 2026-03-30                | 2026-12-03 | Acessibilidade    | Só falhas automáticas; páginas iniciais                   | Parcial/R |
| 7   | Screen Reader User Survey #11                           | WebAIM                               | https://webaim.org/projects/screenreadersurvey11/                                                                                    | 2026-09-29                | 2026-12-03 | Leitor de tela    | 1.780; amostra não controlada                             | Parcial/R |
| 8   | Screen Reader User Survey #10                           | WebAIM                               | https://webaim.org/projects/screenreadersurvey10/                                                                                    | 2024-02-22                | 2026-12-03 | Leitor de tela    | 1.539; amostra não controlada; já há edição nova          | Parcial/R |
| 9   | What's New in WCAG 2.2                                  | W3C WAI                              | https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/                                                                          | 2023-10-05                | 2026-12-03 | WCAG 2.2          | Página explicativa, não o padrão                          | Parcial/R |
| 10  | ATAG Overview                                           | W3C WAI                              | https://www.w3.org/WAI/standards-guidelines/atag/                                                                                    | Atualizada 2026-11-09     | 2026-12-03 | ATAG              | Visão geral                                               | Parcial/R |
| 11  | ATAG 2.0                                                | W3C                                  | https://www.w3.org/TR/ATAG20/                                                                                                        | Não confirmada na leitura | 2026-12-03 | ATAG              | Ferramenta leu até ~64% do texto; cita WCAG 2.0           | Parcial/R |
| 12  | Selecting Web Accessibility Evaluation Tools            | W3C WAI                              | https://www.w3.org/WAI/test-evaluate/tools/selecting/                                                                                | Atualizada 2024-05-13     | 2026-12-03 | Limites do teste  | Guia, não mede taxa                                       | Parcial/R |
| 13  | Automated Accessibility Coverage Report                 | Deque                                | https://www.deque.com/automated-accessibility-coverage-report/                                                                       | Não informada             | 2026-12-03 | Limites do teste  | Fornecedor; WCAG 2.0/2.1; só HTML                         | Parcial/R |
| 14  | Skill, Will, or Both?                                   | Parthasarathy et al.                 | https://arxiv.org/html/2509.23287v1                                                                                                  | 2025-09-27 (CHI EA 2025)  | 2026-12-03 | Prática           | 160; autorrelato; poucas empresas pequenas                | Parcial/R |
| 15  | Developer Survey 2025: AI                               | Stack Overflow                       | https://survey.stackoverflow.co/2025/ai                                                                                              | 2025                      | 2026-12-03 | IA e retrabalho   | Voluntários; 31.476 a 33.662 por pergunta                 | Parcial/R |
| 16  | Developer Survey 2026                                   | Stack Overflow                       | https://survey.stackoverflow.co/2026/                                                                                                | 2026                      | 2026-12-03 | Confiança em IA   | Voluntários; 14.304 na pergunta; não compara bem com 2025 | Parcial/R |
| 17  | Accessibility tool audit                                | GDS, governo britânico               | https://alphagov.github.io/accessibility-tool-audit/                                                                                 | Atualizada 2018-04-13     | 2026-12-03 | Limites do teste  | Antiga; uma página                                        | Parcial/R |
| 18  | TIC Empresas 2025, lançamento                           | Cetic.br / NIC.br / CGI.br           | https://cetic.br/media/analises/TIC-Empresas-2025-lancamento.pdf                                                                     | 2026                      | 2026-12-03 | Brasil            | Só empresas com 10+ pessoas; valores extraídos de gráfico | Parcial/T |
| 19  | WhatsApp se consolida nas vendas on-line                | Agência Sebrae                       | https://agenciasebrae.com.br/dados/whatsapp-se-consolida-nas-vendas-on-line-enquanto-facebook-e-lojas-proprias-perdem-folego/        | 2026-04-16                | 2026-12-03 | Brasil            | Notícia; sem margem de erro nem modo de coleta            | Parcial/R |
| 20  | Sete em cada 10 pequenos negócios têm perfis nas redes  | Agência Sebrae                       | https://agenciasebrae.com.br/dados/sete-em-cada-10-pequenos-negocios-tem-perfis-nas-redes-sociais-instagram-e-a-plataforma-preferida | 2023-12-19                | 2026-12-03 | Brasil            | Notícia; amostra não informada                            | Parcial/R |
| 21  | Learning about small businesses (study #3)              | Sarah Semark, WordPress              | https://make.wordpress.org/design/2019/02/06/sitebuilding-study-small-business/                                                      | 2019-02-06                | 2026-12-03 | Pequenos negócios | Amostra não informada; antigo                             | Parcial/R |
| 22  | Learning about site builders (study #4)                 | Sarah Semark, WordPress              | https://make.wordpress.org/design/2019/02/07/sitebuilding-study-site-builders/                                                       | 2019-02-07                | 2026-12-03 | Freelancers       | Cinco pessoas; antigo                                     | Parcial/R |
