import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial } from '../app/regras/armazenamento.js';
import { GRUPOS, ESCADAS } from '../app/regras/catalogo.js';
import * as S from '../app/regras/sessao.js';

const TEMPO = new Set(ESCADAS.prancha);
const fichas = Object.fromEntries([...Object.values(GRUPOS).flat().map((x) => x.id), ...Object.values(ESCADAS).flat()]
  .map((id) => [id, { tipo: TEMPO.has(id) ? 'tempo' : 'corpo' }]));
const perfil = { objetivo: 'saude', idade: 30, local: 'N', dias: 3, saude: [], liberado: false, incomodos: [], criadoEm: '2026-12-22' };
const novo = (o) => ({ ...estadoInicial(), perfil, ...o });
const T0 = new Date(2026, 11, 22, 19, 0);
const mais = (seg, t = T0) => new Date(t.getTime() + seg * 1000);
const fazer = (e, n, t0 = T0) => {
  let s = e, seg = 0;
  for (let i = 0; i < n; i++) {
    s = S.registrarSerie(s, { reps: 8, peso: null }, mais((seg += 60), t0));
    const it = s.emAndamento.itens[s.emAndamento.passo];
    if (it.series.length >= it.previstas) s = S.avaliar(s, 'medida', fichas).estado;
  }
  return s;
};
const total = (e) => e.emAndamento.itens.reduce((a, i) => a + i.previstas, 0);

