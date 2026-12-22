import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { montarSite } from '../ferramentas/montar-site.mjs';
import { calcularLista } from '../ferramentas/preparar.mjs';

const projeto = (f) => new URL(`../${f}`, import.meta.url);
const comPasta = (fazer) => { const p = mkdtempSync(join(tmpdir(), 'site-')); try { return fazer(p); } finally { rmSync(p, { recursive: true, force: true }); } };

test('o pacote leva só o que o app precisa para abrir', () => comPasta((p) => {
  montarSite(p);
  assert.deepEqual(readdirSync(p).sort(), ['app', 'estilo.css', 'icones', 'index.html', 'licencas', 'lista-offline.js', 'manifest.webmanifest', 'midia', 'sw.js']);
  assert.ok(!readdirSync(p, { recursive: true }).some((f) => /(^|[\\/])\./.test(f)), 'nenhum arquivo oculto');
}));
test('o pacote tem tudo o que o app guarda no celular, igual ao projeto', () => comPasta((p) => {
  montarSite(p);
  for (const f of [...calcularLista().casca, 'sw.js', 'midia/leg-press.webp']) assert.ok(readFileSync(join(p, f)).equals(readFileSync(projeto(f))), f);
  assert.match(readFileSync(join(p, 'lista-offline.js'), 'utf8'), new RegExp(calcularLista().versao));
}));
test('montar de novo não deixa sobra da vez anterior', () => comPasta((p) => {
  montarSite(p); mkdirSync(join(p, 'docs')); writeFileSync(join(p, 'docs', 'velho.md'), 'x'); montarSite(p);
  assert.ok(!existsSync(join(p, 'docs')));
}));
test('a pasta montada não vai para o histórico', () => assert.match(readFileSync(projeto('.gitignore'), 'utf8'), /^site\/$/m));
