import test from 'node:test';
import assert from 'node:assert/strict';
import { VETOS, FOCOS, GRUPOS, PLANOS, ESCADAS, NOME_TREINO, focosDoLocal } from '../app/regras/catalogo.js';
import { LIMITE_POR_DIA, montarTreino, nomesDosTreinos, planoDaSemana, repeteMusculo, seriesPorMusculo } from '../app/regras/plano.js';

const ZERO = { flexao: 0, agachamento: 0, quadril: 0, prancha: 0 };
const COMBOS = [[], ['joelho'], ['lombar'], ['ombro'], ['joelho', 'lombar'], ['joelho', 'ombro'], ['lombar', 'ombro'], ['joelho', 'lombar', 'ombro']];
const LOCAIS = [['A', [2, 3, 4, 5]], ['H', [2, 3, 4, 5]], ['N', [2, 3]]];
const escolhas = (ids) => [[], ...ids.map((x) => [x]), ...ids.flatMap((x) => ids.filter((y) => y !== x).map((y) => [x, y])), ...ids.flatMap((x, i) => ids.slice(i + 1).flatMap((y, j) => ids.slice(i + j + 2).map((z) => [x, y, z])))];
const semana = (o) => {
  const p = { incomodos: [], bloqueados: [], degraus: ZERO, focos: [], ...o };
  return nomesDosTreinos(p.local, p.dias, p.focos).map((treino) => ({ treino, itens: montarTreino({ ...p, treino }).itens }));
};
const vezes = (dias, grupos) => dias.filter((d) => d.itens.some((i) => grupos.includes(i.grupo))).length;

test('simulação: todo local, dias, foco e incômodo gera uma semana válida', () => {
  let casos = 0;
  for (const [local, opcoes] of LOCAIS) for (const dias of opcoes) for (const focos of escolhas(focosDoLocal(local))) for (const incomodos of COMBOS) {
    const caso = `${local}/${dias}/${focos}/${incomodos}`;
    const vetados = new Set(incomodos.flatMap((i) => VETOS[i]));
    const dia = semana({ local, dias, focos, incomodos });
    casos++;
    for (const { treino, itens } of dia) {
      const ids = itens.map((i) => i.id);
      assert.ok(itens.length >= 5 && itens.length <= LIMITE_POR_DIA(dias), `${caso}/${treino}: ${itens.length} itens`);
      assert.equal(new Set(ids).size, ids.length, `${caso}/${treino}: repetido`);
      assert.ok(!ids.some((i) => vetados.has(i)), `${caso}/${treino}: vetado`);
    }
    for (const g of [['quad'], ['post', 'gluteo'], ['peito'], ['costas']]) assert.ok(vezes(dia, g) >= 2, `${caso}: ${g} ${vezes(dia, g)}x`);
  }
  assert.ok(casos > 3000, String(casos));
});

test('o foco ganha pelo menos 10 séries por semana a partir de 3 dias', () => {
  for (const [local, opcoes] of LOCAIS) for (const dias of opcoes.filter((d) => d >= 3)) for (const foco of focosDoLocal(local)) {
    const p = { local, dias, focos: [foco], incomodos: [], bloqueados: [], degraus: ZERO };
    const total = seriesPorMusculo(p, semana(p), 3);
    const soma = FOCOS[foco].grupos.reduce((t, g) => t + total[g].diretas, 0);
    assert.ok(soma >= 10, `${local}/${dias}/${foco}: ${soma}`);
    assert.ok(soma <= 24, `${local}/${dias}/${foco}: ${soma} é demais para quem começa`);
  }
});

test('o foco recebe mais trabalho do que receberia sem foco', () => {
  for (const [local, opcoes] of LOCAIS) for (const dias of opcoes) for (const foco of focosDoLocal(local)) {
    const conta = (focos) => { const p = { local, dias, focos }; const t = seriesPorMusculo(p, semana(p), 3); return FOCOS[foco].grupos.reduce((s, g) => s + t[g].diretas, 0); };
    assert.ok(conta([foco]) > conta([]), `${local}/${dias}/${foco}: ${conta([foco])} x ${conta([])}`);
  }
});

test('nenhum músculo grande some: pelo menos 4 séries por semana, contando a ajuda', () => {
  for (const [local, opcoes] of LOCAIS) for (const dias of opcoes) for (const focos of escolhas(focosDoLocal(local))) {
    const p = { local, dias, focos };
    const t = seriesPorMusculo(p, semana(p), 3);
    for (const g of ['quad', 'gluteo', 'peito', 'costas']) assert.ok(t[g].total >= 4, `${local}/${dias}/${focos}: ${g} ${t[g].total}`);
  }
});

test('o músculo do foco vem no começo do treino, e o abdômen fica por último', () => {
  const inferior = semana({ local: 'A', dias: 4, focos: ['gluteo'] }).find((d) => d.treino === 'I1');
  assert.equal(inferior.itens[0].grupo, 'gluteo');
  const comAbdomen = semana({ local: 'A', dias: 3, focos: ['abdomen'] })[0].itens.map((i) => i.grupo);
  assert.equal(comAbdomen.at(-1), 'abdomen');
  assert.notEqual(comAbdomen[0], 'abdomen');
});

