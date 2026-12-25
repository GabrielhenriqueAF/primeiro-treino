import assert from 'node:assert/strict';
import test from 'node:test';
import { FICHAS } from '../app/dados/exercicios.js';
import { estadoDeExemplo } from '../app/exemplo.js';
import { estadoInicial, gerarBackup, lerBackup } from '../app/regras/armazenamento.js';
import { escala, feitos, historico, lugares, maisPerto, temEvolucao } from '../app/regras/historico.js';
import * as S from '../app/regras/sessao.js';
import { detalheDoDia, evolucaoCurta, fraseDaEvolucao, valorDaMedida } from '../app/textos.js';

const serie = (reps, peso = null) => ({ reps, peso, em: 0 });
const item = (id, tipo, series, mais) => ({ id, tipo, series, ...mais });
const dia = (data, ...itens) => ({ data, inicio: 0, fim: 1, treino: 'A', status: 'concluida', itens });
const peso = (data, ...pares) => dia(data, item('leg-press', 'peso', pares.map(([p, r]) => serie(r, p))));
const corpo = (data, ...reps) => dia(data, item('push-up', 'corpo', reps.map((r) => serie(r))));
const valores = (h) => h.pontos.map((p) => p.valor);

test('com peso, cada treino vale pelo maior peso e pelas repetições feitas com ele', () => {
  const h = historico([peso('2026-12-01', [20, 12], [25, 8], [25, 10]), peso('2026-12-04', [30, 8])], 'leg-press');
  assert.equal(h.medida, 'peso');
  assert.deepEqual(h.pontos.map((p) => [p.data, p.valor, p.reps]), [['2026-12-01', 25, 10], ['2026-12-04', 30, 8]]);
});

test('sem peso, vale a melhor série; na posição parada, o maior tempo', () => {
  const h = historico([corpo('2026-12-01', 8, 6), corpo('2026-12-03', 9, 10)], 'push-up');
  assert.equal(h.medida, 'reps');
  assert.deepEqual(valores(h), [8, 10]);
  const t = historico([dia('2026-12-01', item('plank', 'tempo', [serie(20), serie(25)]))], 'plank');
  assert.equal(t.medida, 'tempo');
  assert.deepEqual(valores(t), [25]);
});

test('na máquina que ajuda, vale a menor ajuda do dia', () => {
  const h = historico([dia('2026-12-01', item('assisted-pull-up', 'peso', [serie(8, 40), serie(8, 35)], { ajuda: true }))], 'assisted-pull-up');
  assert.equal(h.medida, 'ajuda');
  assert.deepEqual(valores(h), [35]);
});

test('quem quase nunca anota o peso vê as repetições', () => {
  const sessoes = [peso('2026-12-01', [null, 8]), peso('2026-12-03', [20, 9]), peso('2026-12-05', [null, 11])];
  const h = historico(sessoes, 'leg-press');
  assert.equal(h.medida, 'reps');
  assert.equal(h.faltaPeso, true);
  assert.deepEqual(valores(h), [8, 9, 11]);
});

test('um treino sem peso anotado fica fora do gráfico, mas continua na lista', () => {
  const h = historico([peso('2026-12-01', [20, 8]), peso('2026-12-03', [null, 9]), peso('2026-12-05', [25, 8])], 'leg-press');
  assert.deepEqual(valores(h), [20, 25]);
  assert.equal(h.dias.length, 3);
  assert.equal(h.dias[1].valor, null);
  assert.equal(h.faltaPeso, false);
});

test('dois treinos no mesmo dia viram um ponto, e a ordem é a das datas', () => {
  const h = historico([peso('2026-12-05', [30, 8]), peso('2026-12-01', [20, 8]), peso('2026-12-05', [35, 6])], 'leg-press');
  assert.deepEqual(h.pontos.map((p) => [p.data, p.valor]), [['2026-12-01', 20], ['2026-12-05', 35]]);
  assert.equal(h.pontos[1].series, 2);
});

test('exercício pulado, nunca feito ou com número estragado não entra', () => {
  assert.equal(historico([dia('2026-12-01', item('leg-press', 'peso', []))], 'leg-press'), null);
  assert.equal(historico([], 'leg-press'), null);
  assert.equal(historico([peso('2026-12-01', [20, 'x']), peso('2026-12-02', [20, undefined])], 'leg-press'), null);
  assert.deepEqual(valores(historico([peso('2026-12-01', ['20', 8], [15, 8])], 'leg-press')), [15]);
});

