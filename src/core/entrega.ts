import { analisarBrief } from './brief.ts';
import { descreverForma, PARTIDOS } from './direcoes.ts';
import { acharPar, FONTES, fontesDoPar } from './fontes.ts';
import { medirPaleta } from './paleta.ts';
import { NOMES_SECAO, VARIANTES } from './site.ts';
import type { Brief, Direcao, Site } from './tipos.ts';

const limpo = (s: string) =>
  s
    .replace(/[\r\n]+/g, ' ')
    .replace(/\|/g, '/')
    .trim();

/** Documento de entrega que acompanha os arquivos exportados. */
export function documentoEntrega(brief: Brief, d: Direcao, site: Site): string {
  const a = analisarBrief(brief);
  const par = acharPar(d.tipo);
  const exemplos = site.secoes.filter((s) => s.exemplo && !s.oculta).map((s) => NOMES_SECAO[s.tipo]);
  return `# Entrega: ${limpo(a.efetivo.nome)}

Gerado pelo Tira-linhas. Este é um protótipo: confira textos, contato e regras antes de publicar.

## Como abrir

Abra \`index.html\` no navegador. Não precisa instalar nada. Para testar com servidor local: \`npx serve .\` (baixa uma ferramenta de terceiros) ou \`python -m http.server\`.

## Estrutura

| Arquivo | Para que serve |
|---|---|
| \`index.html\` e outras páginas | Conteúdo, em HTML semântico |
| \`tokens.css\` | Cores, letras, tamanhos e espaços como variáveis |
| \`tokens.json\` | Os mesmos valores no formato DTCG. Testado no Style Dictionary 5.8; não testado no Figma |
| \`estilos.css\` | Componentes e composições; usa só os tokens |

“Tokens” é o nome técnico das cores e medidas do site. Na tela do Tira-linhas eles aparecem como “cores e medidas”.
| \`script.js\` | Formulário, busca e estados simulados |
| \`fontes/\` | Fontes em WOFF2 e suas licenças OFL |

## Direção escolhida: ${limpo(d.nome)}

${PARTIDOS[d.partido].descricao}

${d.justificativa.map((j) => `- ${limpo(j)}`).join('\n')}

- Letras: ${par.nome}
- Forma: ${descreverForma(d.forma)}
- O que se perde: ${d.concessoes.join(' ')}

### Riscos de leitura

${d.riscos.map((r) => `- ${r}`).join('\n')}

### Contraste medido

| Par | Valor | Mínimo |
|---|---|---|
${medirPaleta(d.paleta)
  .map((m) => `| ${m.par} | ${m.valor.toFixed(2)} | ${m.minimo} |`)
  .join('\n')}

## Seções

${site.secoes.map((s) => `- ${NOMES_SECAO[s.tipo]}: ${VARIANTES[s.tipo][s.variante] ?? s.variante}${s.oculta ? ' (oculta na página inicial)' : ''}${s.exemplo ? ' (texto de exemplo)' : ''}`).join('\n')}

## Premissas

${a.premissas.map((p) => `- ${p.campo}: ${limpo(p.valor)}. ${p.motivo}`).join('\n') || '- Nenhuma.'}

## Falta antes de publicar

${[...a.materiais, ...(exemplos.length ? [`Trocar os textos de exemplo em: ${exemplos.join(', ')}`] : [])].map((m) => `- [ ] ${m}`).join('\n')}
- [ ] Ligar o formulário a um serviço de verdade (hoje nada é enviado)
- [ ] Remover as caixas “Estado do protótipo”
- [ ] Testar com teclado, leitor de tela e pessoas

## Limites

- A checagem de contraste não prova acessibilidade completa.
- As fontes cobrem o alfabeto latino básico, que inclui o português.
- Os desenhos são originais e gerados por código. Não há fotos nem marcas de terceiros.

## Licenças

Fontes OFL-1.1: ${fontesDoPar(par)
    .map((f) => FONTES[f].familia)
    .join(', ')}. Os textos que você escreveu são seus.
`;
}
