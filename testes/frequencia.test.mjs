import test from 'node:test';
import assert from 'node:assert/strict';
import { marcarPresenca, alternarPresenca, resumoSemana, semanasSeguidas, situacaoHoje, proximaData, diasDoMes, mudarMes } from '../app/regras/frequencia.js';

test('uma presença por dia, em ordem', () => {
  assert.deepEqual(marcarPresenca(['2026-12-22'], '2026-12-22'), ['2026-12-22']);
  assert.deepEqual(marcarPresenca(['2026-12-22'], '2026-12-21'), ['2026-12-21', '2026-12-22']);
});
test('calendário só altera os últimos 7 dias', () => {
  const h = '2026-12-22';
  assert.deepEqual(alternarPresenca([], '2026-12-16', h), ['2026-12-16']);
  assert.deepEqual(alternarPresenca(['2026-12-16'], '2026-12-16', h), []);
  assert.deepEqual(alternarPresenca([], '2026-12-15', h), []);
  assert.deepEqual(alternarPresenca([], '2026-12-23', h), []);
});
test('resumo da semana vai de segunda a domingo', () => {
  const r = resumoSemana(['2026-12-20', '2026-12-21', '2026-12-22'], '2026-12-22', 3);
  assert.equal(r.feitos, 2);
  assert.equal(r.dias.length, 7);
  assert.deepEqual(r.dias[0], { data: '2026-12-21', marcado: true, futuro: false });
  assert.equal(r.dias[2].futuro, true);
});
test('semanas seguidas: a semana em curso soma quando cumpre e não quebra antes de acabar', () => {
  const duas = ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16'];
  assert.equal(semanasSeguidas(duas, '2026-12-22', 2), 2);
  assert.equal(semanasSeguidas([...duas, '2026-12-21', '2026-12-22'], '2026-12-22', 2), 3);
  assert.equal(semanasSeguidas(['2026-12-07', '2026-12-09'], '2026-12-22', 2), 0);
});
test('semanas seguidas atravessam a virada do ano', () => {
  assert.equal(semanasSeguidas(['2026-12-28', '2027-01-02', '2027-01-04', '2027-01-06'], '2027-01-06', 2), 2);
});
const base = (o) => ({ perfil: { local: 'A', dias: 3 }, sessoes: [], emAndamento: null, ...o });
const feita = (data, status = 'concluida') => ({ data, status, treino: 'A' });
test('situação do dia', () => {
  const h = '2026-12-22';
  assert.equal(situacaoHoje(base({}), h), 'treinar');
  assert.equal(situacaoHoje(base({ emAndamento: {} }), h), 'continuar');
  assert.equal(situacaoHoje(base({ sessoes: [feita(h)] }), h), 'concluido');
  assert.equal(situacaoHoje(base({ sessoes: [feita(h, 'parcial')] }), h), 'treinar');
  assert.equal(situacaoHoje(base({ sessoes: [feita('2026-12-21')] }), h), 'descanso');
  assert.equal(situacaoHoje(base({ perfil: { local: 'A', dias: 4 }, sessoes: [feita('2026-12-21')] }), h), 'treinar');
});
test('próxima data: corpo inteiro descansa um dia; quatro dias segue amanhã', () => {
  assert.equal(proximaData({ local: 'A', dias: 3 }, '2026-12-22'), '2026-12-24');
  assert.equal(proximaData({ local: 'A', dias: 4 }, '2026-12-22'), '2026-12-23');
});
test('calendário do mês começa na segunda e marca o que dá para mudar', () => {
  const r = diasDoMes('2026-12', ['2026-12-22'], '2026-12-22');
  assert.equal(r.vazios, 1); // 1/12/2026 é terça
  assert.equal(r.dias.length, 31);
  assert.deepEqual(r.dias[21], { data: '2026-12-22', dia: 22, marcado: true, podeMudar: true, futuro: false });
  assert.deepEqual([r.dias[15].podeMudar, r.dias[14].podeMudar, r.dias[22].podeMudar, r.dias[22].futuro], [true, false, false, true]);
  assert.equal(diasDoMes('2028-02', [], '2026-12-22').dias.length, 29);
});
test('mudar de mês atravessa o ano', () => {
  assert.equal(mudarMes('2026-12', 1), '2027-01');
  assert.equal(mudarMes('2026-01', -1), '2025-12');
});
