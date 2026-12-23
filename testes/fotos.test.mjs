import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial, gerarBackup, lerBackup } from '../app/regras/armazenamento.js';
import { FOCOS } from '../app/regras/catalogo.js';
import { OUTRAS_PARTES, PARTES, VISTAS, daParte, fotosDaCopia, idDaFoto, medidas, partesParaComparar, podeTirarFotos, porData, vistasDoFoco } from '../app/regras/fotos.js';
import { perguntas } from '../app/regras/respostas.js';
import { nomeDaFoto, partesNaVista, tempoEntre, textoDasVistas } from '../app/textos.js';

const foto = (parte, data) => ({ id: idDaFoto(parte, data), parte, data });
const JPEG = '/9j/4AAQSkZJRg==';

test('o quiz oferece as fotos logo depois do prazo', () => {
  const lista = perguntas({ idade: 30 });
  assert.equal(lista[lista.indexOf('prazo') + 1], 'fotos');
});
test('antes dos 18 anos o app não pede foto do corpo', () => {
  assert.ok(!perguntas({ idade: 17 }).includes('fotos'));
  assert.deepEqual([podeTirarFotos(17), podeTirarFotos(18), podeTirarFotos(undefined)], [false, true, true]);
});

test('cada destaque diz em que posição a mudança aparece', () => {
  assert.deepEqual(vistasDoFoco(['gluteo']), ['lado', 'tras']);
  assert.deepEqual(vistasDoFoco(['costas']), ['tras']);
  assert.deepEqual(vistasDoFoco(['costas', 'peito']), ['frente', 'lado', 'tras']);
  assert.deepEqual(vistasDoFoco([]), ['frente', 'lado', 'tras']);
  for (const f of [...Object.keys(FOCOS), 'seios']) assert.ok(vistasDoFoco([f]).length, f);
});
test('o texto fala a parte que a pessoa escolheu', () => {
  assert.equal(textoDasVistas(['gluteo']), 'Para acompanhar glúteo, as fotos que mais mostram são de lado e de costas.');
  assert.equal(textoDasVistas(['costas']), 'Para acompanhar costas, a foto que mais mostra é de costas.');
  assert.equal(textoDasVistas(['gluteo', 'coxa']), 'Para acompanhar glúteo e coxas, tire nas três posições.');
  assert.match(textoDasVistas([]), /três posições/);
  assert.match(textoDasVistas(['seios']), /corpo todo/);
});
test('cada posição diz qual das partes escolhidas aparece nela', () => {
  const focos = ['gluteo', 'coxa'];
  assert.deepEqual(['frente', 'lado', 'tras'].map((v) => partesNaVista(v, focos)), ['Coxas', 'Glúteo e coxas', 'Glúteo']);
  assert.deepEqual([partesNaVista('frente', []), partesNaVista('frente', ['seios']), partesNaVista('frente', ['costas']), partesNaVista('braco', ['braco'])], ['', '', '', '']);
});
test('dá para fotografar outras partes, sem repetir a posição de costas', () => {
  assert.ok(OUTRAS_PARTES.includes('braco') && OUTRAS_PARTES.includes('abdomen'));
  assert.ok(!OUTRAS_PARTES.includes('costas'));
  assert.deepEqual(Object.keys(PARTES), [...Object.keys(VISTAS), ...OUTRAS_PARTES]);
  assert.deepEqual([nomeDaFoto('tras'), nomeDaFoto('frente'), nomeDaFoto('braco')], ['Foto de costas', 'Foto de frente', 'Foto: braços']);
});

test('só dá para comparar a mesma parte em dias diferentes', () => {
  const fotos = [foto('lado', '2027-03-17'), foto('frente', '2026-12-23'), foto('lado', '2026-12-23'), foto('braco', '2026-12-23')];
  assert.deepEqual(partesParaComparar(fotos), ['lado']);
  assert.deepEqual(daParte(fotos, 'lado').map((f) => f.data), ['2026-12-23', '2027-03-17'], 'da mais antiga para a mais nova');
  assert.deepEqual(partesParaComparar([]), []);
});
test('a lista de fotos vem por dia, do mais novo para o mais antigo, com frente, lado e costas na ordem', () => {
  const fotos = [foto('tras', '2026-12-23'), foto('frente', '2027-03-17'), foto('frente', '2026-12-23')];
  assert.deepEqual(porData(fotos).map(([d, l]) => [d, l.map((f) => f.parte)]), [['2027-03-17', ['frente']], ['2026-12-23', ['frente', 'tras']]]);
});
test('o tempo entre as fotos aparece em dias e depois em semanas', () => {
  assert.equal(tempoEntre('2026-12-23', '2026-12-24'), '1 dia');
  assert.equal(tempoEntre('2026-12-23', '2027-01-05'), '13 dias');
  assert.equal(tempoEntre('2026-12-23', '2027-03-17'), '12 semanas');
});
test('a foto encolhe sem deformar, e foto pequena não cresce', () => {
  assert.deepEqual(medidas(3000, 4000, 1280), [960, 1280]);
  assert.deepEqual(medidas(4000, 3000, 1280), [1280, 960]);
  assert.deepEqual(medidas(600, 800, 1280), [600, 800]);
  assert.deepEqual(medidas(1, 9000, 1280), [1, 1280]);
});

test('a cópia leva as fotos só quando a pessoa quer', () => {
  assert.equal('fotos' in JSON.parse(gerarBackup(estadoInicial())), false);
  const fotos = [{ parte: 'lado', data: '2026-12-23', jpeg: JPEG }];
  const r = lerBackup(gerarBackup(estadoInicial(), new Date(), fotos));
  assert.equal(r.ok, true);
  assert.deepEqual(r.fotos, fotos);
  assert.deepEqual(lerBackup(gerarBackup(estadoInicial())).fotos, []);
});
test('foto com defeito na cópia é deixada de fora, e o resto entra', () => {
  const boa = { parte: 'frente', data: '2026-12-23', jpeg: JPEG };
  const ruins = [null, 3, { ...boa, parte: 'constructor' }, { ...boa, data: '2026-13-45' }, { ...boa, data: 5 }, { ...boa, jpeg: '<svg onload=x>' }, { ...boa, jpeg: '' }, { ...boa, jpeg: 'iVBORw0KGgo=' }];
  assert.deepEqual(fotosDaCopia([...ruins, { ...boa, extra: 1 }]), [boa]);
  for (const x of [undefined, null, 'oi', {}]) assert.deepEqual(fotosDaCopia(x), []);
});
