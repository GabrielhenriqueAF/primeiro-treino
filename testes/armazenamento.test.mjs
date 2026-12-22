import test from 'node:test';
import assert from 'node:assert/strict';
import { abrirGuarda, criarCofre, estadoInicial, carregar, salvar, gerarBackup, lerBackup, lembrarCopia, CHAVE, CHAVE_CORROMPIDO } from '../app/regras/armazenamento.js';

const memoria = (ini = {}) => { const m = new Map(Object.entries(ini)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const cheio = { ...estadoInicial(), checkins: ['2026-12-22'], perfil: { objetivo: 'saude', objetivoEscolhido: null, idade: 30, local: 'N', dias: 3, saude: [], incomodos: [], focos: [], agenda: null, prazo: null, inicioCiclo: null, agendaDesde: null, versaoSaude: 2 }, diario: { '2026-12-22': [{ uid: '1', alimento: 't3', refeicao: 'almoco', gramas: 100 }] } };

test('primeira abertura começa vazia e sem problema', () => {
  assert.deepEqual(carregar(memoria()), { estado: estadoInicial(), problema: null });
});
test('salvar e carregar devolvem o mesmo estado', () => {
  const s = memoria();
  assert.equal(salvar(s, cheio), true);
  assert.deepEqual(carregar(s).estado, cheio);
});
test('dado corrompido não é apagado e é guardado à parte', () => {
  const s = memoria({ [CHAVE]: '{quebrado' });
  const r = carregar(s);
  assert.equal(r.problema.tipo, 'corrompido');
  assert.equal(r.problema.bruto, '{quebrado');
  assert.equal(s.m.get(CHAVE), '{quebrado');
  assert.equal(s.m.get(CHAVE_CORROMPIDO), '{quebrado');
});
test('armazenamento cheio ou bloqueado não derruba o app', () => {
  const erro = () => { throw new Error('QuotaExceededError'); };
  assert.equal(salvar({ setItem: erro }, cheio), false);
  assert.equal(carregar({ getItem: erro }).problema.tipo, 'indisponivel');
});
test('campo que falta é completado sem perder o resto', () => {
  const { produtos, ...antigo } = cheio;
  const r = carregar(memoria({ [CHAVE]: JSON.stringify(antigo) }));
  assert.deepEqual(r.estado.produtos, []);
  assert.deepEqual(r.estado.checkins, ['2026-12-22']);
});
test('backup vai e volta idêntico, com resumo', () => {
  const r = lerBackup(gerarBackup(cheio, new Date(2026, 11, 22)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.estado, cheio);
  assert.deepEqual(r.resumo, { treinos: 0, presencas: 1, diasDeComida: 1 });
});
test('backup recusa arquivo de outro app, versão nova e lixo', () => {
  assert.equal(lerBackup('oi').ok, false);
  assert.equal(lerBackup('{"app":"outro","estado":{}}').ok, false);
  assert.equal(lerBackup('null').ok, false);
  assert.equal(lerBackup(JSON.stringify({ app: 'primeiro-treino', estado: { versao: 99 } })).ok, false);
  assert.equal(lerBackup(JSON.stringify({ app: 'primeiro-treino', estado: { versao: 1, checkins: 'x' } })).ok, false);
});
test('lembrete de cópia só para quem já treinou e está há 30 dias sem salvar', () => {
  const e = { ...estadoInicial(), perfil: { criadoEm: '2026-11-01' }, sessoes: [{}] };
  assert.equal(lembrarCopia(e, '2026-11-30'), false);
  assert.equal(lembrarCopia(e, '2026-12-01'), true);
  assert.equal(lembrarCopia({ ...e, ultimoBackup: '2026-11-20' }, '2026-12-01'), false);
  assert.equal(lembrarCopia({ ...e, sessoes: [] }, '2026-12-01'), false);
});

// Revisão final
const inicioSessao = new Date(2026, 11, 22, 19, 0).getTime();
const sessaoAberta = (o) => ({ treino: 'A', base: 2, retorno: false, data: '2026-12-22', local: 'N', incomodos: [], inicio: inicioSessao, ultimoToque: inicioSessao, passo: 0,
  itens: [{ grupo: 'quad', id: 'sit-to-stand', vaga: 'agachamento', previstas: 2, meta: 8, tipo: 'corpo', series: [{ reps: 8, peso: null, em: inicioSessao }], sensacao: null }], ...o });
const abrir = (estado) => carregar(memoria({ [CHAVE]: JSON.stringify(estado) })).estado;

test('navegador que bloqueia o armazenamento não impede o app de abrir', () => {
  const bloqueado = { get localStorage() { throw new Error('SecurityError'); } };
  assert.equal(abrirGuarda(bloqueado), null);
  const cofre = criarCofre(null);
  assert.deepEqual(cofre.abrir(), { estado: estadoInicial(), problema: { tipo: 'indisponivel' } });
  assert.equal(cofre.guardar(cheio), false);
  assert.equal(cofre.novidade(), null);
});
test('duas janelas: a segunda percebe o que a primeira salvou', () => {
  const s = memoria();
  const [a, b] = [criarCofre(s), criarCofre(s)];
  a.abrir(); b.abrir();
  assert.equal(a.guardar(cheio), true);
  assert.equal(a.novidade(), null);
  assert.deepEqual(b.novidade(), cheio);
  assert.equal(b.novidade(), null);
});
test('perfil incompleto volta às perguntas, sem perder o histórico', () => {
  for (const campo of ['incomodos', 'saude', 'local', 'dias', 'idade', 'objetivo']) {
    const { [campo]: _, ...perfil } = cheio.perfil;
    const e = abrir({ ...cheio, perfil });
    assert.deepEqual([e.perfil, e.checkins], [null, cheio.checkins], campo);
  }
});
test('perfil da versão anterior ganha os campos novos sem perder nada', () => {
  const { focos, agenda, prazo, inicioCiclo, agendaDesde, versaoSaude, ...antigo } = cheio.perfil;
  assert.deepEqual(abrir({ ...cheio, perfil: antigo }).perfil, { ...cheio.perfil, versaoSaude: 1 });
});
test('menor de 18 com o plano antigo de 4 dias passa para 3, e escolhe os dias de novo', () => {
  const p = abrir({ ...cheio, perfil: { ...cheio.perfil, idade: 16, local: 'A', dias: 4, agenda: { dias: [1, 2, 4, 5], hora: '19:00' } } }).perfil;
  assert.deepEqual([p.dias, p.agenda], [3, null]);
});
test('foco, agenda e prazo impossíveis viram vazio, e cinco dias é aceito', () => {
  const p = abrir({ ...cheio, perfil: { ...cheio.perfil, local: 'A', dias: 5, focos: ['gluteo', 'asa', 3], agenda: { dias: [9], hora: 'x' }, prazo: 1, inicioCiclo: 'ontem' } }).perfil;
  assert.deepEqual([p.dias, p.focos, p.agenda, p.prazo, p.inicioCiclo], [5, ['gluteo'], null, null, null]);
});
test('treino aberto antes da mudança: exercício de glúteo passa para o grupo novo', () => {
  const itens = [{ ...sessaoAberta().itens[0], grupo: 'post', id: 'bodyweight-hip-thrust' }, { ...sessaoAberta().itens[0], grupo: 'post', id: 'single-leg-glute-bridge' }, { ...sessaoAberta().itens[0], grupo: 'post', id: 'seated-leg-curl' }];
  assert.deepEqual(abrir({ ...cheio, emAndamento: sessaoAberta({ itens }) }).emAndamento.itens.map((i) => i.grupo), ['gluteo', 'gluteo', 'post']);
});
test('registros quebrados são descartados e os bons ficam', () => {
  const boa = { data: '2026-12-20', inicio: 0, fim: 0, treino: 'A', status: 'concluida', itens: [] };
  const e = abrir({ ...cheio, sessoes: [null, boa, { data: 'x' }], checkins: [null, '2026-12-22', 7], produtos: [null, { id: 'p1' }], progresso: { x: null }, diario: { '2026-12-22': null, '2026-12-21': [null] }, degraus: { prancha: 'x' }, emAndamento: {} });
  assert.deepEqual([e.sessoes, e.checkins, e.produtos, e.progresso, e.diario, e.degraus.prancha, e.emAndamento], [[boa], ['2026-12-22'], [], {}, { '2026-12-21': [] }, 0, null]);
});
test('treino aberto com exercício que não existe mais é encerrado, e o que foi feito fica', () => {
  assert.deepEqual(abrir({ ...cheio, emAndamento: sessaoAberta() }).emAndamento, sessaoAberta());
  const itens = [...sessaoAberta().itens, { ...sessaoAberta().itens[0], id: 'aparelho-extinto', series: [] }];
  const e = abrir({ ...cheio, emAndamento: sessaoAberta({ itens }) });
  assert.equal(e.emAndamento, null);
  assert.equal(e.sessoes.length, 1);
});
test('lembrete de cópia não quebra sem a data de criação', () => {
  assert.equal(lembrarCopia({ ...estadoInicial(), perfil: {}, sessoes: [{}] }, '2026-12-22'), true);
});
test('troca antiga que hoje cairia em outro músculo sai da lista', () => {
  const preferidos = { 'seated-leg-curl': 'machine-hip-thrust', quadril: 'lying-leg-curl', 'leg-press': 'hack-squat', flexao: 'machine-chest-press' };
  const { estado } = carregar(memoria({ [CHAVE]: JSON.stringify({ ...cheio, preferidos }) }));
  assert.deepEqual(estado.preferidos, { 'leg-press': 'hack-squat', flexao: 'machine-chest-press' });
});
