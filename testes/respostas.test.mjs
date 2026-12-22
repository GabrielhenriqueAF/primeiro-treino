import test from 'node:test';
import assert from 'node:assert/strict';
import { lerIdade, lerAltura, lerPesoDoCorpo, perguntas, fecharPerfil } from '../app/regras/respostas.js';

test('idade aceita só número inteiro possível', () => {
  assert.equal(lerIdade(' 30 '), 30);
  for (const x of ['', '0', '7,5', '121', 'trinta', '-5']) assert.equal(lerIdade(x), null, x);
});
test('altura aceita centímetros ou metros', () => {
  for (const x of ['170', '1,70', '1.70', '1,7', '1,70 m', '170 cm']) assert.equal(lerAltura(x), 170, x);
  for (const x of ['', '17', '300', '3,5', 'alto']) assert.equal(lerAltura(x), null, x);
});
test('peso do corpo aceita vírgula e recusa valores impossíveis', () => {
  assert.equal(lerPesoDoCorpo('72,5'), 72.5);
  for (const x of ['', '10', '500', 'x']) assert.equal(lerPesoDoCorpo(x), null, x);
});
test('perguntas do corpo só aparecem para quem pode ter meta de comida', () => {
  const adulto = { idade: 30, saude: [], liberado: false };
  assert.deepEqual(perguntas(adulto), ['objetivo', 'idade', 'local', 'dias', 'saude', 'incomodos', 'corpo', 'rotina']);
  assert.ok(!perguntas({ ...adulto, idade: 16 }).includes('corpo'));
  assert.ok(!perguntas({ ...adulto, saude: ['gravidez'] }).includes('rotina'));
  assert.ok(!perguntas({ ...adulto, altura: null, pulouCorpo: true }).includes('rotina'));
});
test('fechar o perfil corrige dias de casa e guarda só o que vale', () => {
  const p = fecharPerfil({ objetivo: 'gordura', idade: 30, local: 'H', dias: 4, saude: [], incomodos: ['joelho'], pulouCorpo: true, altura: 170, peso: 70, sexo: 'F' }, '2026-12-22');
  assert.deepEqual(p, { objetivo: 'gordura', idade: 30, local: 'H', dias: 3, saude: [], liberado: false, incomodos: ['joelho'], altura: null, peso: null, sexo: null, rotina: null, criadoEm: '2026-12-22' });
});
test('mudar as respostas de saúde pede a liberação de novo', () => {
  const antes = { objetivo: 'saude', idade: 30, local: 'A', dias: 3, saude: ['diabetes'], liberado: true, incomodos: [], criadoEm: '2026-01-01' };
  assert.equal(fecharPerfil(antes, '2026-12-22', antes).liberado, true);
  assert.equal(fecharPerfil({ ...antes, saude: ['diabetes', 'coracao'] }, '2026-12-22', antes).liberado, false);
  assert.equal(fecharPerfil(antes, '2026-12-22', antes).criadoEm, '2026-01-01');
});
