import test from 'node:test';
import assert from 'node:assert/strict';
import { avaliarSeguranca } from '../app/regras/seguranca.js';
import { calcularMetas } from '../app/regras/nutricao.js';

const p = (o) => ({ objetivo: 'gordura', idade: 30, altura: 165, peso: 70, sexo: 'F', rotina: 'sentado', saude: [], liberado: false, ...o });

test('exemplo do projeto', () => {
  const { ok, kcal, proteina, gordura, carbo } = calcularMetas(p());
  assert.deepEqual({ ok, kcal, proteina, gordura, carbo }, { ok: true, kcal: 1700, proteina: 110, gordura: 55, carbo: 190 });
});
test('nunca abaixo do gasto em repouso nem do piso', () => {
  assert.equal(calcularMetas(p({ idade: 60, altura: 150, peso: 50 })).kcal, 1200);
  assert.equal(calcularMetas(p({ sexo: 'M', idade: 64, altura: 155, peso: 54 })).kcal, 1500);
});
test('o piso nunca passa do que a pessoa gasta', () => {
  // Gasta uns 1175 por dia: o piso de 1200 seria comer a mais.
  assert.equal(calcularMetas(p({ idade: 75, altura: 148, peso: 45 })).kcal, 1150);
  assert.equal(calcularMetas(p({ objetivo: 'saude', idade: 75, altura: 148, peso: 45 })).kcal, 1150);
});
test('o corte para emagrecer não passa de 500 por dia', () => {
  assert.equal(calcularMetas(p({ sexo: 'M', altura: 190, peso: 160, rotina: 'pesado' })).kcal, 4000);
});
test('sexo não informado usa a média das duas contas', () => {
  const [f, m, x] = ['F', 'M', 'X'].map((sexo) => calcularMetas(p({ sexo, objetivo: 'saude' })).kcal);
  assert.ok(Math.abs(x - (f + m) / 2) <= 50);
});
test('ganhar músculo soma 10% só para quem não está acima do peso; saúde não ajusta', () => {
  assert.equal(calcularMetas(p({ objetivo: 'saude' })).kcal, 2000);
  const leve = calcularMetas(p({ objetivo: 'musculo', peso: 60 }));
  assert.deepEqual([leve.kcal, leve.semSobra], [2050, false]);
  const acima = calcularMetas(p({ objetivo: 'musculo' }));
  assert.deepEqual([acima.kcal, acima.semSobra, acima.objetivoUsado], [2000, true, 'musculo']);
});
test('quem não deve cortar calorias por conta própria recebe a meta de manter, com o motivo', () => {
  const motivo = (o) => { const r = calcularMetas(p(o)); return [r.objetivoUsado, r.semCorte]; };
  assert.deepEqual(motivo({}), ['gordura', null]);
  assert.deepEqual(motivo({ peso: 53 }), ['saude', 'pesoBaixo'], 'IMC 19,5');
  assert.deepEqual(motivo({ peso: 56 }), ['gordura', null], 'IMC 20,6');
  assert.deepEqual(motivo({ idade: 60, peso: 59 }), ['saude', 'pesoBaixo'], 'IMC 21,7 aos 60');
  assert.deepEqual(motivo({ idade: 64, peso: 70 }), ['gordura', null]);
  assert.deepEqual(motivo({ idade: 65, peso: 90 }), ['saude', 'idade']);
  assert.deepEqual(motivo({ objetivo: 'musculo', idade: 70 }), ['musculo', null], 'só vale para quem quer emagrecer');
});
test('diminuir os seios não corta calorias de quem está com peso normal e não pediu para emagrecer', () => {
  const usado = (o) => { const r = calcularMetas(p({ focos: ['seios'], objetivoEscolhido: 'saude', ...o })); return [r.objetivoUsado, r.semCorte]; };
  assert.deepEqual(usado({ peso: 62 }), ['saude', 'pesoNormal']);
  assert.deepEqual(usado({ peso: 62, objetivoEscolhido: 'gordura' }), ['gordura', null]);
  assert.deepEqual(usado({ peso: 75 }), ['gordura', null]);
});
test('sem dados, pede os dados', () => {
  for (const c of ['altura', 'peso', 'sexo', 'rotina']) assert.deepEqual(calcularMetas(p({ [c]: null })), { ok: false, motivo: 'faltamDados' });
});
test('casos em que não calculamos meta', () => {
  assert.deepEqual(calcularMetas(p({ idade: 17 })), { ok: false, motivo: 'menor' });
  for (const s of ['gravidez', 'amamentacao', 'diabetes', 'rim', 'transtorno', 'outraDoenca', 'emagrecimento', 'semQuerer']) assert.deepEqual(calcularMetas(p({ saude: [s] })), { ok: false, motivo: s });
  assert.equal(calcularMetas(p({ saude: ['coracao'] })).ok, true);
});
test('idade: menor de 14 não treina, 14 a 17 com aviso', () => {
  assert.equal(avaliarSeguranca(p({ idade: 13 })).montaTreino, false);
  assert.deepEqual([14, 17, 18].map((idade) => avaliarSeguranca(p({ idade })).avisoMenor), [true, true, false]);
  assert.equal(avaliarSeguranca(p({ idade: 14 })).montaTreino, true);
});
test('liberação médica: quais respostas exigem', () => {
  for (const s of ['coracao', 'dorPeito', 'tontura', 'gravidez', 'diabetes', 'cirurgia', 'rim', 'outraDoenca', 'semQuerer', 'supervisao']) {
    assert.equal(avaliarSeguranca(p({ saude: [s] })).precisaLiberacao, true, s);
    assert.equal(avaliarSeguranca(p({ saude: [s], liberado: true })).precisaLiberacao, false, s);
  }
  for (const s of ['amamentacao', 'transtorno', 'emagrecimento']) assert.equal(avaliarSeguranca(p({ saude: [s] })).precisaLiberacao, false, s);
});
test('a partir dos 70 anos, pede avaliação médica antes de começar', () => {
  assert.deepEqual([69, 70].map((idade) => avaliarSeguranca(p({ idade })).precisaLiberacao), [false, true]);
  assert.equal(avaliarSeguranca(p({ idade: 70, liberado: true })).podeTreinar, true);
});
