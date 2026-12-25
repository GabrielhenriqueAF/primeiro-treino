import test from 'node:test';
import assert from 'node:assert/strict';
import { ESCADAS, EXTRAS, FOCOS, GRUPOS, NOME_TREINO, PLANOS, TITULOS, VETOS, focosDoLocal } from '../app/regras/catalogo.js';
import { LIMITE_POR_DIA, ehComposto, letraDoTreino, montarTreino, nomeDoTreino, nomesDosTreinos, planoDaSemana, repeteMusculo, resumoDaDivisao, seriesPorMusculo } from '../app/regras/plano.js';

const ZERO = Object.fromEntries(Object.keys(ESCADAS).map((e) => [e, 0]));
const COMBOS = [[], ['joelho'], ['lombar'], ['ombro'], ['joelho', 'lombar'], ['joelho', 'ombro'], ['lombar', 'ombro'], ['joelho', 'lombar', 'ombro']];
const LOCAIS = [['A', [2, 3, 4, 5]], ['H', [2, 3, 4, 5]], ['B', [2, 3, 4, 5]], ['N', [2, 3, 4]]];
const GRANDES = [['quad'], ['post', 'gluteo'], ['peito'], ['costas']];
const escolhas = (ids) => [[], ...ids.map((x) => [x]), ...ids.flatMap((x) => ids.filter((y) => y !== x).map((y) => [x, y])), ...ids.flatMap((x, i) => ids.slice(i + 1).flatMap((y, j) => ids.slice(i + j + 2).map((z) => [x, y, z])))];
const semana = (o) => {
  const p = { incomodos: [], bloqueados: [], degraus: ZERO, focos: [], ...o };
  return nomesDosTreinos(p.local, p.dias, p.focos).map((treino) => ({ treino, itens: montarTreino({ ...p, treino }).itens }));
};
const vezes = (dias, grupos) => dias.filter((d) => d.itens.some((i) => grupos.includes(i.grupo))).length;
const series = (o) => seriesPorMusculo({ incomodos: [], focos: [], ...o }, semana(o), 3);
/** Todas as semanas possíveis, sem incômodos. */
const TODAS = LOCAIS.flatMap(([local, opcoes]) => opcoes.flatMap((dias) => escolhas(focosDoLocal(local)).map((focos) => ({ local, dias, focos }))));
const caso = ({ local, dias, focos }) => `${local}/${dias} dias/${focos.join('+') || 'tudo'}`;

test('simulação: todo local, dias, foco e incômodo gera uma semana válida', () => {
  let casos = 0;
  for (const p of TODAS) for (const incomodos of COMBOS) {
    const vetados = new Set(incomodos.flatMap((i) => VETOS[i]));
    const dia = semana({ ...p, incomodos });
    casos++;
    for (const { treino, itens } of dia) {
      const ids = itens.map((i) => i.id);
      assert.ok(itens.length >= 5 && itens.length <= LIMITE_POR_DIA(p.dias), `${caso(p)}/${incomodos}/${treino}: ${itens.length} itens`);
      assert.equal(new Set(ids).size, ids.length, `${caso(p)}/${incomodos}/${treino}: repetido`);
      assert.ok(!ids.some((i) => vetados.has(i)), `${caso(p)}/${incomodos}/${treino}: vetado`);
    }
    for (const g of GRANDES) assert.ok(vezes(dia, g) >= 2, `${caso(p)}/${incomodos}: ${g} ${vezes(dia, g)}x`);
  }
  assert.ok(casos > 3000, String(casos));
});

test('cada dia da semana tem o seu treino: 3 dias são A, B e C', () => {
  for (const p of TODAS) {
    const nomes = nomesDosTreinos(p.local, p.dias, p.focos);
    assert.equal(nomes.length, p.dias, caso(p));
    assert.deepEqual(nomes.map((n) => letraDoTreino(p, n)), ['A', 'B', 'C', 'D', 'E'].slice(0, p.dias));
    for (const n of nomes) assert.ok(PLANOS[p.local][n] && TITULOS[n] && NOME_TREINO[n], `${caso(p)}: ${n}`);
  }
});

