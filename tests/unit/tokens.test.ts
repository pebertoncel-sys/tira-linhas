import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisarBrief, briefVazio } from '../../src/core/brief.ts';
import { proporDirecoes } from '../../src/core/direcoes.ts';
import { acharPar, FONTES } from '../../src/core/fontes.ts';
import { tokensJson } from '../../src/core/tokens.ts';

const b = { ...briefVazio(), nome: 'Padaria', oferta: 'Pão', conteudo: 'Pão de casa\nFocaccia' };
const direcoes = [0, 1, 2, 3, 4, 5].flatMap((s) => proporDirecoes(analisarBrief(b).efetivo, s));

test('tokens.json: fonte cai na mesma reserva do CSS (serifada em serifada)', () => {
  let serifadas = 0;
  for (const d of direcoes) {
    const t = JSON.parse(tokensJson(d));
    const par = acharPar(d.tipo);
    for (const [papel, id] of [
      ['titulo', par.titulo],
      ['corpo', par.corpo],
    ] as const) {
      const pilha = t.fonte[papel].$value as string[];
      const f = FONTES[id];
      assert.equal(pilha[0], f.familia);
      assert.equal(pilha.slice(1).join(', '), f.reserva.replace(/"/g, ''), `${d.nome} ${papel}`);
      if (/(^|, )serif$/.test(f.reserva)) {
        serifadas++;
        assert.equal(pilha.at(-1), 'serif');
      }
    }
  }
  assert.ok(serifadas > 0, 'o teste passou por alguma fonte serifada');
});

test('tokens.json: formato que o Style Dictionary 5 lê (DTCG com cor e medida em objeto)', () => {
  for (const d of direcoes) {
    const t = JSON.parse(tokensJson(d));
    for (const [g, grupo] of Object.entries<Record<string, any>>(t)) {
      if (g.startsWith('$')) continue;
      assert.ok(grupo.$type, g);
      for (const [k, tok] of Object.entries<any>(grupo)) {
        if (k.startsWith('$')) continue;
        assert.ok(/^[a-z0-9-]+$/.test(k), `${g}.${k}`);
        const v = tok.$value;
        if (grupo.$type === 'color') {
          assert.equal(v.colorSpace, 'srgb');
          assert.match(v.hex, /^#[0-9a-f]{6}$/i);
          assert.equal(v.components.length, 3);
          const deHex = [1, 3, 5].map((i) => Number.parseInt(v.hex.slice(i, i + 2), 16) / 255);
          v.components.forEach((c: number, i: number) => {
            assert.ok(Math.abs(c - deHex[i]!) < 1e-3);
          });
        }
        if (grupo.$type === 'dimension') assert.ok(v.unit === 'px' && Number.isFinite(v.value) && v.value >= 0);
      }
    }
  }
});