test('a lista vem do treino mais recente para o mais antigo, sem repetir', () => {
  const a = item('a', 'corpo', [serie(8)]);
  const b = item('b', 'corpo', [serie(8)]);
  const c = item('c', 'corpo', []);
  assert.deepEqual(feitos([dia('2026-12-01', a, b), dia('2026-12-03', b, c)]), ['b', 'a']);
  assert.equal(temEvolucao([dia('2026-12-01', a), dia('2026-12-03', b)]), false);
  assert.equal(temEvolucao([dia('2026-12-01', a, b), dia('2026-12-03', b)]), true);
});

test('a escala tem números redondos, cobre tudo e não exagera uma subida pequena', () => {
  for (const v of [[20, 35], [40, 85], [8, 12], [2.5, 7.5], [100, 100], [20, 21], [0, 0], [1, 1], [45, 20, 30], [180, 200], [5_000_000, 9_000_000]]) {
    const m = escala(v);
    assert.ok(m[0] >= 0 && m[0] <= Math.min(...v), `${v}: começa em ${m[0]}`);
    assert.ok(m.at(-1) >= Math.max(...v), `${v}: termina em ${m.at(-1)}`);
    assert.ok(m.length >= 2 && m.length <= 5, `${v}: ${m}`);
    assert.ok(m.every(Number.isInteger), `${v}: ${m}`);
  }
  const m = escala([20, 21]);
  assert.ok(1 / (m.at(-1) - m[0]) <= 0.34, 'um quilo a mais não pode ocupar o gráfico inteiro');
});

test('a distância entre os pontos é a dos dias, e o mais pesado fica mais alto', () => {
  const pontos = [{ data: '2026-12-01', valor: 20 }, { data: '2026-12-03', valor: 25 }, { data: '2026-12-11', valor: 30 }];
  assert.deepEqual(lugares(pontos, [20, 25, 30]), [{ x: 0, y: 100 }, { x: 20, y: 50 }, { x: 100, y: 0 }]);
  assert.equal(maisPerto([{ x: 0 }, { x: 20 }, { x: 100 }], 14), 1);
  assert.equal(maisPerto([{ x: 0 }, { x: 20 }, { x: 100 }], -30), 0);
  assert.equal(maisPerto([{ x: 0 }, { x: 20 }, { x: 100 }], 300), 2);
});

const frase = (...sessoes) => fraseDaEvolucao(historico(sessoes, sessoes[0].itens[0].id));

test('a frase conta o que mudou desde o primeiro treino', () => {
  assert.equal(frase(peso('2026-12-01', [20, 8]), peso('2026-12-05', [35, 8])), 'Você começou com 20 kg e já usa 35 kg: 15 kg a mais.');
  assert.equal(frase(peso('2026-12-01', [10.2, 8]), peso('2026-12-05', [12.5, 8])), 'Você começou com 10,2 kg e já usa 12,5 kg: 2,3 kg a mais.');
  assert.equal(frase(corpo('2026-12-01', 8), corpo('2026-12-05', 12)), 'Você começou com 8 repetições e já faz 12: 4 a mais.');
  const prancha = (data, s) => dia(data, item('plank', 'tempo', [serie(s)]));
  assert.equal(frase(prancha('2026-12-01', 20), prancha('2026-12-05', 45)), 'Você começou com 20 segundos e já segura 45: 25 a mais.');
});

test('mesmo peso com mais repetições também é evolução', () => {
  assert.match(frase(peso('2026-12-01', [20, 8]), peso('2026-12-05', [20, 12])), /O peso é o mesmo do começo, mas você passou de 8 para 12 repetições/);
  assert.match(frase(peso('2026-12-01', [20, 12]), peso('2026-12-05', [20, 12])), /avisa quando for hora de aumentar/);
});

test('na máquina que ajuda, menos é melhor, e a frase diz isso', () => {
  const g = (data, p) => dia(data, item('assisted-pull-up', 'peso', [serie(8, p)], { ajuda: true }));
  assert.match(frase(g('2026-12-01', 40), g('2026-12-05', 25)), /^Você começou com 40 kg de ajuda e já usa 25 kg: 15 kg a menos\. .*menos ajuda é mais força/);
  assert.match(frase(g('2026-12-01', 25), g('2026-12-05', 40)), /é normal/);
});

