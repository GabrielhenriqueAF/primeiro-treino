import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoDePoucos, dicaDoDia, tempoEstimado, dataPorExtenso, listaDeIncomodos, nomeDoDia, resumoDoItem, musculosDoDia, resumoDoDia, resumoFeito, nomeDoFoco } from '../app/textos.js';
import { somarDia } from '../app/regras/alimentos.js';

const it = (o) => ({ grupo: 'quad', tipo: 'peso', previstas: 2, meta: 10, ...o });
test('dica do peso nunca inventa quilos', () => {
  assert.match(dicaDoDia(it(), undefined, false), /menor peso/);
  assert.match(dicaDoDia(it(), { peso: 20, dica: 'subir' }, false), /próximo peso acima de 20 kg/);
  assert.match(dicaDoDia(it(), { peso: 12.5, dica: 'descer' }, false), /logo abaixo de 12,5 kg/);
  assert.match(dicaDoDia(it(), { peso: 20, dica: 'manter' }, false), /20 kg/);
  assert.doesNotMatch(dicaDoDia(it(), { peso: null, dica: 'subir' }, false), /null|kg/);
  assert.match(dicaDoDia(it(), { peso: 20, dica: 'subir' }, true), /menos peso/);
});
test('tempo estimado em blocos de 5 minutos', () => {
  const t = tempoEstimado(Array.from({ length: 6 }, () => it()));
  assert.equal(t % 5, 0);
  assert.ok(t >= 25 && t <= 40, String(t));
});
test('data por extenso em português', () => {
  assert.equal(dataPorExtenso('2026-12-24'), 'quinta-feira, 24 de dezembro');
});
test('somarDia soma os nutrientes registrados e aceita dia vazio', () => {
  assert.deepEqual(somarDia([{ kcal: 100, p: 10, c: 5, g: 2 }, { kcal: 50.5, p: 1, c: 5, g: 0 }]), { kcal: 150.5, p: 11, c: 10, g: 2 });
  assert.deepEqual(somarDia(undefined), { kcal: 0, p: 0, c: 0, g: 0 });
});
test('gráviton: a dica fala em ajuda, no sentido certo', () => {
  const g = it({ ajuda: true });
  assert.match(dicaDoDia(g, undefined, false), /bastante ajuda/);
  assert.match(dicaDoDia(g, { peso: 40, dica: 'subir' }, false), /logo abaixo de 40 kg/);
  assert.match(dicaDoDia(g, { peso: 40, dica: 'descer' }, false), /próximo peso acima de 40 kg/);
  assert.match(dicaDoDia(g, { peso: 40, dica: 'manter' }, true), /mais ajuda/);
});
test('nome do dia: hoje, ontem ou data curta', () => {
  assert.equal(nomeDoDia('2026-12-22', '2026-12-22'), 'Hoje');
  assert.equal(nomeDoDia('2026-12-21', '2026-12-22'), 'Ontem');
  assert.equal(nomeDoDia('2026-12-20', '2026-12-22'), 'domingo, 20/12');
});
test('lista de incômodos em português', () => {
  assert.equal(listaDeIncomodos(['joelho', 'ombro']), 'do joelho e do ombro');
});
test('quanto fazer em uma linha', () => {
  assert.equal(resumoDoItem({ previstas: 2, meta: 20, tipo: 'tempo' }), '2 séries de 20 segundos');
});
test('com menos de 4 exercícios, o app avisa e sugere um profissional', () => {
  assert.equal(avisoDePoucos(4), null);
  assert.match(avisoDePoucos(3), /sobraram só 3 exercícios.*professor/s);
  assert.match(avisoDePoucos(1), /sobrou só 1 exercício/);
  assert.match(avisoDePoucos(0), /não sobrou/);
});
test('nome do foco', () => {
  assert.equal(nomeDoFoco([]), 'Corpo todo por igual');
  assert.equal(nomeDoFoco(['gluteo', 'coxa']), 'Glúteo e coxas');
  assert.equal(nomeDoFoco(['costas', 'ombro', 'braco']), 'Costas, ombros e braços');
  assert.equal(nomeDoFoco(['seios']), 'Corpo todo e caminhada');
});
test('músculos do dia, sem repetir a coxa e no máximo 4', () => {
  const itens = (...g) => g.map((grupo) => ({ grupo }));
  assert.equal(musculosDoDia(itens('gluteo', 'quad', 'post', 'pant')), 'Glúteo, coxa e panturrilha');
  assert.equal(musculosDoDia(itens('peito', 'peito', 'ombro', 'triceps')), 'Peito, ombro e tríceps');
  assert.equal(musculosDoDia(itens('peito', 'ombro', 'quad', 'peito', 'ombro', 'triceps', 'abdomen')), 'Peito, ombro, coxa e tríceps');
  assert.equal(musculosDoDia([]), '');
});
test('a linha embaixo do nome diz os músculos; no corpo todo, diz por onde começa', () => {
  const fichas = { 'leg-press': { nome: 'Leg press' } };
  const itens = [{ id: 'leg-press', grupo: 'quad' }, { id: 'x', grupo: 'peito' }];
  assert.equal(resumoDoDia('Treino A: corpo todo', itens, fichas), 'Começa com leg press');
  assert.equal(resumoDoDia('Treino C: pernas e costas', itens, fichas), 'Coxa e peito');
  assert.equal(resumoDoDia('Treino A: corpo todo', [], fichas), '');
});
test('o que foi feito em um exercício, em uma linha', () => {
  const s = (reps, peso = null) => ({ reps, peso });
  assert.equal(resumoFeito({ tipo: 'peso', series: [s(10, 40), s(12, 52.5)] }), '2 séries, até 52,5 kg');
  assert.equal(resumoFeito({ tipo: 'peso', series: [s(10, 40)] }), '1 série, 40 kg');
  assert.equal(resumoFeito({ tipo: 'peso', series: [s(10, 40), s(8, 40)] }), '2 séries, 40 kg');
  assert.equal(resumoFeito({ tipo: 'peso', ajuda: true, series: [s(10, 40), s(8, 30)] }), '2 séries, 30 kg de ajuda');
  assert.equal(resumoFeito({ tipo: 'peso', series: [s(10), s(12)] }), '2 séries, até 12 repetições');
  assert.equal(resumoFeito({ tipo: 'corpo', series: [s(1)] }), '1 série, 1 repetição');
  assert.equal(resumoFeito({ tipo: 'tempo', series: [s(20), s(30)] }), '2 séries, até 30 segundos');
});
