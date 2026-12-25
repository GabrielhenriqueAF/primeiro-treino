import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { FICHAS } from '../app/dados/exercicios.js';
import { GRUPOS, ESCADAS } from '../app/regras/catalogo.js';

const usados = new Set([...Object.values(GRUPOS).flat().map((x) => x.id), ...Object.values(ESCADAS).flat(), 'walking', 'rowing-machine']);

test('todo exercício usado tem ficha, e não sobra ficha', () => {
  assert.deepEqual(Object.keys(FICHAS).sort(), [...usados].sort());
});
test('toda ficha está completa', () => {
  for (const [id, f] of Object.entries(FICHAS)) {
    for (const c of ['nome', 'achar', 'ajuste', 'sentir']) assert.ok(f[c]?.length > 3, `${id}.${c}`);
    assert.ok(f.passos.length >= 3 && f.erros.length >= 2, id);
    assert.ok(['peso', 'corpo', 'tempo'].includes(f.tipo), id);
  }
});
test('toda ficha tem animação e imagem parada', () => {
  for (const id of Object.keys(FICHAS)) for (const p of ['midia', 'midia/parado']) assert.ok(existsSync(new URL(`../${p}/${id}.webp`, import.meta.url)), `${p}/${id}`);
});
test('nomes não se repetem', () => {
  const nomes = Object.values(FICHAS).map((f) => f.nome);
  assert.equal(new Set(nomes).size, nomes.length);
});
test('os aparelhos que ajudam a subir o corpo estão marcados', () => {
  const comAjuda = Object.keys(FICHAS).filter((id) => FICHAS[id].ajuda).sort();
  assert.deepEqual(comAjuda, Object.keys(FICHAS).filter((id) => id.startsWith('assisted-')).sort());
});
test('exercício de casa que usa apoio diz o que usar em casa', () => {
  const deCasa = new Set(Object.values(GRUPOS).flat().filter((x) => /[HBN]/.test(x.locais)).map((x) => x.id));
  for (const id of deCasa) if (/\bbanco\b/i.test(FICHAS[id].achar)) assert.match(FICHAS[id].achar, /cadeira|sofá|degrau|chão|casa/i, id);
});
test('todo degrau de escada que é feito em casa diz o que usar em casa', () => {
  for (const id of Object.values(ESCADAS).flat()) if (/\bbanco\b/i.test(FICHAS[id].achar)) assert.match(FICHAS[id].achar, /cadeira|sofá|degrau|chão|casa/i, id);
});
test('quem precisa de barra é avisado para conferir se ela aguenta', () => {
  for (const id of ['active-hang', 'negative-pull-up', 'bent-knee-inverted-row', 'suspension-row']) assert.match(`${FICHAS[id].achar} ${FICHAS[id].ajuste}`, /firme|presa|aguent/i, id);
});
