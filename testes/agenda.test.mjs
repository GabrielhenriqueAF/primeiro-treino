import test from 'node:test';
import assert from 'node:assert/strict';
import { agendaServe, avisosDaAgenda, arquivoIcs, linkGoogle, nomesDosDias, proximosTreinos, sugestaoDeDias, semanaDoPlano } from '../app/regras/agenda.js';
import { proximaData } from '../app/regras/frequencia.js';

const perfil = (o = {}) => ({ local: 'A', dias: 3, focos: [], incomodos: [], agenda: { dias: [1, 3, 5], hora: '19:00' }, ...o });
const feito = (data, treino) => ({ data, treino, status: 'concluida' });

test('sugere dias espalhados pela semana, na quantidade pedida', () => {
  for (const n of [2, 3, 4, 5]) assert.equal(sugestaoDeDias(n).length, n);
  assert.deepEqual(sugestaoDeDias(3), [1, 3, 5]);
  assert.equal(nomesDosDias([1, 3, 5]), 'segunda, quarta e sexta');
  assert.equal(nomesDosDias([6]), 'sábado');
});

test('agenda guardada só vale com dias e hora possíveis', () => {
  assert.ok(agendaServe({ dias: [1, 7], hora: '06:30' }));
  for (const ruim of [null, {}, { dias: [], hora: '19:00' }, { dias: [0], hora: '19:00' }, { dias: [1, 1], hora: '19:00' }, { dias: [1], hora: '25:00' }, { dias: [1], hora: '7h' }]) assert.equal(agendaServe(ruim), false, JSON.stringify(ruim));
});

test('os próximos treinos caem nos dias marcados e seguem a ordem do plano', () => {
  // 2026-12-22 é terça.
  const r = proximosTreinos({ perfil: perfil(), sessoes: [], emAndamento: null }, '2026-12-22', 4);
  assert.deepEqual(r, [{ data: '2026-12-23', treino: 'T1' }, { data: '2026-12-25', treino: 'T2' }, { data: '2026-12-28', treino: 'T3' }, { data: '2026-12-30', treino: 'T1' }]);
});

test('quem treinou hoje vê a partir do próximo dia marcado', () => {
  const e = { perfil: perfil(), sessoes: [feito('2026-12-23', 'T1')], emAndamento: null };
  assert.deepEqual(proximosTreinos(e, '2026-12-23', 2), [{ data: '2026-12-25', treino: 'T2' }, { data: '2026-12-28', treino: 'T3' }]);
  assert.equal(proximosTreinos({ ...e, sessoes: [] }, '2026-12-23', 1)[0].data, '2026-12-23');
});

test('não marca o dia seguinte quando ele repetiria os músculos, igual à tela de hoje', () => {
  const agenda = { dias: [1, 2, 3, 4], hora: '19:00' };
  // 22/12/2026 é terça. Os três treinos usam o corpo todo.
  const e = { perfil: perfil({ agenda }), sessoes: [feito('2026-12-22', 'T1')], emAndamento: null };
  assert.deepEqual(proximosTreinos(e, '2026-12-22', 3).map((x) => x.data), ['2026-12-24', '2026-12-28', '2026-12-30']);
  assert.equal(proximosTreinos(e, '2026-12-23', 1)[0].data, '2026-12-24');
  assert.equal(proximosTreinos(e, '2026-12-22', 1)[0].data, proximaData(e.perfil, '2026-12-22', 'T1'));
});

test('sem agenda não inventa datas', () => {
  assert.deepEqual(proximosTreinos({ perfil: perfil({ agenda: null }), sessoes: [], emAndamento: null }, '2026-12-22', 3), []);
});

