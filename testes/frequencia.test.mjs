import test from 'node:test';
import assert from 'node:assert/strict';
import { marcarPresenca, alternarPresenca, resumoSemana, semanasSeguidas, situacaoHoje, proximaData } from '../app/regras/frequencia.js';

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
  assert.deepEqual(resumoSemana(['2026-12-20', '2026-12-21', '2026-12-22'], '2026-12-22', 3), { feitos: 2, meta: 3 });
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
  assert.equal(situacaoHoje(base({ perfil: { local: 'A', dias: 4 }, sessoes: [{ ...feita('2026-12-21'), treino: 'S1' }] }), h), 'treinar');
});
test('próxima data: corpo inteiro descansa um dia; quatro dias segue amanhã', () => {
  assert.equal(proximaData({ local: 'A', dias: 3 }, '2026-12-22', 'A'), '2026-12-24');
  assert.equal(proximaData({ local: 'A', dias: 4 }, '2026-12-22', 'S1'), '2026-12-23');
});
test('depois de mudar o plano, vale o que a pessoa treinou ontem, não o código do treino', () => {
  const perfil = { local: 'A', dias: 4, focos: [], incomodos: [], agenda: null };
  const pernas = { data: '2026-12-21', status: 'concluida', treino: 'G1', itens: [{ grupo: 'gluteo' }, { grupo: 'quad' }] };
  assert.equal(situacaoHoje({ perfil, sessoes: [pernas], emAndamento: null }, '2026-12-22'), 'treinar', 'pernas ontem, parte de cima hoje');
  assert.equal(proximaData(perfil, '2026-12-21', pernas), '2026-12-22');
  const costas = { ...pernas, treino: 'P3', itens: [{ grupo: 'costas' }] };
  assert.equal(situacaoHoje({ perfil, sessoes: [costas], emAndamento: null }, '2026-12-22'), 'descanso');
  assert.equal(proximaData(perfil, '2026-12-21', costas), '2026-12-23');
});
test('com agenda, a próxima data é um dia marcado, e pula o dia seguido que repetiria o músculo', () => {
  const p = { local: 'A', dias: 3, focos: [], incomodos: [], agenda: { dias: [2, 3, 5], hora: '19:00' } };
  assert.equal(proximaData(p, '2026-12-22', 'A'), '2026-12-25');
  assert.equal(proximaData({ ...p, dias: 4, agenda: { dias: [1, 2, 4, 5], hora: '19:00' } }, '2026-12-22', 'I1'), '2026-12-24');
  assert.equal(proximaData({ ...p, dias: 5, focos: ['gluteo'], agenda: { dias: [1, 2, 3, 4, 5], hora: '19:00' } }, '2026-12-22', 'S1'), '2026-12-23');
});
test('fora do dia marcado é folga, a não ser que a pessoa esteja devendo treino na semana', () => {
  const perfil = { local: 'A', dias: 3, focos: [], incomodos: [], agenda: { dias: [1, 3, 5], hora: '19:00' } };
  const s = (data, treino = 'A') => ({ data, treino, status: 'concluida' });
  const e = (sessoes, o = {}) => ({ perfil: { ...perfil, ...o }, sessoes, emAndamento: null });
  // 24/12/2026 é quinta.
  assert.equal(situacaoHoje(e([]), '2026-12-24'), 'treinar', 'quem nunca treinou pode começar hoje');
  assert.equal(situacaoHoje(e([s('2026-12-20'), s('2026-12-21', 'B')]), '2026-12-24'), 'treinar', 'faltou na quarta');
  assert.equal(situacaoHoje(e([s('2026-12-21'), s('2026-12-22', 'B')]), '2026-12-24'), 'folga');
  assert.equal(situacaoHoje(e([s('2026-12-21'), s('2026-12-23', 'B')]), '2026-12-24'), 'descanso');
  assert.equal(situacaoHoje(e([s('2026-12-21'), s('2026-12-23', 'B')]), '2026-12-25'), 'treinar');
  assert.equal(situacaoHoje(e([s('2026-12-21'), s('2026-12-22', 'B')], { agenda: null }), '2026-12-24'), 'treinar');
});
test('cinco dias seguidos não viram descanso quando o músculo muda', () => {
  const perfil = { local: 'A', dias: 5, focos: ['costas'], incomodos: [], agenda: null };
  assert.equal(situacaoHoje({ perfil, sessoes: [{ data: '2026-12-21', treino: 'P1', status: 'concluida' }], emAndamento: null }, '2026-12-22'), 'treinar');
});
test('dia marcado antes de a pessoa começar não conta como falta', () => {
  const perfil = { local: 'A', dias: 4, focos: [], incomodos: [], agenda: { dias: [1, 2, 4, 5], hora: '19:00' } };
  const s = (data, treino) => ({ data, treino, status: 'concluida' });
  // Começou na quinta, 24/12/2026: segunda e terça ainda não existiam para ela.
  const sessoes = [s('2026-12-24', 'S1'), s('2026-12-25', 'I1')];
  assert.equal(situacaoHoje({ perfil, sessoes, emAndamento: null }, '2026-12-26'), 'folga');
});
test('repor treino nunca vira três dias seguidos sem descanso', () => {
  const perfil = { local: 'A', dias: 4, focos: [], incomodos: [], agenda: { dias: [1, 2, 4, 5], hora: '19:00' } };
  const s = (data, treino) => ({ data, treino, status: 'concluida' });
  const antes = [s('2026-12-14', 'S1'), s('2026-12-15', 'I1')];
  // Faltou segunda e terça, treinou quinta e sexta: sábado é folga; domingo dá para repor.
  const sessoes = [...antes, s('2026-12-24', 'S2'), s('2026-12-25', 'I2')];
  assert.equal(situacaoHoje({ perfil, sessoes, emAndamento: null }, '2026-12-26'), 'folga');
  assert.equal(situacaoHoje({ perfil, sessoes, emAndamento: null }, '2026-12-27'), 'treinar');
});
