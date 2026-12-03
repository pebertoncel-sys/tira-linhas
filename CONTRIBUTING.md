# Contribuir

1. Rode `npm ci`.
2. Faça uma mudança pequena, com teste.
3. Rode `npm run format`, `npm run typecheck`, `npm run lint`, `npm test` e `npm run test:e2e`.
4. Diga o que não testou.

Regras do projeto:

- `src/core` não usa navegador, rede nem disco.
- Nada é gravado no site de alguém sem a pessoa ver a mudança e autorizar.
- Nenhum pedido à internet em uso normal.
- Dependência nova precisa de motivo e licença compatível com MIT. Depois rode `node scripts/terceiros.mjs`.
- Não use texto, marca, imagem ou desenho copiado de outro site.
- Textos em português simples.