test('iniciar marca presença, monta o treino e não recria um treino aberto', () => {
  const e = S.iniciarSessao(novo(), fichas, T0);
  assert.deepEqual(e.checkins, ['2026-12-22']);
  assert.equal(e.emAndamento.treino, 'T1');
  assert.equal(e.emAndamento.passo, -1);
  assert.equal(e.emAndamento.itens.length, 6);
  assert.equal(S.iniciarSessao(e, fichas, mais(60)), e);
});
test('metade das séries conclui; menos é parcial; nenhuma descarta e mantém a presença', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  assert.equal(total(e), 12);
  assert.equal(S.encerrar(fazer(e, 6), mais(2000)).sessoes.at(-1).status, 'concluida');
  assert.equal(S.encerrar(fazer(e, 5), mais(2000)).sessoes.at(-1).status, 'parcial');
  const vazia = S.encerrar(e, mais(2000));
  assert.deepEqual([vazia.sessoes.length, vazia.emAndamento, vazia.checkins.length], [0, null, 1]);
});
test('treino que passa da meia-noite fica no dia em que começou', () => {
  const inicio = new Date(2026, 11, 22, 23, 30);
  const e = S.encerrar(fazer(S.comecarExercicios(S.iniciarSessao(novo(), fichas, inicio)), 12, inicio), new Date(2026, 11, 23, 0, 20));
  assert.equal(e.sessoes[0].data, '2026-12-22');
  assert.deepEqual(e.checkins, ['2026-12-22']);
});
test('toque duplo registra uma série só', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  e = S.registrarSerie(e, { reps: 8, peso: null }, mais(60));
  e = S.registrarSerie(e, { reps: 8, peso: null }, new Date(mais(60).getTime() + 300));
  assert.equal(e.emAndamento.itens[0].series.length, 1);
});
test('não passa do número previsto de séries', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  for (let i = 1; i < 6; i++) e = S.registrarSerie(e, { reps: 8, peso: null }, mais(i * 60));
  assert.equal(e.emAndamento.itens[0].series.length, 2);
});
test('treino parado há mais de 6 horas encerra; antes disso não', () => {
  const e = fazer(S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0)), 6);
  const ultimo = e.emAndamento.ultimoToque;
  assert.equal(S.encerrarSeParada(e, new Date(ultimo + 5.98 * 3600e3)), e);
  const f = S.encerrarSeParada(e, new Date(ultimo + 6.02 * 3600e3));
  assert.equal(f.emAndamento, null);
  assert.equal(f.sessoes[0].fim, ultimo);
});
test('séries por exercício: 2 nas 6 primeiras, 3 depois, 2 após pausa longa', () => {
  const s = (n, data) => Array.from({ length: n }, () => ({ data, status: 'concluida' }));
  assert.equal(S.seriesBase(s(5, '2026-12-20'), '2026-12-22'), 2);
  assert.equal(S.seriesBase(s(6, '2026-12-20'), '2026-12-22'), 3);
  assert.equal(S.seriesBase([...s(5, '2026-12-20'), { data: '2026-12-21', status: 'parcial' }], '2026-12-22'), 2);
  assert.equal(S.seriesBase(s(9, '2026-12-08'), '2026-12-22'), 3);
  assert.equal(S.seriesBase(s(9, '2026-12-07'), '2026-12-22'), 2);
});
test('quem treina mais dias tem duas semanas inteiras de adaptação', () => {
  const s = (n) => Array.from({ length: n }, () => ({ data: '2026-12-21', status: 'concluida', base: 2 }));
  assert.equal(S.seriesBase(s(9), '2026-12-22', 5), 2);
  assert.equal(S.seriesBase(s(10), '2026-12-22', 5), 3);
  assert.equal(S.seriesBase(s(6), '2026-12-22', 2), 3);
});
test('o foco escolhido chega ao plano e ao treino do dia', () => {
  const e = novo({ perfil: { ...perfil, local: 'A', dias: 4, focos: ['gluteo'] } });
  assert.deepEqual(S.planoCompleto(e, fichas, '2026-12-22').map((t) => t.treino), ['I1', 'S1', 'I2', 'S2']);
  assert.equal(S.preverTreino(e, fichas, '2026-12-22').itens[0].grupo, 'gluteo');
  assert.equal(S.segundosDeDescanso('gluteo'), 90);
});
test('refazer as perguntas não mexe no treino aberto', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  const mudado = { ...e, perfil: { ...perfil, local: 'A', incomodos: ['joelho'] } };
  const f = S.encerrar(fazer(mudado, 12), mais(3000));
  assert.deepEqual(f.sessoes[0].itens.map((i) => i.id), e.emAndamento.itens.map((i) => i.id));
});
test('senti dor: bloqueia, sai do treino aberto e não volta no próximo', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  const id = e.emAndamento.itens[0].id;
  e = S.sentiDor(e);
  assert.deepEqual(e.bloqueados, [id]);
  assert.notEqual(e.emAndamento.itens[0].id, id);
  assert.equal(e.emAndamento.passo, 0);
  const prox = S.iniciarSessao({ ...S.encerrar(e, mais(100)) }, fichas, mais(90000));
  assert.ok(!prox.emAndamento.itens.some((i) => i.id === id));
});
test('dor depois de uma série guarda a série feita e segue adiante', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  e = S.sentiDor(S.registrarSerie(e, { reps: 8, peso: null }, mais(60)));
  assert.equal(e.emAndamento.passo, 1);
  assert.deepEqual([e.emAndamento.itens[0].series.length, e.emAndamento.itens[0].previstas], [1, 1]);
});
test('trocar só hoje usa o escolhido e não muda o plano', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  const opcoes = S.opcoesDeTroca(e);
  assert.ok(opcoes.parecidos.includes('bodyweight-sumo-squat'));
  const f = S.trocarExercicio(e, fichas, 'bodyweight-sumo-squat');
  assert.deepEqual([f.emAndamento.itens[0].id, f.emAndamento.itens[0].grupo], ['bodyweight-sumo-squat', 'quad']);
  assert.deepEqual([f.bloqueados, f.preferidos], [[], {}]);
});
test('trocar sempre guarda a preferência, e voltar ao original a apaga', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo({ perfil: { ...perfil, local: 'A' } }), fichas, T0));
  const f = S.trocarExercicio(e, fichas, 'hack-squat', true);
  assert.deepEqual(f.preferidos, { 'leg-press': 'hack-squat' });
  const g = S.trocarExercicio(f, fichas, 'pendulum-squat', true);
  assert.deepEqual(g.preferidos, { 'leg-press': 'pendulum-squat' });
  assert.deepEqual(S.trocarExercicio(g, fichas, 'leg-press', true).preferidos, {});
  assert.deepEqual(S.preferir(g, 'leg-press', null).preferidos, {});
});
test('trocar depois de uma série guarda a feita e continua com as que faltam', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  e = S.trocarExercicio(S.registrarSerie(e, { reps: 8, peso: null }, mais(60)), fichas, 'bodyweight-sumo-squat');
  assert.deepEqual(e.emAndamento.itens.slice(0, 2).map((i) => [i.series.length, i.previstas]), [[1, 1], [0, 1]]);
  assert.equal(e.emAndamento.passo, 1);
});
test('não aceita trocar por um exercício que não está entre as opções', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  assert.equal(S.trocarExercicio(e, fichas, 'hack-squat'), e);
});
test('degrau: oferece, aceita e pode voltar', () => {
  const e0 = novo({ progresso: { 'sit-to-stand': { meta: 15, peso: null, seriesExtras: 0, dica: 'manter' } } });
  let e = S.comecarExercicios(S.iniciarSessao(e0, fichas, T0));
  e = S.registrarSerie(S.registrarSerie(e, { reps: 15, peso: null }, mais(60)), { reps: 15, peso: null }, mais(120));
  const r = S.avaliar(e, 'facil', fichas);
  assert.deepEqual(r.oferecerDegrau, { escada: 'agachamento', para: 'bodyweight-sumo-squat' });
  const sobe = S.mudarDegrau(r.estado, 'agachamento', 1);
  assert.equal(sobe.degraus.agachamento, 1);
  assert.equal(S.mudarDegrau(sobe, 'agachamento', -1).degraus.agachamento, 0);
  assert.equal(S.mudarDegrau(r.estado, 'agachamento', -1).degraus.agachamento, 0);
});
test('degrau vetado por incômodo não é oferecido', () => {
  const e0 = novo({ perfil: { ...perfil, incomodos: ['joelho'] }, progresso: { 'sit-to-stand': { meta: 15, peso: null, seriesExtras: 0, dica: 'manter' } } });
  let e = S.comecarExercicios(S.iniciarSessao(e0, fichas, T0));
  e = S.registrarSerie(S.registrarSerie(e, { reps: 15, peso: null }, mais(60)), { reps: 15, peso: null }, mais(120));
  const r = S.avaliar(e, 'facil', fichas);
  assert.equal(r.oferecerDegrau, null);
  assert.equal(r.estado.progresso['sit-to-stand'].seriesExtras, 1);
});
test('avaliar avança para o próximo exercício e guarda a evolução', () => {
  const e = fazer(S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0)), 2);
  assert.equal(e.emAndamento.passo, 1);
  assert.equal(e.progresso['sit-to-stand'].meta, 9);
});
test('pular tira o exercício só de hoje, sem bloquear', () => {
  const e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  const f = S.pularExercicio(e);
  assert.equal(f.emAndamento.itens.length, 5);
  assert.deepEqual(f.bloqueados, []);
});
test('descanso conta a partir da última série e some no fim', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo(), fichas, T0));
  assert.equal(S.descansoAtual(e.emAndamento, mais(5)), null);
  e = S.registrarSerie(e, { reps: 8, peso: null }, mais(60));
  assert.deepEqual(S.descansoAtual(e.emAndamento, mais(70)), { restam: 80, total: 90, em: mais(60).getTime() });
  assert.equal(S.descansoAtual(e.emAndamento, mais(150)), null);
});
test('descanso maior nos grupos grandes', () => {
  assert.equal(S.segundosDeDescanso('quad'), 90);
  assert.equal(S.segundosDeDescanso('biceps'), 75);
});
test('plano completo mostra todos os treinos, já com as trocas fixas', () => {
  const e = novo({ perfil: { ...perfil, local: 'A' }, preferidos: { 'leg-press': 'hack-squat' } });
  const p = S.planoCompleto(e, fichas, '2026-12-22');
  assert.deepEqual(p.map((x) => x.treino), ['T1', 'T2', 'T3']);
  assert.equal(p[0].itens[0].id, 'hack-squat');
  assert.equal(p[0].itens[0].vaga, 'leg-press');
});
test('exercício de consulta diz em que lugar do plano pode entrar', () => {
  const e = novo({ perfil: { ...perfil, local: 'A' } });
  const lugares = S.vagasQueAceitam(e, fichas, '2026-12-22', 'hack-squat');
  assert.deepEqual(lugares.map((x) => x.vaga), ['leg-press', 'dumbbell-goblet-squat', 'leg-extension']);
  assert.deepEqual(S.vagasQueAceitam(e, fichas, '2026-12-22', 'machine-hip-adduction'), []);
  assert.deepEqual(S.vagasQueAceitam({ ...e, perfil: { ...e.perfil, incomodos: ['joelho'] } }, fichas, '2026-12-22', 'hack-squat'), []);
});

