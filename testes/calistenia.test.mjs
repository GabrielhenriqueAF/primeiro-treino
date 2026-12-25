import test from 'node:test';
import assert from 'node:assert/strict';
import { FICHAS } from '../app/dados/exercicios.js';
import { ESCADAS, EXTRAS, GRUPOS, PLANOS, VETOS, focosDoLocal } from '../app/regras/catalogo.js';
import { evoluir, prescrever } from '../app/regras/evolucao.js';
import { montarTreino, nomesDosTreinos, planoDaSemana, seriesPorMusculo } from '../app/regras/plano.js';
import { divisoesPara, focoMontadoAMao, maxDias } from '../app/regras/respostas.js';
import { CHAVE, carregar, estadoInicial } from '../app/regras/armazenamento.js';
import * as S from '../app/regras/sessao.js';
import { dicaDoDia, aquecimentoEm, sensacoes } from '../app/textos.js';

const abrir = (estado) => carregar({ getItem: (k) => (k === CHAVE ? JSON.stringify(estado) : null), setItem() {} }).estado;
const ZERO = Object.fromEntries(Object.keys(ESCADAS).map((e) => [e, 0]));
const COMBOS = [[], ['joelho'], ['lombar'], ['ombro'], ['joelho', 'lombar'], ['joelho', 'ombro'], ['lombar', 'ombro'], ['joelho', 'lombar', 'ombro']];
const semana = (o) => {
  const p = { incomodos: [], bloqueados: [], degraus: ZERO, focos: [], ...o };
  return nomesDosTreinos(p.local, p.dias, p.focos).map((treino) => ({ treino, itens: montarTreino({ ...p, treino }).itens }));
};
const perfil = (o) => ({ objetivo: 'saude', idade: 30, local: 'B', dias: 3, focos: [], saude: [], liberado: false, incomodos: [], criadoEm: '2026-12-22', ...o });
const item = (reps, { meta, sensacao = 'medida' }) => ({ previstas: reps.length, meta, sensacao, series: reps.map((r) => ({ reps: r, peso: null })) });

test('degraus novos entram só no fim da escada: quem já treina não muda de exercício sozinho', () => {
  const antes = {
    flexao: ['wall-push-up', 'incline-push-up', 'kneeling-push-up', 'push-up'],
    agachamento: ['sit-to-stand', 'bodyweight-sumo-squat', 'reverse-lunge'],
    quadril: ['bodyweight-hip-thrust', 'single-leg-glute-bridge'],
    prancha: ['kneeling-plank', 'plank'],
  };
  for (const [e, ids] of Object.entries(antes)) {
    assert.deepEqual(ESCADAS[e].slice(0, ids.length), ids, e);
    assert.ok(ESCADAS[e].length > ids.length, `${e} continua curta`);
  }
});

test('a barra tem uma escada para quem ainda não sobe: pendurar, escápulas, descida lenta e só então subir', () => {
  assert.deepEqual(ESCADAS.puxar, ['active-hang', 'scapular-pull-up', 'negative-pull-up', 'chin-up', 'pull-up']);
});

test('dado salvo antes da calistenia ganha a escada da barra, no primeiro degrau', () => {
  const { puxar: _, ...antigos } = estadoInicial().degraus;
  const e = abrir({ ...estadoInicial(), perfil: perfil({ local: 'N' }), degraus: { ...antigos, flexao: 2 } });
  assert.deepEqual([e.degraus.puxar, e.degraus.flexao], [0, 2]);
});

test('casa com barra é um lugar válido no perfil salvo', () => {
  assert.equal(abrir({ ...estadoInicial(), perfil: perfil() }).perfil.local, 'B');
});

