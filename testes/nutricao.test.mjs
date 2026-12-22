import test from 'node:test';
import assert from 'node:assert/strict';
import { avaliarSeguranca } from '../app/regras/seguranca.js';
import { calcularMetas } from '../app/regras/nutricao.js';

const p = (o) => ({ objetivo: 'gordura', idade: 30, altura: 165, peso: 70, sexo: 'F', rotina: 'sentado', saude: [], liberado: false, ...o });

test('exemplo do projeto', () => {
  const { ok, kcal, proteina, gordura, carbo } = calcularMetas(p());
  assert.deepEqual({ ok, kcal, proteina, gordura, carbo }, { ok: true, kcal: 1690, proteina: 125, gordura: 55, carbo: 175 });
});
test('nunca abaixo do gasto em repouso nem do piso', () => {
  assert.equal(calcularMetas(p({ idade: 70, altura: 150, peso: 50 })).kcal, 1200);
  assert.equal(calcularMetas(p({ sexo: 'M', idade: 75, altura: 160, peso: 55 })).kcal, 1500);
});
test('sexo não informado usa a média das duas contas', () => {
  const [f, m, x] = ['F', 'M', 'X'].map((sexo) => calcularMetas(p({ sexo, objetivo: 'saude' })).kcal);
  assert.ok(Math.abs(x - (f + m) / 2) <= 10);
});
test('ganhar músculo soma 10% e saúde não ajusta', () => {
  assert.equal(calcularMetas(p({ objetivo: 'saude' })).kcal, 1990);
  assert.equal(calcularMetas(p({ objetivo: 'musculo' })).kcal, 2190);
});
test('abaixo do peso não recebe meta para emagrecer', () => {
  const r = calcularMetas(p({ peso: 48 }));
  assert.equal(r.objetivoUsado, 'saude');
  assert.equal(calcularMetas(p()).objetivoUsado, 'gordura');
});
test('sem dados, pede os dados', () => {
  for (const c of ['altura', 'peso', 'sexo', 'rotina']) assert.deepEqual(calcularMetas(p({ [c]: null })), { ok: false, motivo: 'faltamDados' });
});
test('casos em que não calculamos meta', () => {
  assert.deepEqual(calcularMetas(p({ idade: 17 })), { ok: false, motivo: 'menor' });
  for (const s of ['gravidez', 'amamentacao', 'diabetes', 'rim', 'transtorno']) assert.deepEqual(calcularMetas(p({ saude: [s] })), { ok: false, motivo: s });
  assert.equal(calcularMetas(p({ saude: ['coracao'] })).ok, true);
});
test('idade: menor de 14 não treina, 14 a 17 com aviso', () => {
  assert.equal(avaliarSeguranca(p({ idade: 13 })).montaTreino, false);
  assert.deepEqual([14, 17, 18].map((idade) => avaliarSeguranca(p({ idade })).avisoMenor), [true, true, false]);
  assert.equal(avaliarSeguranca(p({ idade: 14 })).montaTreino, true);
});
test('liberação médica: quais respostas exigem', () => {
  for (const s of ['coracao', 'dorPeito', 'tontura', 'gravidez', 'diabetes', 'cirurgia']) {
    assert.equal(avaliarSeguranca(p({ saude: [s] })).precisaLiberacao, true, s);
    assert.equal(avaliarSeguranca(p({ saude: [s], liberado: true })).precisaLiberacao, false, s);
  }
  for (const s of ['amamentacao', 'rim', 'transtorno']) assert.equal(avaliarSeguranca(p({ saude: [s] })).precisaLiberacao, false, s);
});