test('avisa quando dias seguidos repetem o mesmo músculo, inclusive na virada da semana', () => {
  assert.deepEqual(avisosDaAgenda(perfil({ agenda: { dias: [1, 3, 5], hora: '19:00' } })), []);
  assert.match(avisosDaAgenda(perfil({ agenda: { dias: [1, 2, 5], hora: '19:00' } }))[0], /descansar/);
  assert.match(avisosDaAgenda(perfil({ dias: 2, agenda: { dias: [1, 7], hora: '19:00' } }))[0], /descansar/);
  assert.deepEqual(avisosDaAgenda(perfil({ dias: 4, agenda: { dias: [1, 2, 4, 5], hora: '19:00' } })), [], 'superior e inferior podem ser em dias seguidos');
});

test('o link do Google Agenda repete toda semana nos dias certos', () => {
  const u = new URL(linkGoogle({ dias: [1, 3, 5], hora: '19:00' }, '2026-12-22', 'America/Sao_Paulo'));
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(u.searchParams.get('action'), 'TEMPLATE');
  assert.equal(u.searchParams.get('dates'), '20261223T190000/20261223T200000');
  assert.equal(u.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
  assert.equal(u.searchParams.get('ctz'), 'America/Sao_Paulo');
});

test('o link não leva nada pessoal além de dia e hora', () => {
  const u = decodeURIComponent(linkGoogle({ dias: [2], hora: '07:00' }, '2026-12-22', 'America/Sao_Paulo'));
  assert.doesNotMatch(u, /idade|peso|sa[uú]de|gl[uú]teo/i);
});

test('horário perto da meia-noite termina no dia seguinte', () => {
  const u = new URL(linkGoogle({ dias: [2], hora: '23:30' }, '2026-12-22', 'America/Sao_Paulo'));
  assert.equal(u.searchParams.get('dates'), '20261222T233000/20261223T003000');
});

test('o arquivo de calendário tem repetição, alarme e quebras de linha no padrão', () => {
  const t = arquivoIcs({ dias: [1, 3, 5], hora: '19:00' }, '2026-12-22', { minutosAntes: 30, agora: new Date(Date.UTC(2026, 11, 22, 15, 0, 0)) });
  const linhas = t.split('\r\n');
  assert.equal(linhas[0], 'BEGIN:VCALENDAR');
  assert.equal(linhas.at(-2), 'END:VCALENDAR');
  assert.equal(linhas.at(-1), '');
  for (const l of ['VERSION:2.0', 'DTSTART:20261223T190000', 'DTEND:20261223T200000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR', 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'DTSTAMP:20261222T150000Z']) assert.ok(linhas.includes(l), l);
  assert.ok(linhas.every((l) => new TextEncoder().encode(l).length <= 75));
  assert.ok(!t.replaceAll('\r\n', '').includes('\n'));
});
test('semana do plano: com agenda traz as datas; sem agenda, só a ordem', () => {
  const perfil = { local: 'A', dias: 3, focos: [], incomodos: [], agenda: { dias: [1, 3, 5], hora: '19:00' } };
  const sessoes = [{ data: '2026-12-21', treino: 'T1', status: 'concluida' }];
  assert.deepEqual(semanaDoPlano({ perfil, sessoes }, '2026-12-22'), [{ data: '2026-12-23', treino: 'T2' }, { data: '2026-12-25', treino: 'T3' }, { data: '2026-12-28', treino: 'T1' }]);
  assert.deepEqual(semanaDoPlano({ perfil: { ...perfil, agenda: null }, sessoes }, '2026-12-22'), [{ data: null, treino: 'T2' }, { data: null, treino: 'T3' }, { data: null, treino: 'T1' }]);
});
test('o aviso de dias seguidos diz se é toda semana ou só em algumas', () => {
  const aviso = (o) => avisosDaAgenda(perfil(o))[0];
  assert.match(aviso({ dias: 2, agenda: { dias: [1, 2], hora: '19:00' } }), /toda semana/);
  assert.match(aviso({ dias: 3, agenda: { dias: [1, 2, 5], hora: '19:00' } }), /Segunda e terça.*toda semana/);
  assert.match(aviso({ dias: 3, focos: ['costas'], agenda: { dias: [1, 3, 4], hora: '19:00' } }), /Quarta e quinta.*em algumas semanas/);
});
