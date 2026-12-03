// Gera TERCEIROS.md com o texto das licenças do que é instalado em produção. Uso: node scripts/terceiros.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const trava = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages;
const partes = [];
for (const [caminho, p] of Object.entries(trava)) {
  if (!caminho || p.dev || p.devOptional || !existsSync(caminho)) continue;
  const nome = caminho.replace(/^.*node_modules\//, '');
  const pac = JSON.parse(readFileSync(join(caminho, 'package.json'), 'utf8'));
  const textos = readdirSync(caminho)
    .filter((f) => /^(licen[cs]e|notice|copying|ofl)/i.test(f))
    .map((f) => `### ${f}\n\n\`\`\`text\n${readFileSync(join(caminho, f), 'utf8').trim()}\n\`\`\``);
  partes.push({ nome, versao: p.version, licenca: pac.license ?? 'NÃO INFORMADA', textos });
}
partes.sort((a, b) => a.nome.localeCompare(b.nome));
const linhas = partes.map(
  (p) => `| ${p.nome} | ${p.versao} | ${p.licenca} | ${p.textos.length ? 'sim' : 'não vem no pacote'} |`,
);
writeFileSync(
  'TERCEIROS.md',
  `# Avisos de terceiros

Gerado por \`node scripts/terceiros.mjs\`. Lista só o que roda com a aplicação, com o texto de licença que vem em cada pacote.

- **axe-core** (MPL-2.0) é usado sem alteração. Quem alterar um arquivo dele precisa publicar esse arquivo na mesma licença.
- **Fontes** (OFL-1.1): vão junto no ZIP exportado. A licença permite. Não venda as fontes sozinhas e mantenha o aviso.
- As ferramentas de desenvolvimento (Vite, Biome, TypeScript, playwright-core e outras) não são redistribuídas aqui. As licenças delas estão em \`node_modules\`.
- Isto não é parecer jurídico.

| Pacote | Versão | Licença | Texto incluído |
|---|---|---|---|
${linhas.join('\n')}

${partes.map((p) => `## ${p.nome} ${p.versao} (${p.licenca})\n\n${p.textos.join('\n\n')}`).join('\n\n')}
`,
);
console.log(linhas.join('\n'));
