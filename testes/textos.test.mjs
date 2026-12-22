import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoDePoucos, dicaDoDia, tempoEstimado, dataPorExtenso, listaDeIncomodos, nomeDoDia, resumoDoItem } from '../app/textos.js';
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
