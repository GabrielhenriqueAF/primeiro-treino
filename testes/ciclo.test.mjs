import test from 'node:test';
import assert from 'node:assert/strict';
import { PRAZOS, ciclo, renovarCiclo } from '../app/regras/ciclo.js';

const p = (o = {}) => ({ prazo: 12, inicioCiclo: '2026-12-22', ...o });

test('conta a semana em que a pessoa está', () => {
  assert.deepEqual(ciclo(p(), '2026-12-22'), { semana: 1, total: 12, acabou: false });
  assert.deepEqual(ciclo(p(), '2026-12-28'), { semana: 1, total: 12, acabou: false });
  assert.deepEqual(ciclo(p(), '2026-12-29'), { semana: 2, total: 12, acabou: false });
});
test('no fim do prazo avisa, e não passa do total', () => {
  assert.deepEqual(ciclo(p({ prazo: 8 }), '2027-02-15'), { semana: 8, total: 8, acabou: false });
  assert.deepEqual(ciclo(p({ prazo: 8 }), '2027-02-16'), { semana: 8, total: 8, acabou: true });
  assert.deepEqual(ciclo(p({ prazo: 8 }), '2028-01-01'), { semana: 8, total: 8, acabou: true });
});
test('sem prazo, ou com data no futuro, não quebra', () => {
  assert.equal(ciclo(p({ prazo: null }), '2026-12-22'), null);
  assert.equal(ciclo({}, '2026-12-22'), null);
  assert.equal(ciclo(p(), '2026-12-01').semana, 1);
});
test('renovar começa de novo na semana 1, sem mexer no resto do perfil', () => {
  const novo = renovarCiclo({ ...p(), focos: ['costas'] }, '2027-03-20');
  assert.deepEqual(ciclo(novo, '2027-03-20'), { semana: 1, total: 12, acabou: false });
  assert.deepEqual(novo.focos, ['costas']);
});
test('os prazos oferecidos', () => { assert.deepEqual(PRAZOS, [8, 12, 24]); });