test('o nome mostra a letra e os músculos, com o destaque escolhido', () => {
  const nome = (dias, focos, n) => nomeDoTreino({ local: 'A', dias, focos }, n);
  assert.equal(nome(3, [], 'T1'), 'Treino A: corpo todo');
  assert.equal(nome(3, ['costas'], 'P3'), 'Treino B: costas e bíceps');
  assert.equal(nome(3, ['costas'], 'L3'), 'Treino C: pernas e costas');
  assert.equal(nome(3, ['braco', 'gluteo'], 'L3'), 'Treino C: pernas e braços');
  assert.equal(nome(3, ['gluteo'], 'I1'), 'Treino A: glúteo e pernas');
  assert.equal(nome(4, ['coxa'], 'I2'), 'Treino C: pernas e glúteo');
  assert.equal(nome(4, [], 'I1'), 'Treino B: pernas e glúteo');
  assert.equal(nome(5, ['gluteo'], 'G1'), 'Treino E: glúteo e coxas');
  assert.equal(nome(3, [], 'S1'), 'Parte de cima 1', 'treino de um plano que mudou no meio não ganha letra errada');
});

test('a divisão aparece com um treino por linha, para a pessoa escolher os dias sabendo o que vem', () => {
  assert.equal(resumoDaDivisao({ local: 'A', dias: 2, focos: ['gluteo'] }), 'Treinos A e B, do corpo todo');
  assert.equal(resumoDaDivisao({ local: 'A', dias: 3, focos: [] }), 'Treinos A, B e C, do corpo todo');
  assert.equal(resumoDaDivisao({ local: 'A', dias: 3, focos: ['gluteo'] }), 'A: glúteo e pernas\nB: parte de cima\nC: corpo todo');
  assert.equal(resumoDaDivisao({ local: 'A', dias: 3, focos: ['peito', 'braco'] }), 'A: peito, ombro e tríceps\nB: costas e bíceps\nC: pernas e peito');
});

