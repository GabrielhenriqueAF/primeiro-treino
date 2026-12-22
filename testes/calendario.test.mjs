import test from 'node:test';
import assert from 'node:assert/strict';
import { diasDoMes, mudarMes, treinosDoDia, ultimoMes } from '../app/regras/calendario.js';

const perfil = (o = {}) => ({ local: 'A', dias: 3, focos: [], incomodos: [], agenda: { dias: [1, 3, 5], hora: '19:00' }, prazo: null, inicioCiclo: null, ...o });
const estado = (o = {}) => ({ perfil: perfil(), checkins: [], sessoes: [], emAndamento: null, ...o });
const feito = (data, treino, o = {}) => ({ data, treino, status: 'concluida', inicio: 0, fim: 30 * 60_000, itens: [], ...o });
const dia = (r, n) => r.dias[n - 1];

test('o mês começa na segunda e marca o que dá para mudar', () => {
  const r = diasDoMes('2026-12', estado({ checkins: ['2026-12-22'] }), '2026-12-22');
  assert.equal(r.vazios, 1); // 1/12/2026 é terça
  assert.equal(r.dias.length, 31);
  assert.deepEqual(dia(r, 22), { data: '2026-12-22', dia: 22, marcado: true, podeMudar: true, futuro: false, treino: null, fimDoPrazo: false });
  assert.deepEqual([dia(r, 16).podeMudar, dia(r, 15).podeMudar, dia(r, 23).podeMudar, dia(r, 23).futuro], [true, false, false, true]);
  assert.equal(diasDoMes('2028-02', estado(), '2026-12-22').dias.length, 29);
});

test('os dias marcados na agenda mostram o treino que vem, só de hoje em diante', () => {
  const r = diasDoMes('2026-12', estado({ sessoes: [feito('2026-12-21', 'T1')], checkins: ['2026-12-21'] }), '2026-12-22');
  assert.deepEqual([21, 22, 23, 24, 25, 28, 30].map((n) => dia(r, n).treino), [null, null, 'T2', null, 'T3', 'T1', 'T2']);
  assert.equal(dia(r, 18).treino, null, 'dia que passou não vira cobrança');
});

test('a ordem dos treinos continua no mês seguinte', () => {
  const r = diasDoMes('2027-01', estado({ sessoes: [feito('2026-12-21', 'T1')] }), '2026-12-22');
  // 23 B, 25 C, 28 A, 30 B, 1/1 C, 4/1 A
  assert.deepEqual([1, 2, 4].map((n) => dia(r, n).treino), ['T3', null, 'T1']);
});

test('sem dias marcados não há previsão', () => {
  assert.ok(diasDoMes('2026-12', estado({ perfil: perfil({ agenda: null }) }), '2026-12-22').dias.every((d) => d.treino === null));
});

test('o último dia do prazo aparece no calendário', () => {
  const e = estado({ perfil: perfil({ prazo: 8, inicioCiclo: '2026-12-22' }) });
  assert.ok(dia(diasDoMes('2027-02', e, '2026-12-22'), 15).fimDoPrazo); // 8 semanas de 22/12 terminam em 15/2
  assert.equal(diasDoMes('2027-02', e, '2026-12-22').dias.filter((d) => d.fimDoPrazo).length, 1);
});

test('dá para olhar até o fim do prazo, ou três meses à frente', () => {
  assert.equal(ultimoMes(perfil(), '2026-12-22'), '2027-03');
  assert.equal(ultimoMes(perfil({ prazo: 24, inicioCiclo: '2026-12-22' }), '2026-12-22'), '2027-06');
  assert.equal(ultimoMes(perfil({ prazo: 8, inicioCiclo: '2026-01-05' }), '2026-12-22'), '2027-03');
  assert.equal(ultimoMes(perfil({ agenda: null }), '2026-12-22'), '2026-12', 'sem agenda não há o que mostrar à frente');
});

test('o dia guarda o que foi feito, inclusive dois treinos e treino pela metade', () => {
  const serie = (reps, peso) => ({ reps, peso, em: 1 });
  const itens = [{ id: 'leg-press', tipo: 'peso', series: [serie(10, 40), serie(12, 50)] }, { id: 'plank', tipo: 'tempo', series: [serie(30, null)] }, { id: 'push-up', tipo: 'corpo', series: [] }];
  const e = estado({ sessoes: [feito('2026-12-21', 'A', { itens }), feito('2026-12-22', 'B'), feito('2026-12-22', 'A', { status: 'parcial', fim: 0 })] });
  assert.deepEqual(treinosDoDia(e, '2026-12-21'), [{ treino: 'A', completo: true, minutos: 30, feitos: itens.slice(0, 2) }]);
  assert.deepEqual(treinosDoDia(e, '2026-12-22').map((s) => [s.treino, s.completo, s.minutos]), [['B', true, 30], ['A', false, null]]);
  assert.deepEqual(treinosDoDia(e, '2026-12-20'), []);
});

test('mudar de mês atravessa o ano', () => {
  assert.equal(mudarMes('2026-12', 1), '2027-01');
  assert.equal(mudarMes('2026-01', -1), '2025-12');
});
