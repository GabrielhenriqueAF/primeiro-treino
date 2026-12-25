import test from 'node:test';
import assert from 'node:assert/strict';
import { VETOS, ESCADAS, GRUPOS, PLANOS, cuidados } from '../app/regras/catalogo.js';
import { nomesDosTreinos, montarTreino, substituto, alternativas, proximoTreino } from '../app/regras/plano.js';

const ZERO = Object.fromEntries(Object.keys(ESCADAS).map((e) => [e, 0]));
const COMBOS = [[], ['joelho'], ['lombar'], ['ombro'], ['joelho', 'lombar'], ['joelho', 'ombro'], ['lombar', 'ombro'], ['joelho', 'lombar', 'ombro']];
const montar = (o) => montarTreino({ local: 'A', dias: 2, treino: 'A', incomodos: [], bloqueados: [], degraus: ZERO, ...o });
const ids = (r) => r.itens.map((i) => i.id);

test('simulação: todo local, dias e combinação de incômodo gera treino válido', () => {
  for (const [local, diasPossiveis] of [['A', [2, 3, 4, 5]], ['H', [2, 3, 4, 5]], ['B', [2, 3, 4, 5]], ['N', [2, 3, 4]]])
    for (const dias of diasPossiveis)
      for (const incomodos of COMBOS)
        for (const nivel of [0, 1, 2, 3, 4, 5]) {
          const caso = `${local}/${dias}/${incomodos}/${nivel}`;
          const vetados = new Set(incomodos.flatMap((i) => VETOS[i]));
          const degraus = Object.fromEntries(Object.entries(ESCADAS).map(([k, v]) => [k, Math.min(nivel, v.length - 1)]));
          const conta = {};
          for (const treino of nomesDosTreinos(local, dias)) {
            const r = montar({ local, dias, treino, incomodos, degraus });
            assert.ok(r.itens.length >= 5, `${caso}/${treino}: ${r.itens.length} itens`);
            assert.equal(new Set(ids(r)).size, r.itens.length, `${caso}/${treino}: repetido`);
            assert.ok(ids(r).every((i) => !vetados.has(i)), `${caso}/${treino}: vetado`);
            // Glúteo e parte de trás da coxa trabalham juntos na maioria dos exercícios.
            for (const g of new Set(r.itens.map((i) => (i.grupo === 'gluteo' ? 'post' : i.grupo)))) conta[g] = (conta[g] ?? 0) + 1;
          }
          for (const g of ['quad', 'post', 'peito', 'costas']) assert.ok(conta[g] >= 2, `${caso}: ${g} ${conta[g]}x`);
        }
});
test('joelho na academia B troca o agachamento com halter pelo leg press, com cuidado', () => {
  const r = montar({ dias: 2, treino: 'B', incomodos: ['joelho'] });
  assert.equal(r.itens[0].id, 'leg-press');
  assert.deepEqual(r.trocas[0], { de: 'dumbbell-goblet-squat', para: 'leg-press' });
  assert.match(cuidados(['joelho'], 'leg-press')[0], /metade/);
  assert.deepEqual(cuidados([], 'leg-press'), []);
});
test('substituto prefere o mesmo tipo de movimento', () => {
  const c = { local: 'A', incomodos: [], bloqueados: ['lat-pulldown'] };
  assert.equal(substituto(c, 'costas', [], 'lat-pulldown'), 'neutral-grip-lat-pulldown');
  assert.equal(substituto({ ...c, bloqueados: [] }, 'costas', [], 'cable-seated-row'), 'machine-seated-row');
});
test('alternativas separa os mais parecidos e nunca mostra o que está vetado, bloqueado ou no treino', () => {
  const c = { local: 'A', incomodos: ['lombar'], bloqueados: ['cable-seated-row'] };
  const r = alternativas(c, 'costas', ['machine-seated-row', 'lat-pulldown'], 'machine-seated-row');
  assert.ok(r.parecidos.includes('machine-t-bar-row') && r.outros.includes('neutral-grip-lat-pulldown'));
  const todos = [...r.parecidos, ...r.outros];
  for (const fora of ['machine-seated-row', 'lat-pulldown', 'cable-seated-row', 'back-extension', 'dumbbell-bent-over-row']) assert.ok(!todos.includes(fora), fora);
});
test('na academia, todo exercício do plano tem pelo menos 3 opções de troca (parte de dentro da coxa, 2)', () => {
  for (const itens of Object.values(PLANOS.A)) for (const i of itens) {
    const id = i.id ?? ESCADAS[i.escada][0];
    const r = alternativas({ local: 'A', incomodos: [], bloqueados: [] }, i.grupo, [id], id);
    assert.ok(r.parecidos.length + r.outros.length >= (i.grupo === 'adutor' ? 2 : 3), `${id}: ${r.parecidos.length + r.outros.length}`);
  }
});
test('aparelho preferido entra no lugar do original em todos os treinos', () => {
  const preferidos = { 'leg-press': 'hack-squat', prancha: 'machine-crunch' };
  assert.ok(ids(montar({ preferidos })).includes('hack-squat'));
  const r = montar({ dias: 4, treino: 'I1', preferidos });
  assert.ok(ids(r).includes('hack-squat') && !ids(r).includes('leg-press') && !ids(r).includes('kneeling-plank'));
  assert.equal(r.itens.find((i) => i.id === 'machine-crunch').escada, undefined);
  assert.equal(r.itens.find((i) => i.id === 'hack-squat').vaga, 'leg-press');
});
test('preferido vetado, bloqueado ou de outro local é ignorado', () => {
  assert.ok(!ids(montar({ preferidos: { 'leg-press': 'hack-squat' }, incomodos: ['joelho'] })).includes('hack-squat'));
  assert.ok(!ids(montar({ preferidos: { 'leg-press': 'hack-squat' }, bloqueados: ['hack-squat'] })).includes('hack-squat'));
  assert.ok(!ids(montar({ local: 'N', preferidos: { agachamento: 'hack-squat' } })).includes('hack-squat'));
});
test('simulação: qualquer troca fixa mantém o treino completo e sem repetição', () => {
  for (const [local, dias] of [['A', 3], ['A', 4], ['H', 3], ['B', 3], ['B', 4], ['N', 3], ['N', 4]]) for (const incomodos of COMBOS)
    for (const treino of nomesDosTreinos(local, dias)) for (const v of montar({ local, dias, treino, incomodos }).itens) {
      const { parecidos, outros } = alternativas({ local, incomodos, bloqueados: [] }, v.grupo, [v.id], v.id);
      for (const para of [...parecidos, ...outros]) for (const t2 of nomesDosTreinos(local, dias)) {
        const antes = montar({ local, dias, treino: t2, incomodos });
        const r = montar({ local, dias, treino: t2, incomodos, preferidos: { [v.vaga]: para } });
        // Escolher o único que servia a outro músculo pode tirar 1 exercício, nunca mais que isso.
        assert.ok(r.itens.length >= Math.max(5, antes.itens.length - 1), `${local}/${t2}/${incomodos}: ${v.vaga} -> ${para}`);
        assert.equal(new Set(ids(r)).size, r.itens.length, `${v.vaga} -> ${para} repetiu`);
        assert.ok(!ids(r).some((i) => incomodos.some((x) => VETOS[x].includes(i))));
      }
    }
});
test('ombro segura a flexão na parede mesmo com a escada no topo', () => {
  const r = montar({ local: 'N', incomodos: ['ombro'], degraus: { ...ZERO, flexao: 3 } });
  assert.ok(ids(r).includes('wall-push-up'));
});
test('exercício bloqueado por dor não volta em nenhum treino', () => {
  for (const treino of ['A', 'B']) for (const local of ['A', 'H', 'B', 'N'])
    assert.ok(!ids(montar({ local, treino, bloqueados: ['wall-push-up', 'leg-press', 'dead-bug'] })).some((i) => ['wall-push-up', 'leg-press', 'dead-bug'].includes(i)));
});
test('substituto devolve null quando nada do grupo serve', () => {
  assert.equal(substituto({ local: 'N', incomodos: [], bloqueados: ['wall-push-up'] }, 'peito', []), null);
});
test('próximo treino alterna só por sessão concluída', () => {
  const p = { local: 'A', dias: 3 };
  const s = (treino, status) => ({ treino, status });
  assert.equal(proximoTreino(p, []), 'T1');
  assert.equal(proximoTreino(p, [s('T1', 'concluida')]), 'T2');
  assert.equal(proximoTreino(p, [s('T1', 'concluida'), s('T2', 'parcial')]), 'T2');
  assert.equal(proximoTreino(p, [s('T1', 'concluida'), s('T2', 'concluida')]), 'T3');
  assert.equal(proximoTreino(p, [s('T1', 'concluida'), s('T2', 'concluida'), s('T3', 'concluida')]), 'T1');
  assert.equal(proximoTreino(p, [s('A', 'concluida')]), 'T1', 'quem vem do plano antigo recomeça pelo primeiro');
  assert.equal(proximoTreino({ local: 'A', dias: 4 }, [s('B', 'concluida')]), 'S1');
});
test('quatro dias divide em superior e inferior, também em casa sem nada', () => {
  assert.deepEqual(nomesDosTreinos('A', 4), ['S1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('H', 4), ['S1', 'I1', 'S2', 'I2']);
  assert.deepEqual(nomesDosTreinos('N', 4), ['S1', 'I1', 'S2', 'I2']);
});
test('todo exercício dos planos pertence ao grupo informado', () => {
  for (const treinos of Object.values(PLANOS)) for (const itens of Object.values(treinos)) for (const i of itens)
    if (i.id) assert.ok(GRUPOS[i.grupo].some((x) => x.id === i.id), `${i.id} fora de ${i.grupo}`);
});
test('troca feita para a academia não atrapalha o plano de casa', () => {
  const preferidos = { 'dumbbell-goblet-squat': 'hack-squat', 'dumbbell-curl': 'machine-preacher-curl', prancha: 'machine-crunch', 'dead-bug': 'cable-pallof-press' };
  const degraus = { ...ZERO, prancha: 1 };
  for (const local of ['H', 'B', 'N']) for (const treino of ['A', 'B'])
    assert.deepEqual(montar({ local, treino, degraus, preferidos }).itens, montar({ local, treino, degraus }).itens);
});
test('lombar: nada de barra apoiada nas costas', () => {
  for (const id of ['smith-machine-squat', 'smith-machine-standing-calf-raise']) assert.ok(VETOS.lombar.includes(id), id);
});
