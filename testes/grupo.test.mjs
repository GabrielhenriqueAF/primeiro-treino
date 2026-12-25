import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAVE, carregar, estadoInicial } from '../app/regras/armazenamento.js';
import { diasParaEnviar, formatarCodigo, lerCodigo, lerGrupo, lerNome, novoCodigo, podeGrupo, proximoDono, ranking } from '../app/regras/grupo.js';
import { quemFoiHoje, textoDoErro } from '../app/textos.js';

const HOJE = '2026-12-23'; // quarta
const pessoa = (uid, apelido, ...dias) => ({ uid, apelido, desde: '2026-12-01', dias });

test('o código de convite é sorteado e não tem letra que se confunde', () => {
  const codigos = new Set(Array.from({ length: 300 }, () => novoCodigo()));
  assert.equal(codigos.size, 300);
  for (const c of codigos) assert.match(c, /^[a-hjkmnp-z2-9]{10}$/);
});
test('o convite entra colado como link, como código ou digitado de qualquer jeito', () => {
  const c = 'turmadagym';
  assert.equal(formatarCodigo(c), 'turma-dagym');
  for (const t of [c, 'TURMA-DAGYM', ' turma dagym ', `https://x.github.io/primeiro-treino/#grupo/${c}`, `Entra no grupo! https://x.io/#grupo/${c}`, `https://x.io/?a=1#grupo/${c}/`]) assert.equal(lerCodigo(t), c, t);
  for (const t of ['', 'abc', 'turmadagym2', 'turmadagil', 'https://x.io/#hoje', null, undefined]) assert.equal(lerCodigo(t), null, String(t));
});
test('nome e apelido vêm limpos, e vazio não passa', () => {
  assert.equal(lerNome('  Ana   Bia ', 20), 'Ana Bia');
  assert.equal(lerNome('   ', 20), null);
  assert.equal(lerNome('\u200b', 20), null, 'letra invisível não é nome');
  assert.equal(lerNome('x'.repeat(21), 20), null);
});
test('só saem do celular os dias desta semana e deste mês', () => {
  assert.deepEqual(diasParaEnviar(['2026-10-01', '2026-11-30', '2026-12-01', HOJE, '2026-12-24'], HOJE), ['2026-12-01', HOJE]);
  // 2 de janeiro de 2027 é sábado: a semana começou em 28 de dezembro.
  assert.deepEqual(diasParaEnviar(['2026-12-27', '2026-12-28', '2027-01-02'], '2027-01-02'), ['2026-12-28', '2027-01-02']);
});
test('grupo é para maiores de 18 anos', () => assert.deepEqual([podeGrupo(17), podeGrupo(18)], [false, true]));

test('o ranking conta dias, empata quem foi igual e diz quem é você', () => {
  const pessoas = [pessoa('b', 'Bia', '2026-12-21', '2026-12-22'), pessoa('a', 'Ana', '2026-12-21', HOJE, HOJE), pessoa('c', 'Caio', '2026-12-02', '2026-12-03', '2026-12-04'), pessoa('d', 'Duda')];
  const semana = ranking(pessoas, 'semana', HOJE, 'b');
  assert.deepEqual(semana.map((p) => [p.lugar, p.apelido, p.total, p.eu]), [[1, 'Ana', 2, false], [1, 'Bia', 2, true], [3, 'Caio', 0, false], [3, 'Duda', 0, false]]);
  assert.deepEqual(semana[0].marcas, [true, false, true, false, false, false, false]);
  assert.deepEqual(semana.map((p) => p.foiHoje), [true, false, false, false]);
  assert.deepEqual(ranking(pessoas, 'mes', HOJE, 'b').map((p) => [p.lugar, p.apelido, p.total]), [[1, 'Caio', 3], [2, 'Ana', 2], [2, 'Bia', 2], [4, 'Duda', 0]]);
});
test('dia no futuro ou inventado não conta', () => {
  assert.equal(ranking([pessoa('a', 'Ana', '2026-12-24', '2026-12-99', 'oi', HOJE)], 'semana', HOJE, 'a')[0].total, 1);
});
test('o que vem do servidor é conferido antes de aparecer', () => {
  const g = lerGrupo({ nome: 'Turma', dono: 'a', pessoas: { a: { apelido: 'Ana', dias: [HOJE, 7], desde: '2026-12-01' }, b: { apelido: 5 }, c: null } });
  assert.deepEqual(g, { nome: 'Turma', dono: 'a', pessoas: [{ uid: 'a', apelido: 'Ana', dias: [HOJE], desde: '2026-12-01' }] });
  for (const ruim of [null, {}, { nome: 'x' }, { nome: 3, pessoas: {} }]) assert.equal(lerGrupo(ruim), null);
});
test('quando o dono sai, quem está há mais tempo assume', () => {
  const g = { dono: 'a', pessoas: [pessoa('a', 'Ana'), { ...pessoa('b', 'Bia'), desde: '2026-12-10' }, { ...pessoa('c', 'Caio'), desde: '2026-12-05' }] };
  assert.equal(proximoDono(g, 'a'), 'c');
  assert.equal(proximoDono({ dono: 'a', pessoas: [pessoa('a', 'Ana')] }, 'a'), null);
});
test('a frase de quem foi hoje', () => {
  const p = (apelido, foiHoje, eu = false) => ({ apelido, foiHoje, eu });
  assert.equal(quemFoiHoje([p('Ana', true), p('Bia', false)]), 'Hoje: Ana.');
  assert.equal(quemFoiHoje([p('Ana', true), p('Bia', true, true), p('Caio', true)]), 'Hoje: você, Ana e Caio.');
  assert.equal(quemFoiHoje([p('Ana', false)]), 'Ninguém foi hoje ainda.');
});
test('cada problema tem uma frase que diz o que fazer', () => {
  for (const tipo of ['semInternet', 'limite', 'naoExiste', 'cheio', 'fora', 'erro', 'qualquer outra coisa']) assert.match(textoDoErro(tipo), /\.$/, tipo);
  assert.match(textoDoErro('semInternet'), /internet/);
});

const memoria = (estado) => ({ getItem: (k) => (k === CHAVE ? JSON.stringify(estado) : null), setItem() {} });
test('o grupo fica guardado com os treinos, e com defeito some sem levar o resto', () => {
  const grupo = { codigo: 'turmadagym', nome: 'Turma', apelido: 'Ana', conta: { uid: 'u1', renovar: 'r1' } };
  assert.equal(estadoInicial().grupo, null);
  assert.deepEqual(carregar(memoria({ ...estadoInicial(), grupo })).estado.grupo, grupo);
  for (const ruim of [3, {}, { ...grupo, codigo: '../x' }, { ...grupo, conta: null }, { ...grupo, apelido: 9 }]) {
    const { estado } = carregar(memoria({ ...estadoInicial(), checkins: [HOJE], grupo: ruim }));
    assert.deepEqual([estado.grupo, estado.checkins], [null, [HOJE]]);
  }
});
