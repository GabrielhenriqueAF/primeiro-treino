import test from 'node:test';
import assert from 'node:assert/strict';
import { reconhecer } from '../app/aparelho.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

test('reconhece iPhone, iPad que se diz Mac e Android', () => {
  assert.equal(reconhecer({ userAgent: IPHONE }).iphone, true);
  assert.equal(reconhecer({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', maxTouchPoints: 5 }).iphone, true);
  assert.equal(reconhecer({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', maxTouchPoints: 0 }).iphone, false);
  assert.equal(reconhecer({ userAgent: ANDROID }).iphone, false);
});
test('reconhece o navegador de dentro de outros apps', () => {
  assert.equal(reconhecer({ userAgent: `${IPHONE} Instagram 300.0` }).dentroDeOutroApp, true);
  assert.equal(reconhecer({ userAgent: `${IPHONE} [FBAN/FBIOS;FBAV/400]` }).dentroDeOutroApp, true);
  assert.equal(reconhecer({ userAgent: ANDROID.replace('Pixel 8', 'Pixel 8; wv') }).dentroDeOutroApp, true);
  assert.equal(reconhecer({ userAgent: ANDROID }).dentroDeOutroApp, false);
});
test('reconhece o app instalado', () => {
  assert.equal(reconhecer({ userAgent: IPHONE, standalone: true }).instalado, true);
  assert.equal(reconhecer({ userAgent: ANDROID }, true).instalado, true);
  assert.equal(reconhecer({ userAgent: ANDROID }, false).instalado, false);
});