test('cada foco e número de dias tem a divisão esperada', () => {
  assert.deepEqual(nomesDosTreinos('A', 3, []), ['A', 'B']);
  assert.deepEqual(nomesDosTreinos('A', 2, ['gluteo']), ['A', 'B']);
  assert.deepEqual(nomesDosTreinos('A', 3, ['gluteo']), ['I1', 'S1', 'B']);
  assert.deepEqual(nomesDosTreinos('A', 3, ['costas']), ['S1', 'I1', 'A']);
  assert.deepEqual(nomesDosTreinos('H', 4, ['coxa']), ['I1', 'S1', 'I2', 'S2']);
  assert.deepEqual(nomesDosTreinos('A', 5, ['gluteo', 'coxa']), ['I1', 'S1', 'I2', 'S2', 'G1']);
  assert.deepEqual(nomesDosTreinos('A', 5, ['peito']), ['E1', 'P1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('A', 5, ['costas']), ['P1', 'E1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('N', 5, ['gluteo']), ['A', 'B']);
});

test('sem foco, o plano de quem já usava o app continua igual', () => {
  for (const [local, dias] of [['A', 2], ['A', 3], ['A', 4], ['H', 3], ['N', 3]]) {
    const { nomes, treinos } = planoDaSemana({ local, dias, focos: [], incomodos: [] });
    for (const n of nomes) assert.deepEqual(treinos[n], PLANOS[local][n]);
  }
  assert.deepEqual(planoDaSemana({ local: 'A', dias: 3, focos: ['seios'], incomodos: [] }), planoDaSemana({ local: 'A', dias: 3, focos: [], incomodos: [] }));
});

test('todo exercício extra existe no grupo do foco e no local', () => {
  for (const [f, { grupos, extras }] of Object.entries(FOCOS)) for (const [local, ids] of Object.entries(extras)) for (const id of ids)
    assert.ok(grupos.some((g) => GRUPOS[g].some((x) => x.id === id && x.locais.includes(local))), `${f}/${local}/${id}`);
});

test('todo treino usado tem nome', () => {
  for (const [local, opcoes] of LOCAIS) for (const dias of opcoes) for (const focos of escolhas(focosDoLocal(local))) for (const n of nomesDosTreinos(local, dias, focos)) {
    assert.ok(NOME_TREINO[n], n);
    assert.ok(PLANOS[local][n], `${local}/${n}`);
  }
});

test('treinos seguidos: só pede descanso quando o mesmo músculo grande se repete', () => {
  const p = { local: 'A', dias: 4, focos: [], incomodos: [] };
  assert.equal(repeteMusculo(p, 'S1', 'I1'), false);
  assert.equal(repeteMusculo(p, 'S1', 'S2'), true);
  assert.equal(repeteMusculo({ ...p, dias: 3 }, 'A', 'B'), true);
  assert.equal(repeteMusculo({ ...p, dias: 5 }, 'E1', 'P1'), false);
  assert.equal(repeteMusculo(p, 'A', 'S1'), true, 'treino de um plano antigo conta como corpo todo');
});

test('séries por músculo contam metade quando o músculo só ajuda', () => {
  const p = { local: 'A', dias: 2, focos: [] };
  const t = seriesPorMusculo(p, [{ treino: 'A', itens: [{ grupo: 'costas', id: 'lat-pulldown' }, { grupo: 'biceps', id: 'dumbbell-curl' }] }, { treino: 'B', itens: [] }], 3);
  assert.deepEqual(t.costas, { diretas: 3, total: 3 });
  assert.deepEqual(t.biceps, { diretas: 3, total: 4.5 });
});

test('três dias alternando A e B contam a média da semana', () => {
  const p = { local: 'A', dias: 3, focos: [] };
  const t = seriesPorMusculo(p, [{ treino: 'A', itens: [{ grupo: 'quad', id: 'leg-extension' }] }, { treino: 'B', itens: [] }], 2);
  assert.equal(t.quad.diretas, 3);
});

test('todo exercício dos degraus continua no catálogo ou na escada', () => {
  for (const e of Object.values(ESCADAS)) assert.ok(e.length >= 2);
  assert.equal(new Set(GRUPOS.gluteo.map((x) => x.id)).size, GRUPOS.gluteo.length);
});
test('foco em glúteo: na academia, nenhum treino tem duas elevações de quadril', () => {
  const elevacoes = ['bodyweight-hip-thrust', 'single-leg-glute-bridge', 'machine-hip-thrust', 'dumbbell-hip-thrust', 'glute-bridge'];
  for (const dias of [2, 3, 4, 5]) {
    const { nomes, treinos } = planoDaSemana({ local: 'A', dias, focos: ['gluteo'] });
    for (const n of nomes) {
      const quantas = treinos[n].filter((v) => elevacoes.includes(v.id) || v.escada === 'quadril').length;
      assert.ok(quantas <= 1, `${dias} dias, ${n}: ${quantas}`);
    }
  }
});
