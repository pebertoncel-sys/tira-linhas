# Tira-linhas

Oficina local para conceber, prototipar, revisar e melhorar sites. Roda no seu computador, sem conta e sem IA externa. O nome vem da caneta de desenho técnico.

**Estado:** versão 0.1.0, um MVP. Funciona e tem testes, mas ainda não foi testado por pessoas reais nem com leitor de tela.

## O que faz

| Etapa     | Recursos                                                                                                                                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pedido    | Aceita pedido vago. Mostra o que supôs, o que falta e o que se contradiz. Avisa sobre cópia, promessa sem base, dados reais e ativos sem licença.                                                                                  |
| Direções  | Propõe quatro caminhos com composição, cor, letra e forma diferentes, também nas páginas internas e no celular. Dá para comparar, combinar, ajustar e guardar.                                                                     |
| Protótipo | Gera um site de várias páginas com carregando, vazio, erro e sucesso. Edita, trava, oculta e move seções. Usa imagens próprias com licença e texto alternativo. Avisa onde o nome antigo da marca ficou. Guarda e compara versões. |
| Revisão   | Lê uma pasta, um código colado ou o protótipo. Mede no navegador em três larguras. Mostra cada correção antes de aplicar, guarda cópia e desfaz.                                                                                   |
| Entrega   | ZIP com HTML, CSS, JavaScript, fontes, licenças das fontes, cores e medidas (tokens), imagens com créditos e guia. Não depende do Tira-linhas para abrir.                                                                          |

## Instalar e abrir

Precisa de [Node.js](https://nodejs.org) 22.18 ou mais novo.

```sh
npm ci
npm start
```

Abra http://127.0.0.1:4210. A prévia usa a porta seguinte. Para outra porta, defina `PORT`. Para parar, use Ctrl+C.

Os projetos e as imagens enviadas ficam em `dados/`. Para outro lugar, defina `TIRA_LINHAS_DADOS`. Projeto excluído vai para a Lixeira, na tela inicial.

Para revisar pelo terminal, sem abrir a tela:

```sh
npm run audit -- "C:/caminho/do/site"
```

## Testar

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

`test:e2e` usa o Chrome ou o Edge já instalado. Não baixa navegador. Para escolher, defina `TL_NAVEGADOR` como `chrome` ou `msedge`; `firefox` e `chromium` funcionam se o navegador do Playwright estiver instalado à parte. Se o navegador não abrir, a suíte para com uma mensagem só. Os resultados reais estão em [docs/AVALIACAO.md](docs/AVALIACAO.md).

## Limites

- **Não há IA.** Os textos são simples e as direções saem de sete composições. Duas pessoas com briefings parecidos podem receber ideias parecidas.
- **Teste automático acha só uma parte dos problemas.** Sem achado não quer dizer site acessível.
- A revisão corrige HTML e CSS. JSX, Vue, SCSS e LESS são lidos antes de compilar e só geram hipóteses, sem correção. Svelte, Astro, PHP e scripts não são lidos.
- Imagens em SVG não são aceitas, por segurança. Use JPG, PNG ou WebP.
- A lista do Git compara a pasta com o que foi adicionado (`git add`) sem rodar o git. Arquivos novos, ocultos e o que já foi adicionado não aparecem. Arquivo grande demais ou repositório em formato que o Tira-linhas não lê aparece como aviso.
- Em pasta grande, a revisão lê até 48 MB e por até 30 s, começando pelo `index.html` da raiz, e avisa o que ficou de fora.
- Formulários do protótipo são simulação. Nada é enviado.
- Testado só no Windows, com Chrome e Edge. Firefox, Safari, macOS e Linux não foram testados.
- A contagem de problemas não mede beleza. A nota de design em [docs/RUBRICA.md](docs/RUBRICA.md) é opinião.

## Segurança e privacidade

- Só este computador acessa, com código de acesso por sessão.
- O site revisado roda em outra origem e não carrega nada da internet.
- A revisão só lê. Gravar exige o seu clique em “Autorizo”.
- Nenhuma telemetria, conta ou banco externo.

## Evoluir

Comece por [docs/ARQUITETURA.md](docs/ARQUITETURA.md) e [docs/BACKLOG.md](docs/BACKLOG.md). Para contribuir: [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença

[MIT](LICENSE). O que vem de terceiros está em [TERCEIROS.md](TERCEIROS.md).
