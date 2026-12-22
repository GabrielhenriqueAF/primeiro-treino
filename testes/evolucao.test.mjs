import test from 'node:test';
import assert from 'node:assert/strict';
import { lerPeso, metaDeHoje, pesoSugerido, prescrever, evoluir, metaParaPeso } from '../app/regras/evolucao.js';

const PESO = { tipo: 'peso' }, CORPO = { tipo: 'corpo' }, TEMPO = { tipo: 'tempo' };
const item = (reps, { meta, peso = null, sensacao = 'medida', previstas = reps.length }) =>
  ({ previstas, meta, sensacao, series: reps.map((r) => ({ reps: r, peso })) });

test('lerPeso aceita vírgula e recusa o que não é peso', () => {
  assert.equal(lerPeso('12,5'), 12.5);
  assert.equal(lerPeso(' 20 kg '), 20);
  assert.equal(lerPeso('0'), 0);
  for (const ruim of ['abc', '-3', '', '1.2.3', '5000']) assert.equal(lerPeso(ruim), null, ruim);
});
test('primeira vez com peso: meta 10, sem inventar quilos', () => {
  assert.deepEqual(prescrever(PESO, undefined, 2), { series: 2, meta: 10, tipo: 'peso', peso: null, dica: 'inicio' });
});
test('com peso: a meta sobe de 1 em 1 até 12 e então pede mais peso', () => {
  let { progresso: p } = evoluir(PESO, undefined, item([10, 10], { meta: 10, peso: 20 }), false);
  assert.deepEqual([p.meta, p.peso, p.dica], [11, 20, 'manter']);
  p = evoluir(PESO, p, item([11, 11], { meta: 11, peso: 20 }), false).progresso;
  assert.equal(p.meta, 12);
  p = evoluir(PESO, p, item([12, 12], { meta: 12, peso: 20 }), false).progresso;
  assert.deepEqual([p.meta, p.peso, p.dica], [12, 20, 'subir']);
});
test('peso maior que o último: meta do dia volta para 8', () => {
  const prescricao = { meta: 12, peso: 20 };
  assert.equal(metaParaPeso(PESO, prescricao, 25), 8);
  assert.equal(metaParaPeso(PESO, prescricao, 20), 12);
  assert.equal(metaParaPeso(PESO, { meta: 10, peso: null }, 25), 10);
  const p = evoluir(PESO, { meta: 12, peso: 20, seriesExtras: 0, dica: 'subir' }, item([8, 8], { meta: 12, peso: 25 }), false).progresso;
  assert.deepEqual([p.meta, p.peso, p.dica], [9, 25, 'manter']);
});
test('não cumpriu a meta: repete', () => {
  const p = evoluir(PESO, { meta: 11, peso: 20, seriesExtras: 0, dica: 'manter' }, item([11, 9], { meta: 11, peso: 20 }), false).progresso;
  assert.deepEqual([p.meta, p.dica], [11, 'manter']);
});
test('difícil com série abaixo de 8: sugere descer o peso', () => {
  const p = evoluir(PESO, { meta: 10, peso: 20, seriesExtras: 0, dica: 'manter' }, item([10, 7], { meta: 10, peso: 20, sensacao: 'dificil' }), false).progresso;
  assert.equal(p.dica, 'descer');
});
test('difícil com tudo cumprido: repete peso e meta', () => {
  const p = evoluir(PESO, { meta: 12, peso: 20, seriesExtras: 0, dica: 'manter' }, item([12, 12], { meta: 12, peso: 20, sensacao: 'dificil' }), false).progresso;
  assert.deepEqual([p.meta, p.dica], [12, 'manter']);
});
test('série que faltou conta como meta não cumprida', () => {
  const p = evoluir(PESO, undefined, item([10], { meta: 10, peso: 20, previstas: 2 }), false).progresso;
  assert.equal(p.meta, 10);
});
test('peso não anotado mantém o último peso conhecido', () => {
  assert.equal(evoluir(PESO, { meta: 10, peso: 20, seriesExtras: 0, dica: 'manter' }, item([10, 10], { meta: 10 }), false).progresso.peso, 20);
});
test('sem peso: começa em 8, vai até 15 e oferece o degrau', () => {
  assert.equal(prescrever(CORPO, undefined, 2).meta, 8);
  assert.equal(evoluir(CORPO, undefined, item([8, 8], { meta: 8 }), true).progresso.meta, 9);
  const r = evoluir(CORPO, { meta: 15, peso: null, seriesExtras: 0, dica: 'manter' }, item([15, 15], { meta: 15 }), true);
  assert.equal(r.oferecerDegrau, true);
});
test('sem degrau seguinte: mais uma série até o total de 4, depois mais devagar', () => {
  const p15 = { meta: 15, peso: null, seriesExtras: 0, dica: 'manter' };
  const a = evoluir(CORPO, p15, item([15, 15], { meta: 15 }), false);
  assert.deepEqual([a.oferecerDegrau, a.progresso.seriesExtras], [false, 1]);
  assert.equal(prescrever(CORPO, a.progresso, 3).series, 4);
  assert.equal(prescrever(CORPO, { ...p15, seriesExtras: 2 }, 3).series, 4);
  const b = evoluir(CORPO, { ...p15, seriesExtras: 1 }, item([15, 15, 15, 15], { meta: 15 }), false);
  assert.deepEqual([b.progresso.seriesExtras, b.progresso.dica], [1, 'devagar']);
});
test('tempo: sobe 5 segundos só se completou e não foi difícil', () => {
  assert.equal(prescrever(TEMPO, undefined, 2).meta, 20);
  assert.equal(evoluir(TEMPO, undefined, item([20, 20], { meta: 20 }), true).progresso.meta, 25);
  assert.equal(evoluir(TEMPO, undefined, item([20, 12], { meta: 20 }), true).progresso.meta, 20);
  assert.equal(evoluir(TEMPO, undefined, item([20, 20], { meta: 20, sensacao: 'dificil' }), true).progresso.meta, 20);
  assert.equal(evoluir(TEMPO, { meta: 45, peso: null, seriesExtras: 0, dica: 'manter' }, item([45, 45], { meta: 45 }), true).oferecerDegrau, true);
});
test('gráviton: menos ajuda é que é mais difícil', () => {
  const AJUDA = { tipo: 'peso', ajuda: true };
  assert.equal(metaParaPeso(AJUDA, { meta: 12, peso: 40 }, 35), 8);
  assert.equal(metaParaPeso(AJUDA, { meta: 12, peso: 40 }, 45), 12);
  assert.equal(prescrever(AJUDA, undefined, 2).ajuda, true);
});
test('campo de peso só vem preenchido quando é para repetir o peso', () => {
  const p = (dica) => ({ peso: 40, meta: 12, dica });
  assert.equal(pesoSugerido({ series: [] }, p('manter'), false), 40);
  assert.equal(pesoSugerido({ series: [] }, p('manter'), true), null);
  assert.equal(pesoSugerido({ series: [] }, p('subir'), false), null);
  assert.equal(pesoSugerido({ series: [] }, p('descer'), false), null);
  assert.equal(pesoSugerido({ series: [{ peso: 45 }] }, p('subir'), false), 45);
  assert.equal(pesoSugerido({ series: [] }, undefined, false), null);
});
test('quando é para subir o peso, a meta do dia já aparece em 8', () => {
  const ficha = { tipo: 'peso' };
  assert.equal(metaDeHoje(ficha, { meta: 12 }, { peso: 40, dica: 'subir' }, null, false), 8);
  assert.equal(metaDeHoje(ficha, { meta: 12 }, { peso: 40, dica: 'subir' }, 40, false), 12);
  assert.equal(metaDeHoje(ficha, { meta: 12 }, { peso: 40, dica: 'subir' }, null, true), 12);
  assert.equal(metaDeHoje(ficha, { meta: 10 }, undefined, 20, false), 10);
});