test('quando o número cai, a frase não cobra e lembra o melhor dia', () => {
  const caiu = frase(peso('2026-12-01', [20, 8]), peso('2026-12-05', [15, 8]));
  assert.match(caiu, /é normal/);
  assert.doesNotMatch(caiu, /melhor até aqui/, 'o melhor foi o primeiro, que a frase já conta');
  assert.match(frase(peso('2026-12-01', [20, 8]), peso('2026-12-05', [35, 8]), peso('2026-12-08', [30, 8])), /Seu melhor até aqui: 35 kg, em 05\/12\/2026\.$/);
});

test('com um treino só, a frase avisa que o gráfico vem depois', () => {
  assert.match(frase(peso('2026-12-01', [20, 8])), /primeiro registro.*gráfico/);
});

test('a linha da lista é curta', () => {
  const curta = (...s) => evolucaoCurta(historico(s, s[0].itens[0].id));
  assert.equal(curta(peso('2026-12-01', [20, 8]), peso('2026-12-05', [35, 8])), 'De 20 para 35 kg');
  assert.equal(curta(corpo('2026-12-01', 8), corpo('2026-12-05', 12)), 'De 8 para 12 repetições');
  assert.equal(curta(peso('2026-12-01', [20, 8]), peso('2026-12-05', [20, 12])), '20 kg, de 8 para 12 repetições');
  assert.equal(curta(peso('2026-12-01', [20, 8]), peso('2026-12-05', [20, 8])), '20 kg, como no começo');
  assert.equal(curta(peso('2026-12-01', [20, 8])), '1 treino, com 20 kg');
});

test('cada valor tem a sua unidade, no singular e no plural', () => {
  assert.equal(valorDaMedida(12.5, 'peso'), '12,5 kg');
  assert.equal(valorDaMedida(30, 'ajuda'), '30 kg de ajuda');
  assert.equal(valorDaMedida(1, 'reps'), '1 repetição');
  assert.equal(valorDaMedida(45, 'tempo'), '45 segundos');
  assert.equal(detalheDoDia({ valor: 20, reps: 12, series: 3 }, 'peso'), '12 repetições');
  assert.equal(detalheDoDia({ valor: 12, reps: 12, series: 3 }, 'reps'), 'melhor de 3 séries');
  assert.equal(detalheDoDia({ valor: 12, reps: 12, series: 1 }, 'reps'), '1 série');
  assert.equal(detalheDoDia({ valor: null, reps: 9, series: 2 }, 'peso'), '9 repetições');
});

test('dois treinos feitos pelo app aparecem na evolução, até depois de salvar e trazer a cópia', () => {
  const perfil = { objetivo: 'saude', idade: 30, local: 'A', dias: 2, focos: [], saude: [], versaoSaude: 2, liberado: false, incomodos: [], criadoEm: '2026-12-01' };
  let e = { ...estadoInicial(), perfil };
  const treinar = (dia, kg) => {
    const hora = (s) => new Date(2026, 11, dia, 19, 0, s);
    e = S.comecarExercicios(S.iniciarSessao(e, FICHAS, hora(0)));
    const { id } = e.emAndamento.itens[0];
    e = S.registrarSerie(e, { reps: 10, peso: kg }, hora(30));
    e = S.registrarSerie(e, { reps: 12, peso: kg }, hora(59));
    e = S.encerrar(e, hora(70));
    return id;
  };
  const id = treinar(1, 20);
  e = { ...e, sessoes: e.sessoes.map((s) => ({ ...s, status: 'parcial' })) }; // o mesmo treino volta na próxima vez
  assert.equal(treinar(4, 25), id);
  const copia = lerBackup(gerarBackup(e));
  assert.equal(copia.ok, true);
  for (const { sessoes } of [e, copia.estado]) {
    assert.deepEqual(historico(sessoes, id).pontos.map((p) => [p.data, p.valor, p.reps]), [['2026-12-01', 20, 12], ['2026-12-04', 25, 12]]);
    assert.equal(feitos(sessoes)[0], id);
  }
});

test('o exemplo do ?exemplo tem evolução para mostrar', () => {
  const { sessoes } = estadoDeExemplo('2026-12-25');
  assert.ok(temEvolucao(sessoes));
  assert.ok(historico(sessoes, 'leg-press').pontos.length >= 4);
});
