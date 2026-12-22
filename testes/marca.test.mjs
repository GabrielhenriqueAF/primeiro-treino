import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { arquivoIcs, linkGoogle } from '../app/regras/agenda.js';
import { CHAVE, estadoInicial, gerarBackup, lerBackup } from '../app/regras/armazenamento.js';

const ler = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const agenda = { dias: [1, 3], hora: '19:00' };

test('o nome é Gymling na aba, na tela inicial, no lembrete e no guia', () => {
  const m = JSON.parse(ler('manifest.webmanifest'));
  assert.deepEqual([m.name, m.short_name], ['Gymling', 'Gymling']);
  const pagina = ler('index.html');
  assert.match(pagina, /<title>Gymling<\/title>/);
  assert.match(pagina, /apple-mobile-web-app-title" content="Gymling"/);
  assert.match(decodeURIComponent(linkGoogle(agenda, '2026-12-22')), /Gymling/);
  assert.match(arquivoIcs(agenda, '2026-12-22'), /PRODID:-\/\/Gymling/);
  assert.match(ler('LEIA-ME.md'), /^# Gymling/);
  assert.match(ler('app/telas/boas-vindas.js'), /Gymling/);
});
test('trocar o nome não mexe no que já está guardado no celular das pessoas', () => {
  assert.equal(CHAVE, 'primeiro-treino');
  const antiga = JSON.stringify({ app: 'primeiro-treino', estado: { ...estadoInicial(), checkins: ['2026-12-20'] } });
  assert.deepEqual(lerBackup(antiga).estado.checkins, ['2026-12-20']);
  assert.equal(JSON.parse(gerarBackup(estadoInicial())).app, 'primeiro-treino');
});
test('todo ícone citado existe, do tamanho que o arquivo diz', () => {
  const m = JSON.parse(ler('manifest.webmanifest'));
  const citados = [...m.icons, ...[...ler('index.html').matchAll(/href="\.\/(icones\/[^"]+)"/g)].map(([, src]) => ({ src }))];
  assert.ok(citados.length >= 6);
  for (const { src, sizes } of citados) {
    assert.ok(existsSync(new URL(`../${src}`, import.meta.url)), src);
    if (src.endsWith('.svg')) continue;
    const png = readFileSync(new URL(`../${src}`, import.meta.url));
    assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), src);
    if (sizes) assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
});
