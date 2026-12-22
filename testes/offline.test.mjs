import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { calcularLista, textoDaLista } from '../ferramentas/preparar.mjs';

const lista = calcularLista();
test('lista do que fica guardado sem internet está em dia (se falhar: npm run preparar)', () => {
  assert.equal(readFileSync('lista-offline.js', 'utf8').replaceAll('\r', ''), textoDaLista(lista));
});
test('a lista tem tudo o que o app abre, e só arquivos que existem', () => {
  for (const f of ['index.html', 'estilo.css', 'app/main.js', 'app/dados/alimentos.js', 'manifest.webmanifest', 'midia/parado/leg-press.webp']) assert.ok(lista.casca.includes(f), f);
  for (const f of lista.casca) assert.ok(existsSync(f), f);
  assert.ok(!lista.casca.some((f) => /^midia\/[^/]+\.webp$/.test(f)), 'animações grandes ficam fora da primeira abertura');
});
test('manifesto aponta para ícones que existem', () => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.deepEqual([m.display, m.start_url, m.lang], ['standalone', './', 'pt-BR']);
  assert.ok(m.icons.some((i) => i.sizes === '512x512') && m.icons.some((i) => i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(i.src), i.src);
});
