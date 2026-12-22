import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../app/regras/alimentos.js';
import { ALIMENTOS } from '../app/dados/alimentos.js';
import { estadoInicial } from '../app/regras/armazenamento.js';

const achar = (nome) => ALIMENTOS.find((a) => a.nome === nome);
const nomes = (texto, o) => A.buscar(texto, ALIMENTOS, o).map((a) => a.nome);
const HOJE = '2026-12-22';

test('a tabela está completa: sem nome repetido, sem valor faltando, nenhum impossível', () => {
  assert.ok(ALIMENTOS.length >= 590, String(ALIMENTOS.length));
  assert.equal(new Set(ALIMENTOS.map((a) => a.id)).size, ALIMENTOS.length);
  assert.equal(new Set(ALIMENTOS.map((a) => a.nome)).size, ALIMENTOS.length);
  for (const a of ALIMENTOS) {
    for (const k of ['kcal', 'p', 'c', 'g']) assert.ok(Number.isFinite(a[k]) && a[k] >= 0, `${a.nome}: ${k}`);
    assert.ok(a.p + a.c + a.g <= 101, a.nome);
    for (const m of a.medidas ?? []) assert.ok(m.length === 3 && m[2] > 0 && m[2] <= 500, a.nome);
  }
  assert.ok(ALIMENTOS.filter((a) => a.medidas).length >= 70);
});
test('óleo entra com zero de proteína e carboidrato; itens sem valores ficam de fora', () => {
  assert.deepEqual([achar('Azeite de oliva').p, achar('Azeite de oliva').c], [0, 0]);
  assert.ok(!ALIMENTOS.some((a) => /Sal, grosso|aguardente/i.test(a.nome)));
});
test('busca ignora acento, maiúscula e ordem das palavras, e mostra os comuns primeiro', () => {
  assert.equal(nomes('FEIJAO')[0], 'Feijão carioca cozido');
  assert.equal(nomes('grelhado frango')[0], 'Peito de frango grelhado');
  assert.equal(nomes('arroz')[0], 'Arroz branco cozido');
  assert.ok(nomes('tipo 1').includes('Arroz branco cozido'), 'nome original também acha');
  assert.deepEqual(nomes('xyzxyz'), []);
  assert.deepEqual(nomes('   '), []);
});
test('o que a pessoa mais usa sobe na busca, e os produtos dela aparecem', () => {
  const integral = achar('Arroz integral cozido');
  assert.equal(nomes('arroz', { usados: [integral.id] })[0], 'Arroz integral cozido');
  const produto = A.novoProduto({ nome: 'Whey da Loja', porcao: 30, kcal: 120, p: 24, c: 3, g: 1.5 }, 'x1');
  assert.deepEqual(A.buscar('loja', [...ALIMENTOS, produto]).map((a) => a.nome), ['Whey da Loja']);
  assert.deepEqual([produto.p, produto.kcal, produto.medidas], [80, 400, [['porção', 'porções', 30]]]);
});
test('nutrientes seguem a quantidade', () => {
  assert.deepEqual(A.nutrientes(achar('Peito de frango grelhado'), 150), { kcal: 238.5, p: 48, c: 0, g: 3.75 });
});
test('quantidade em medida caseira vira texto e gramas', () => {
  const m = ['colher de servir', 'colheres de servir', 45];
  assert.equal(A.textoDaMedida(m, 1), '1 colher de servir');
  assert.equal(A.textoDaMedida(m, 2), '2 colheres de servir');
  assert.equal(A.textoDaMedida(m, 0.5), '½ colher de servir');
  assert.equal(A.textoDaMedida(m, 1.5), '1½ colher de servir');
});
test('registrar, corrigir e apagar mexem só no dia certo e não mudam o estado antigo', () => {
  const e0 = estadoInicial();
  const frango = achar('Peito de frango grelhado');
  const e1 = A.registrar(e0, { dia: HOJE, refeicao: 'almoco', alimento: frango, gramas: 100, medida: '1 filé médio', uid: 'a' });
  const e2 = A.registrar(e1, { dia: '2026-12-21', refeicao: 'jantar', alimento: frango, gramas: 50, medida: null, uid: 'b' });
  assert.deepEqual(e0.diario, {});
  assert.deepEqual(e2.diario[HOJE], [{ uid: 'a', alimento: frango.id, nome: frango.nome, refeicao: 'almoco', gramas: 100, medida: '1 filé médio', kcal: 159, p: 32, c: 0, g: 2.5 }]);
  const e3 = A.corrigir(e2, HOJE, 'a', 200);
  assert.deepEqual([e3.diario[HOJE][0].p, e3.diario[HOJE][0].medida, e3.diario['2026-12-21'][0].p], [64, null, 16]);
  assert.equal(A.corrigir(e2, HOJE, 'a', 90, '2 colheres').diario[HOJE][0].medida, '2 colheres');
  assert.deepEqual(A.apagar(e3, HOJE, 'a').diario[HOJE], []);
});
test('mais usados vêm em ordem de frequência', () => {
  const i = (alimento) => ({ alimento });
  assert.deepEqual(A.maisUsados({ a: [i('x'), i('y')], b: [i('y'), i('z')], c: [i('y'), i('x')] }), ['y', 'x', 'z']);
});
test('sugestão de proteína bate com o exemplo do projeto', () => {
  assert.equal(A.sugerirProteina(50), '155 g de peito de frango grelhado ou 8 ovos');
  assert.equal(A.sugerirProteina(12), '2 ovos ou 2 copos de leite');
  assert.equal(A.sugerirProteina(6), '1 ovo ou 1 copo de leite');
  assert.equal(A.sugerirProteina(2), null);
});
test('dados do rótulo são conferidos', () => {
  const bom = { nome: 'Iogurte', porcao: '170', kcal: '110', p: '15', c: '6,5', g: '3' };
  assert.deepEqual(A.lerRotulo(bom), { ok: true, valores: { nome: 'Iogurte', porcao: 170, kcal: 110, p: 15, c: 6.5, g: 3 } });
  assert.deepEqual(Object.keys(A.lerRotulo({ ...bom, nome: ' ', p: 'x' }).erros), ['nome', 'p']);
  assert.ok(A.lerRotulo({ ...bom, porcao: '10' }).erros.p, 'nutriente maior que a porção');
  assert.ok(A.lerRotulo({ ...bom, porcao: '0' }).erros.porcao);
});
test('ao corrigir, a medida caseira volta quando a quantidade bate', () => {
  const arroz = achar('Arroz branco cozido');
  assert.deepEqual(A.comoMedida(arroz, 90), { medida: 0, n: 2 });
  assert.deepEqual(A.comoMedida(arroz, 25), { medida: 1, n: 1 });
  assert.equal(A.comoMedida(arroz, 77), null);
  assert.equal(A.comoMedida(undefined, 77), null);
});
test('falta grande de proteína vira conselho por refeição, não uma pilha de ovos', () => {
  assert.equal(A.dicaDeProteina(130), 'Faltam 130 g de proteína. Divida nas refeições: um filé de frango tem 32 g, e 2 ovos têm 13 g.');
  assert.equal(A.dicaDeProteina(50), 'Faltam 50 g de proteína. É mais ou menos 155 g de peito de frango grelhado ou 8 ovos.');
  assert.equal(A.dicaDeProteina(1), null);
});
test('quantidade tem limite, e o botão de mais para antes dele', () => {
  assert.equal(A.cabeMais(['porção', 'porções', 400], 7), true);
  assert.equal(A.cabeMais(['porção', 'porções', 400], 7.5), false);
});
test('porção quebrada é guardada sem sobras e volta como medida', () => {
  const produto = A.novoProduto({ nome: 'Barra', porcao: 28.35, kcal: 120, p: 5, c: 15, g: 4 }, 'z');
  const e = A.registrar(estadoInicial(), { dia: HOJE, refeicao: 'lanche', alimento: produto, gramas: 1.5 * 28.35, medida: '1½ porção', uid: 'a' });
  assert.equal(e.diario[HOJE][0].gramas, 42.53);
  assert.deepEqual(A.comoMedida(produto, 42.53), { medida: 0, n: 1.5 });
  assert.equal(A.corrigir(e, HOJE, 'a', 3 * 28.35).diario[HOJE][0].gramas, 85.05);
});
test('rótulo aceita valores acima de mil e explica quando é alto demais', () => {
  const r = { nome: 'Balde', porcao: '1200', kcal: '1500', p: '10', c: '10', g: '10' };
  assert.equal(A.lerRotulo(r).ok, true);
  assert.match(A.lerRotulo({ ...r, kcal: '90000' }).erros.kcal, /alto demais/);
  assert.match(A.lerRotulo({ ...r, porcao: '4000' }).erros.porcao, /alto demais/);
});