test('em casa sem nada dá para treinar até 4 dias, e com barra até 5', () => {
  assert.equal(maxDias({ local: 'N', idade: 30 }), 4);
  assert.equal(maxDias({ local: 'B', idade: 30 }), 5);
  assert.equal(maxDias({ local: 'B', idade: 16 }), 3);
  assert.deepEqual(nomesDosTreinos('N', 4), ['S1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('N', 4, ['gluteo']), ['I1', 'S1', 'I2', 'S2']);
  assert.deepEqual(nomesDosTreinos('B', 5, ['costas']), ['S1', 'I1', 'P1', 'I2', 'S2']);
});

test('com barra, a pessoa puxa em pelo menos 2 dias, e as costas treinam tanto quanto o peito', () => {
  for (const dias of [2, 3, 4, 5]) for (const focos of [[], ...focosDoLocal('B').map((f) => [f])]) {
    const s = semana({ local: 'B', dias, focos });
    const caso = `${dias} dias, ${focos}`;
    assert.ok(s.filter((d) => d.itens.some((i) => i.escada === 'puxar')).length >= 2, caso);
    const t = seriesPorMusculo({ dias }, s, 3);
    assert.ok(t.costas.diretas >= t.peito.diretas, `${caso}: costas ${t.costas.diretas}, peito ${t.peito.diretas}`);
    assert.ok(t.biceps.total >= 3, `${caso}: bíceps ${t.biceps.total}`);
  }
});

test('nenhum plano de casa pede o que a pessoa não disse que tem', () => {
  const PEDE_MAIS = ['bent-knee-inverted-row', 'inverted-row', 'suspension-row'];
  for (const local of ['N', 'B']) {
    const doPlano = Object.values(PLANOS[local]).flat().map((v) => v.id ?? ESCADAS[v.escada][0]);
    const extras = Object.values(EXTRAS).flatMap((x) => x[local] ?? []);
    for (const id of [...doPlano, ...extras]) assert.ok(!PEDE_MAIS.includes(id), `${local}: ${id}`);
  }
  for (const id of PEDE_MAIS) assert.ok(!GRUPOS.costas.find((x) => x.id === id).locais.includes('N'), id);
  for (const { itens } of semana({ local: 'N', dias: 4 })) for (const i of itens) assert.ok(!ESCADAS.puxar.includes(i.id), i.id);
});

test('quem marca incômodo no ombro não se pendura nem faz flexão no chão', () => {
  for (const id of [...ESCADAS.puxar, ...ESCADAS.flexao.slice(1), 'pike-push-up', 'incline-close-grip-push-up', 'kneeling-side-plank']) assert.ok(VETOS.ombro.includes(id), id);
  for (const incomodos of COMBOS.filter((c) => c.includes('ombro'))) for (const dias of [2, 3, 4, 5])
    for (const { treino, itens } of semana({ local: 'B', dias, incomodos })) assert.ok(!itens.some((i) => VETOS.ombro.includes(i.id)), `${dias}/${treino}`);
});

test('joelho e lombar tiram os degraus que forçam essas partes', () => {
  for (const id of ['pistol-squat', 'bulgarian-split-squat', 'lateral-lunge']) assert.ok(VETOS.joelho.includes(id), id);
  for (const id of ['hollow-body-hold', 'reverse-crunch']) assert.ok(VETOS.lombar.includes(id), id);
});

test('exercício muito difícil começa com poucas repetições, em vez das 8 de sempre', () => {
  for (const [id, inicio, teto] of [['negative-pull-up', 3, 6], ['chin-up', 3, 8], ['pull-up', 3, 8], ['pistol-squat', 4, 10], ['archer-push-up', 5, 12], ['pike-push-up', 5, 12], ['active-hang', 10, 30], ['hollow-body-hold', 10, 30]]) {
    assert.equal(prescrever(FICHAS[id], undefined, 2).meta, inicio, id);
    const antes = evoluir(FICHAS[id], { meta: teto - 1, peso: null, seriesExtras: 0, dica: 'manter' }, item([teto - 1, teto - 1], { meta: teto - 1 }), true);
    assert.deepEqual([antes.oferecerDegrau, antes.progresso.meta], [false, teto], id);
    assert.equal(evoluir(FICHAS[id], antes.progresso, item([teto, teto], { meta: teto }), true).oferecerDegrau, true, id);
  }
});

test('sem peso, ficou fácil: a meta sobe mais rápido, para o treino continuar puxado', () => {
  const corpo = FICHAS['wall-push-up'];
  assert.equal(evoluir(corpo, undefined, item([8, 8], { meta: 8 }), true).progresso.meta, 9);
  assert.equal(evoluir(corpo, undefined, item([8, 8], { meta: 8, sensacao: 'facil' }), true).progresso.meta, 11);
  assert.equal(evoluir(FICHAS.plank, undefined, item([20, 20], { meta: 20, sensacao: 'facil' }), true).progresso.meta, 30);
  assert.equal(evoluir(FICHAS['leg-press'], undefined, item([10, 10], { meta: 10, sensacao: 'facil' }), false).progresso.meta, 11, 'com peso não muda');
});

test('fez mais do que a meta em todas as séries: a próxima meta parte daí, e o degrau vem antes', () => {
  const corpo = FICHAS['wall-push-up'];
  assert.equal(evoluir(corpo, undefined, item([12, 13], { meta: 8 }), true).progresso.meta, 12);
  assert.equal(evoluir(corpo, undefined, item([12, 8], { meta: 8 }), true).progresso.meta, 9, 'vale a série mais fraca');
  const r = evoluir(corpo, undefined, item([20, 16], { meta: 8, sensacao: 'facil' }), true);
  assert.deepEqual([r.oferecerDegrau, r.progresso.meta], [true, 15]);
  assert.equal(evoluir(corpo, undefined, item([20, 16], { meta: 8, sensacao: 'dificil' }), true).oferecerDegrau, false);
});

test('quem já faz uma versão mais difícil pode começar por ela', () => {
  const e = { ...estadoInicial(), perfil: perfil() };
  assert.equal(S.escadaNoPlano(e, FICHAS, '2026-12-23', 'push-up'), 'flexao');
  assert.equal(S.escadaNoPlano(e, FICHAS, '2026-12-23', 'chin-up'), 'puxar');
  assert.equal(S.escadaNoPlano(e, FICHAS, '2026-12-23', 'leg-press'), null);
  assert.equal(S.escadaNoPlano({ ...e, perfil: perfil({ local: 'N' }) }, FICHAS, '2026-12-23', 'chin-up'), null, 'sem barra não oferece');
  assert.equal(S.escadaNoPlano({ ...e, perfil: perfil({ incomodos: ['ombro'] }) }, FICHAS, '2026-12-23', 'push-up'), null);
  assert.equal(S.escadaNoPlano({ ...e, bloqueados: ['push-up'] }, FICHAS, '2026-12-23', 'push-up'), null);
});

test('as escadas do plano aparecem na ordem em que são treinadas, com o degrau de agora', () => {
  const e = { ...estadoInicial(), perfil: perfil(), degraus: { ...ZERO, flexao: 2 } };
  const lista = S.escadasDoPlano(e, FICHAS, '2026-12-23');
  assert.deepEqual(lista.map((x) => x.escada).sort(), ['agachamento', 'flexao', 'prancha', 'puxar', 'quadril']);
  assert.deepEqual(lista.find((x) => x.escada === 'flexao'), { escada: 'flexao', atual: 'kneeling-push-up', ids: ESCADAS.flexao });
  const comOmbro = S.escadasDoPlano({ ...e, perfil: perfil({ incomodos: ['ombro'] }) }, FICHAS, '2026-12-23');
  assert.ok(!comOmbro.some((x) => x.escada === 'puxar'));
  assert.deepEqual(comOmbro.find((x) => x.escada === 'flexao').ids, ['wall-push-up']);
});

test('com barra existe a divisão pronta de costas; nos outros lugares ela não aparece', () => {
  const ids = (local) => divisoesPara({ idade: 30, sexo: 'M', saude: [], local }).map((d) => d.id);
  assert.ok(ids('B').includes('barra') && !ids('B').includes('costas'));
  for (const local of ['A', 'H', 'N']) assert.ok(!ids(local).includes('barra'), local);
});

test('o foco escolhido em casa com barra só usa o que existe lá', () => {
  assert.deepEqual(focosDoLocal('B').sort(), ['abdomen', 'costas', 'coxa', 'gluteo']);
  const { treinos } = planoDaSemana({ local: 'B', dias: 3, focos: ['costas'] });
  for (const v of Object.values(treinos).flat()) if (v.id) assert.ok(GRUPOS[v.grupo].find((x) => x.id === v.id).locais.includes('B'), v.id);
});

test('todo exercício do plano de casa sem nada e com barra pode ser feito lá', () => {
  for (const local of ['N', 'B']) for (const itens of Object.values(PLANOS[local])) for (const v of itens)
    if (v.id) assert.ok(GRUPOS[v.grupo].find((x) => x.id === v.id).locais.includes(local), `${local}: ${v.id}`);
});

test('sem peso, a dica do dia pede para chegar perto do limite: carga leve só rende assim', () => {
  const corpo = { tipo: 'corpo' };
  assert.match(dicaDoDia(corpo, { dica: 'manter' }, false), /limite/);
  assert.match(dicaDoDia(corpo, undefined, false), /tudo bem/, 'na primeira vez, sem cobrança');
  assert.doesNotMatch(dicaDoDia({ tipo: 'peso' }, { dica: 'manter' }, false), /limite/);
  assert.doesNotMatch(dicaDoDia(corpo, { dica: 'manter' }, true), /limite/, 'voltando de uma pausa, com calma');
});

test('sem peso, parar faltando 1 ou 2 conta como "na medida", como a dica pede', () => {
  const texto = (tipo, qual) => sensacoes(tipo).find(([id]) => id === qual)[2];
  assert.match(texto('corpo', 'medida'), /mais 1, 2 ou 3/);
  assert.match(texto('peso', 'medida'), /mais 2 ou 3/);
  for (const [, , t] of sensacoes('tempo')) assert.doesNotMatch(t, /fazer/);
  assert.deepEqual(sensacoes('tempo').map(([id]) => id), ['facil', 'medida', 'dificil']);
});

test('o aquecimento em casa não pede esteira', () => {
  assert.match(aquecimentoEm('A'), /Esteira/);
  for (const local of ['H', 'B', 'N']) assert.doesNotMatch(aquecimentoEm(local), /steira|bicicleta/);
});

test('quem perde o destaque ao trocar de lugar volta para as divisões prontas, onde está o aviso', () => {
  const r = (local, focos) => ({ local, sexo: 'X', idade: 30, focos });
  assert.equal(focoMontadoAMao(r('B', ['costas'])), false); // divisão pronta
  assert.equal(focoMontadoAMao(r('N', ['costas'])), false); // costas não existe sem barra
  assert.equal(focoMontadoAMao(r('N', ['gluteo', 'peito'])), false);
  assert.equal(focoMontadoAMao(r('N', ['gluteo', 'abdomen'])), true);
  assert.equal(focoMontadoAMao(r('A', [])), false);
  assert.equal(focoMontadoAMao({ local: 'A', sexo: 'X', idade: 30 }), false);
});

test('incômodo na lombar tira todos os exercícios de subir as pernas', () => {
  for (const id of ['hanging-knee-raise', 'captains-chair-knee-raise', 'lying-leg-raise', 'reverse-crunch', 'hollow-body-hold']) assert.ok(VETOS.lombar.includes(id), id);
});
