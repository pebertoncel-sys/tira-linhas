import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { PARTIDOS, proporDirecoes } from '../../src/core/direcoes.ts';
import { ALTERNATIVAS, montarSite, VARIANTES, varianteDa } from '../../src/core/site.ts';
import type { Partido } from '../../src/core/tipos.ts';

const e = analisarBrief({ ...briefVazio(), nome: 'Padaria', oferta: 'Pão', setor: 'loja' }).efetivo;
const base = proporDirecoes(e, 0)[0]!;
const partidos = Object.keys(PARTIDOS) as Partido[];

test('variação: abertura e ofertas fixas; o resto muda com a semente, só entre opções válidas', () => {
  for (const partido of partidos) {
    const combinacoes = new Set<string>();
    const fixas = new Set<string>();
    for (let semente = 0; semente < 64; semente++) {
      const site = montarSite(e, { ...base, partido, semente }, null);
      for (const s of site.secoes) assert.ok(Object.hasOwn(VARIANTES[s.tipo], s.variante), `${partido} ${s.variante}`);
      fixas.add(
        site.secoes
          .filter((s) => s.tipo === 'hero' || s.tipo === 'ofertas')
          .map((s) => s.variante)
          .join(),
      );
      combinacoes.add(site.secoes.map((s) => s.variante).join());
    }
    assert.equal(fixas.size, 1, `${partido}: abertura e ofertas não mudam`);
    assert.ok(combinacoes.size >= 4, `${partido}: ${combinacoes.size} combinações`);
    assert.ok(!ALTERNATIVAS[partido].hero && !ALTERNATIVAS[partido].ofertas);
  }
});

test('variação: a mesma direção dá sempre o mesmo site; direções da mesma composição podem diferir', () => {
  const d = { ...base, partido: 'mapa' as const, semente: 12345 };
  assert.deepEqual(montarSite(e, d, null), montarSite(e, { ...d }, null));
  assert.notEqual(varianteDa({ ...d, semente: 0 }, 'processo'), varianteDa({ ...d, semente: 1 }, 'processo'));
  // Semente antiga ou estranha não quebra.
  for (const semente of [-7, 0.5, Number.MAX_SAFE_INTEGER])
    assert.ok(Object.hasOwn(VARIANTES.sobre, varianteDa({ ...d, semente }, 'sobre')));
});