// Revisão final
const aberto = (o) => S.comecarExercicios(S.iniciarSessao(novo(o), fichas, T0));
const AC = { ...perfil, local: 'A' };
const comPeso = Object.fromEntries(Object.keys(fichas).map((id) => [id, { tipo: TEMPO.has(id) ? 'tempo' : 'peso' }]));

test('sem liberação médica, ou antes dos 14 anos, não dá para começar nem continuar', () => {
  for (const mudanca of [{ saude: ['dorPeito'] }, { idade: 12 }]) {
    const p = { ...perfil, ...mudanca };
    assert.equal(S.iniciarSessao(novo({ perfil: p }), fichas, T0).emAndamento, null);
    const e = { ...aberto(), perfil: p };
    assert.equal(S.registrarSerie(e, { reps: 8, peso: null }, mais(60)), e);
  }
  assert.ok(S.iniciarSessao(novo({ perfil: { ...perfil, saude: ['dorPeito'], liberado: true } }), fichas, T0).emAndamento);
});
test('usar sempre outra versão da mesma escada muda o degrau', () => {
  const e = S.trocarExercicio(aberto(), fichas, 'bodyweight-sumo-squat', true);
  assert.deepEqual([e.degraus.agachamento, e.preferidos], [1, {}]);
  const plano = S.planoCompleto(e, fichas, '2026-12-22');
  assert.ok(plano[0].itens.some((i) => i.id === 'bodyweight-sumo-squat'));
  const p = S.preferir(novo({ degraus: { ...estadoInicial().degraus, prancha: 1 } }), 'prancha', 'kneeling-plank');
  assert.equal(p.degraus.prancha, 0);
});
test('trocar e voltar ao original mantém a escada', () => {
  const e = S.trocarExercicio(S.trocarExercicio(aberto(), fichas, 'bodyweight-sumo-squat'), fichas, 'sit-to-stand');
  assert.equal(e.emAndamento.itens[0].escada, 'agachamento');
});
test('dor pode ser marcada no descanso, sobre o exercício que acabou de ser feito', () => {
  const e = fazer(aberto(), 2);
  assert.equal(S.ultimoFeito(e.emAndamento).id, 'sit-to-stand');
  const f = S.sentiDor(e, 'sit-to-stand');
  assert.deepEqual(f.bloqueados, ['sit-to-stand']);
  assert.deepEqual(f.emAndamento, e.emAndamento);
});
test('dor marcada depois da última série segue adiante', () => {
  let e = S.registrarSerie(S.registrarSerie(aberto(), { reps: 8, peso: null }, mais(60)), { reps: 8, peso: null }, mais(120));
  e = S.sentiDor(e);
  assert.deepEqual([e.bloqueados, e.emAndamento.passo, e.emAndamento.itens[0].series.length], [['sit-to-stand'], 1, 2]);
});
test('dor marcada fora do treino tira também do treino pausado', () => {
  const e = aberto();
  const depois = e.emAndamento.itens[2].id;
  const f = S.sentiDor(e, depois);
  assert.ok(!f.emAndamento.itens.some((i) => i.id === depois));
  assert.equal(f.emAndamento.passo, 0);
  assert.deepEqual(S.sentiDor(novo(), 'plank').bloqueados, ['plank']);
});
test('pular exercícios não encolhe o treino: menos da metade do planejado é parcial', () => {
  let e = aberto();
  for (let i = 0; i < 4; i++) e = S.pularExercicio(e);
  e = fazer(e, 4);
  assert.equal(S.encerrar(e, mais(3000)).sessoes[0].status, 'parcial');
});
test('incômodo marcado no meio do treino vale para avisos e trocas', () => {
  const e = { ...aberto({ perfil: { ...perfil, local: 'H' } }) };
  const f = { ...e, perfil: { ...e.perfil, incomodos: ['joelho'] } };
  assert.equal(f.emAndamento.itens[0].id, 'dumbbell-goblet-squat');
  assert.deepEqual(S.incomodosDeAgora(f), ['joelho']);
  const { parecidos, outros } = S.opcoesDeTroca(f);
  assert.ok(![...parecidos, ...outros].includes('bodyweight-sumo-squat'));
});
test('sair sem responder como foi guarda o peso usado', () => {
  let e = S.comecarExercicios(S.iniciarSessao(novo({ perfil: AC }), comPeso, T0));
  e = S.registrarSerie(e, { reps: 10, peso: 30 }, mais(60));
  const f = S.encerrar(e, mais(200));
  assert.equal(f.progresso['leg-press'].peso, 30);
  assert.equal(f.progresso['leg-press'].meta, 10);
  assert.equal(f.progresso['machine-chest-press'], undefined);
});
