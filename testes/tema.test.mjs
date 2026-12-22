import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { iniciarTema, mudarTema, temaAtual } from '../app/tema.js';

const css = readFileSync(new URL('../estilo.css', import.meta.url), 'utf8');
const blocos = [...css.matchAll(/:root([^{]*)\{([^{}]+)\}/g)];
const [claro, escuro, automatico] = blocos.map(([, , corpo]) =>
  Object.fromEntries([...corpo.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, nome, valor]) => [nome, valor])));

test('as paletas têm as mesmas variáveis e o escuro automático é idêntico ao manual', () => {
  assert.deepEqual(Object.keys(escuro).sort(), Object.keys(claro).sort());
  assert.deepEqual(automatico, escuro);
  assert.match(blocos[1][1], /data-tema="escuro"/);
  assert.match(css, /@media\s*\(prefers-color-scheme: dark\)\s*\{\s*:root:is\(\[data-tema="auto"\], :not\(\[data-tema\]\)\)/);
  for (const [i, [, , corpo]] of blocos.entries()) {
    assert.match(corpo, i === 0 ? /color-scheme: light;/ : /color-scheme: dark;/);
  }
});

test('cores literais ficam nas variáveis', () => {
  const resto = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[\w-]+\s*:[^;{}]+;/g, '');
  const cores = resto.match(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\s*\(|\b(?:white|black|red|transparent)\b(?!-)/gi);
  assert.equal(cores, null);
});

function luminancia(hex) {
  assert.match(hex, /^#[\da-f]{6}$/i);
  const [r, g, b] = hex.slice(1).match(/../g).map((canal) => {
    const n = parseInt(canal, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const [nome, cores] of Object.entries({ claro, escuro })) {
  test(`contraste mínimo de 4,5 no tema ${nome}`, () => {
    for (const [texto, fundo] of [
      ['tinta', 'fundo'], ['tinta', 'papel'], ['tinta-2', 'fundo'], ['tinta-2', 'papel'],
      ['sobre-botao', 'botao'], ['sobre-botao', 'destaque-escuro'], ['destaque', 'papel'],
      ['sobre-tinta', 'tinta'], ['tinta', 'destaque-claro'], ['erro', 'papel'],
    ]) {
      const a = luminancia(cores[texto]), b = luminancia(cores[fundo]);
      const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(contraste >= 4.5, `${texto} sobre ${fundo}: ${contraste}`);
    }
  });
}

function simular(t, nome, valor) {
  const anterior = Object.getOwnPropertyDescriptor(globalThis, nome);
  Object.defineProperty(globalThis, nome, { configurable: true, value: valor });
  t.after(() => {
    if (anterior) Object.defineProperty(globalThis, nome, anterior);
    else delete globalThis[nome];
  });
}

for (const [caso, getItem] of [
  ['vazio', () => null], ['inválido', () => 'azul'], ['erro ao ler', () => { throw new Error(); }],
]) {
  test(`temaAtual volta para auto com armazenamento ${caso}`, (t) => {
    simular(t, 'localStorage', { getItem });
    assert.equal(temaAtual(), 'auto');
  });
}

test('a cor do navegador acompanha o aparelho em auto e respeita a escolha salva', (t) => {
  const dados = new Map(), meta = {}, dataset = {};
  let mudou, fundo = claro.fundo;
  simular(t, 'localStorage', { getItem: (k) => dados.get(k), setItem: (k, v) => dados.set(k, v) });
  simular(t, 'document', { documentElement: { dataset }, querySelector: () => meta });
  simular(t, 'getComputedStyle', () => ({ getPropertyValue: () => fundo }));
  simular(t, 'matchMedia', () => ({ addEventListener: (_, fn) => { mudou = fn; } }));
  iniciarTema();
  assert.equal(meta.content, claro.fundo);
  fundo = escuro.fundo;
  mudou();
  assert.equal(meta.content, escuro.fundo);
  fundo = claro.fundo;
  mudarTema('claro');
  assert.equal(dados.get('primeiro-treino-tema'), 'claro');
  assert.equal(temaAtual(), 'claro');
  assert.equal(dataset.tema, 'claro');
  assert.equal(meta.content, claro.fundo);
  localStorage.setItem = () => { throw new Error(); };
  mudarTema('escuro');
  assert.equal(dataset.tema, 'auto');
});

test('o app não desliga as animações quando o sistema pede menos movimento', () => {
  assert.doesNotMatch(css, /prefers-reduced-motion/);
});