test('cada foco e número de dias tem a divisão esperada', () => {
  assert.deepEqual(nomesDosTreinos('A', 2, ['gluteo']), ['A', 'B']);
  assert.deepEqual(nomesDosTreinos('A', 3, []), ['T1', 'T2', 'T3'], 'sem foco: corpo todo, três treinos diferentes');
  assert.deepEqual(nomesDosTreinos('A', 3, ['gluteo']), ['I1', 'S1', 'M'], 'parte de baixo, parte de cima, corpo todo');
  assert.deepEqual(nomesDosTreinos('A', 3, ['costas']), ['E3', 'P3', 'L3'], 'empurrar, puxar, pernas, com um pouco do resto');
  assert.deepEqual(nomesDosTreinos('A', 3, ['abdomen']), ['T1', 'T2', 'T3']);
  assert.deepEqual(nomesDosTreinos('A', 4, []), ['S1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('H', 4, ['coxa']), ['I1', 'S1', 'I2', 'S2']);
  assert.deepEqual(nomesDosTreinos('A', 5, ['gluteo', 'coxa']), ['I1', 'S1', 'I2', 'S2', 'G1']);
  assert.deepEqual(nomesDosTreinos('A', 5, ['peito']), ['S1', 'I1', 'E1', 'P1', 'I2']);
  assert.deepEqual(nomesDosTreinos('N', 3, ['gluteo']), ['T1', 'T2', 'T3']);
  assert.deepEqual(nomesDosTreinos('N', 4, ['gluteo']), ['I1', 'S1', 'I2', 'S2']);
});

test('o foco aparece em pelo menos 2 dias e recebe 10 séries ou mais a partir de 3 dias', () => {
  for (const p of TODAS.filter((x) => x.focos.length)) {
    const dias = semana(p);
    const total = series(p);
    for (const f of p.focos) {
      assert.ok(vezes(dias, FOCOS[f].grupos) >= 2, `${caso(p)}: ${f}`);
      for (const g of FOCOS[f].grupos) {
        // Em 2 dias não cabe tudo: com 3 músculos ou mais em destaque, 6 séries para cada um.
        const musculos = p.focos.flatMap((x) => FOCOS[x].grupos).length;
        const minimo = p.dias === 2 ? (musculos > 2 ? 6 : 7.5) : f === 'abdomen' ? 9 : p.local === 'A' ? 10 : 9;
        assert.ok(total[g].total >= minimo, `${caso(p)}: ${g} ${total[g].total}`);
      }
    }
  }
});

test('o foco nunca recebe menos do que receberia sem foco', () => {
  for (const p of TODAS.filter((x) => x.focos.length)) {
    const [com, sem] = [series(p), series({ ...p, focos: [] })];
    for (const f of p.focos) for (const g of FOCOS[f].grupos) {
      assert.ok(com[g].diretas >= sem[g].diretas + (p.focos.length > 1 ? 0 : 1), `${caso(p)}: ${g} ${com[g].diretas} x ${sem[g].diretas} diretas`);
      assert.ok(com[g].total >= Math.min(sem[g].total, 12), `${caso(p)}: ${g} ${com[g].total} x ${sem[g].total}`);
    }
  }
});

test('no máximo 2 exercícios do mesmo músculo por treino, e 18 séries por semana', () => {
  for (const p of TODAS) {
    for (const { treino, itens } of semana(p)) for (const g of Object.keys(GRUPOS)) {
      const n = itens.filter((i) => i.grupo === g).length;
      assert.ok(n <= 2, `${caso(p)}/${treino}: ${n} de ${g}`);
    }
    for (const [g, s] of Object.entries(series(p))) assert.ok(s.diretas <= 18, `${caso(p)}: ${g} ${s.diretas}`);
  }
});

test('nenhum músculo grande some: pelo menos 4 séries por semana já no começo, com 2 por exercício', () => {
  for (const p of TODAS.filter((x) => x.local !== 'N')) {
    const t = seriesPorMusculo({ ...p, incomodos: [] }, semana(p), 2);
    for (const g of ['quad', 'gluteo', 'peito', 'costas']) assert.ok(t[g].total >= (p.dias === 2 ? 3 : 4), `${caso(p)}: ${g} ${t[g].total}`);
    assert.ok(t.post.total >= 3, `${caso(p)}: post ${t.post.total}`);
  }
});

test('puxar nunca fica para trás de empurrar, a não ser que o peito seja o foco', () => {
  for (const p of TODAS.filter((x) => x.local === 'A' && !x.focos.includes('peito'))) {
    const t = series(p);
    assert.ok(t.costas.diretas >= t.peito.diretas, `${caso(p)}: costas ${t.costas.diretas}, peito ${t.peito.diretas}`);
  }
});

test('ordem: braço só depois dos exercícios grandes da parte de cima, e abdômen por último', () => {
  for (const p of TODAS) for (const incomodos of COMBOS) for (const { treino, itens } of semana({ ...p, incomodos })) {
    const onde = `${caso(p)}/${incomodos}/${treino}: ${itens.map((i) => i.id).join(', ')}`;
    const ultimoGrande = itens.findLastIndex((i) => ['peito', 'costas', 'ombro'].includes(i.grupo) && ehComposto(i.grupo, i.id));
    const primeiroBraco = itens.findIndex((i) => ['triceps', 'biceps'].includes(i.grupo));
    if (primeiroBraco >= 0) assert.ok(primeiroBraco > ultimoGrande, onde);
    const abdomen = itens.findIndex((i) => i.grupo === 'abdomen');
    if (abdomen >= 0) assert.ok(itens.slice(abdomen).every((i) => i.grupo === 'abdomen'), onde);
  }
});

test('o treino abre pela parte do corpo do foco', () => {
  const primeiro = (o, i = 0) => semana(o)[i].itens[0];
  assert.equal(primeiro({ local: 'A', dias: 3, focos: ['gluteo'] }).grupo, 'gluteo');
  assert.equal(primeiro({ local: 'A', dias: 4, focos: ['costas'] }).grupo, 'costas');
  assert.equal(primeiro({ local: 'A', dias: 3, focos: ['peito'] }).grupo, 'peito');
  assert.equal(primeiro({ local: 'A', dias: 4, focos: ['ombro'] }).grupo, 'ombro');
});

test('foco no peito tem supino reto e inclinado; foco nas costas tem puxada e remada em partes parecidas', () => {
  const ids = (o) => semana(o).flatMap((d) => d.itens.map((i) => i.id));
  for (const dias of [3, 4, 5]) {
    assert.ok(ids({ local: 'A', dias, focos: ['peito'] }).some((x) => x.includes('incline')), `${dias} dias`);
    const costas = semana({ local: 'A', dias, focos: ['costas'] }).flatMap((d) => d.itens).filter((i) => i.grupo === 'costas').map((i) => GRUPOS.costas.find((x) => x.id === i.id).foco);
    const n = (tipo) => costas.filter((x) => x === tipo).length;
    assert.ok(n('puxar') >= 2 && n('remar') >= 2, `${dias} dias: ${costas}`);
  }
});

test('foco no ombro soma séries só dele, com elevação lateral em 2 dias (em 1, quando só há 2 treinos)', () => {
  // Remada e supino já contam meia série para o ombro, mas não pegam o lado, que é o que abre a parte de cima.
  for (const p of TODAS.filter((x) => x.focos.includes('ombro'))) {
    // Em 2 dias não cabe reforço completo para vários destaques: o que a pessoa escolheu primeiro ganha a vaga.
    const minimo = p.dias === 2 ? (p.focos[0] === 'ombro' && p.focos.length < 3 ? 9 : 6) : p.focos.length > 2 ? 9 : 12;
    assert.ok(series(p).ombro.total >= 9, `${caso(p)}: ${series(p).ombro.total} no total`);
    assert.ok(series(p).ombro.diretas >= minimo, `${caso(p)}: ${series(p).ombro.diretas}`);
    if (p.focos.length < 3) assert.ok(semana(p).filter((d) => d.itens.some((i) => i.grupo === 'ombro' && GRUPOS.ombro.find((x) => x.id === i.id).foco === 'lateral')).length >= (p.dias === 2 ? 1 : 2), caso(p));
  }
});

test('foco no ombro com incômodo no ombro não vira excesso: a elevação lateral é proibida e nada fica no lugar dela sem parar', () => {
  for (const p of TODAS.filter((x) => x.focos.includes('ombro'))) for (const incomodos of [['ombro'], ['joelho', 'ombro']]) {
    const s = series({ ...p, incomodos }).ombro.diretas;
    assert.ok(s <= 12, `${caso(p)} com ${incomodos.join('+')}: ${s}`);
  }
});

test('na academia, o destaque nas coxas usa aparelhos: nada de agachamento com um pé à frente', () => {
  for (const p of TODAS.filter((x) => x.local === 'A' && x.focos.includes('coxa'))) for (const { treino, itens } of semana(p)) {
    assert.ok(!itens.some((i) => i.id.includes('split-squat')), `${caso(p)}/${treino}`);
    if (itens.some((i) => i.grupo === 'post')) assert.ok(itens.some((i) => i.id.includes('leg-curl') || i.id.includes('romanian')), `${caso(p)}/${treino}`);
  }
});

test('foco no glúteo tem elevação de quadril, agachamento ou leg press e abertura de perna', () => {
  for (const local of ['A', 'H', 'B', 'N']) for (const dias of LOCAIS.find(([l]) => l === local)[1]) {
    const itens = semana({ local, dias, focos: ['gluteo'] }).flatMap((d) => d.itens);
    const tipo = (i) => GRUPOS[i.grupo].find((x) => x.id === i.id)?.foco ?? 'ponte';
    const tem = (g, t) => itens.some((i) => i.grupo === g && tipo(i) === t);
    assert.ok(tem('gluteo', 'ponte') && tem('gluteo', 'lateral') && (tem('quad', 'agachar') || tem('quad', 'passada')), `${local}/${dias}`);
  }
});

test('foco no glúteo: nenhum treino da academia tem duas elevações de quadril', () => {
  const elevacoes = [...ESCADAS.quadril, ...GRUPOS.gluteo.filter((x) => x.foco === 'ponte').map((x) => x.id)];
  for (const dias of [2, 3, 4, 5]) for (const { treino, itens } of semana({ local: 'A', dias, focos: ['gluteo'] }))
    assert.ok(itens.filter((i) => elevacoes.includes(i.id)).length <= 1, `${dias}/${treino}`);
});

test('sem foco, na academia, os treinos A, B e C não repetem exercício', () => {
  const ids = semana({ local: 'A', dias: 3 }).flatMap((d) => d.itens.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
});

test('diminuir os seios usa o mesmo plano de corpo todo', () => {
  for (const dias of [2, 3, 4, 5]) assert.deepEqual(planoDaSemana({ local: 'A', dias, focos: ['seios'] }), planoDaSemana({ local: 'A', dias, focos: [] }));
});

test('todo exercício extra existe no grupo e no local', () => {
  for (const [g, porLocal] of Object.entries(EXTRAS)) for (const [local, ids] of Object.entries(porLocal)) for (const id of ids)
    assert.ok(GRUPOS[g].some((x) => x.id === id && x.locais.includes(local)), `${g}/${local}/${id}`);
});

test('treinos seguidos: só pede descanso quando o mesmo músculo grande se repete', () => {
  const p = { local: 'A', dias: 4, focos: [], incomodos: [] };
  assert.equal(repeteMusculo(p, 'S1', 'I1'), false);
  assert.equal(repeteMusculo(p, 'S1', 'S2'), true);
  assert.equal(repeteMusculo({ ...p, dias: 3 }, 'T1', 'T2'), true);
  assert.equal(repeteMusculo({ ...p, dias: 3, focos: ['costas'] }, 'E3', 'P3'), false);
  assert.equal(repeteMusculo({ ...p, dias: 5 }, 'E1', 'P1'), false);
  assert.equal(repeteMusculo(p, 'A', 'S1'), true, 'treino de um plano antigo conta como corpo todo');
  assert.equal(repeteMusculo(p, { treino: 'A', itens: [{ grupo: 'quad' }] }, 'S1'), false, 'mas, se a sessão diz o que foi feito, vale o que foi feito');
});

test('séries por músculo contam metade quando o músculo só ajuda', () => {
  const p = { local: 'A', dias: 2, focos: [] };
  const t = seriesPorMusculo(p, [{ treino: 'A', itens: [{ grupo: 'costas', id: 'lat-pulldown' }, { grupo: 'biceps', id: 'dumbbell-curl' }] }, { treino: 'B', itens: [] }], 3);
  assert.deepEqual(t.costas, { diretas: 3, total: 3 });
  assert.deepEqual(t.biceps, { diretas: 3, total: 4.5 });
});

test('todo exercício dos degraus continua no catálogo ou na escada', () => {
  for (const e of Object.values(ESCADAS)) assert.ok(e.length >= 2);
  assert.equal(new Set(GRUPOS.gluteo.map((x) => x.id)).size, GRUPOS.gluteo.length);
});
