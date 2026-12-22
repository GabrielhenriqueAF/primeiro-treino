import test from 'node:test';
import assert from 'node:assert/strict';
import { hojeLocal, somarDias, diasEntre, segundaDaSemana } from '../app/regras/datas.js';

test('hojeLocal usa o dia do celular mesmo tarde da noite', () => {
  assert.equal(hojeLocal(new Date(2026, 11, 22, 23, 30)), '2026-12-22');
  assert.equal(hojeLocal(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
});
test('somarDias atravessa o ano e volta', () => {
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(somarDias('2027-01-01', -1), '2026-12-31');
});
test('diasEntre conta dias inteiros', () => {
  assert.equal(diasEntre('2026-12-22', '2027-01-05'), 14);
  assert.equal(diasEntre('2026-12-22', '2026-12-22'), 0);
});
test('segundaDaSemana trata domingo como fim da semana', () => {
  assert.equal(segundaDaSemana('2026-12-27'), '2026-12-21');
  assert.equal(segundaDaSemana('2026-12-21'), '2026-12-21');
});
