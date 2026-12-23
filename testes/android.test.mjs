import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirCalendario, corDasBarras, fotoGuardada, ligarAndroid, noApk, telaAcesa } from '../app/android.js';
import { reconhecer } from '../app/aparelho.js';
import { eventoNoCalendario } from '../app/regras/agenda.js';
import { entregarArquivo } from '../app/telas/arquivo.js';

const ler = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ANDROID_EMBUTIDO = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36';
const comPonte = () => { const chamadas = []; globalThis.GymlingAndroid = new Proxy({}, { get: (_, nome) => (...a) => { chamadas.push([nome, ...a]); } }); return chamadas; };
afterEach(() => { delete globalThis.GymlingAndroid; delete globalThis.document; });

test('dentro do APK o app se vê instalado e não manda abrir no navegador', () => {
  const r = reconhecer({ userAgent: `${ANDROID_EMBUTIDO} GymlingAndroid/1` });
  assert.deepEqual([r.instalado, r.dentroDeOutroApp, r.iphone], [true, false, false]);
  assert.equal(reconhecer({ userAgent: ANDROID_EMBUTIDO }).dentroDeOutroApp, true);
});
test('a cópia é entregue ao Android, e o app só diz que salvou quando o Android confirma', async () => {
  const chamadas = comPonte(); ligarAndroid();
  const salvou = entregarArquivo('{"a":"ção"}', 'gymling.json');
  assert.deepEqual(chamadas, [['salvar', 'gymling.json', 'application/json', '{"a":"ção"}']]);
  globalThis.gymlingSalvou(true);
  assert.equal(await salvou, true);
  const desistiu = entregarArquivo('x', 'y.json'); globalThis.gymlingSalvou(false);
  assert.equal(await desistiu, false);
});
test('pedir para salvar duas vezes não deixa o primeiro pedido esperando para sempre', async () => {
  comPonte(); ligarAndroid();
  const primeiro = entregarArquivo('1', 'a.json'); const segundo = entregarArquivo('2', 'b.json');
  assert.equal(await primeiro, false);
  globalThis.gymlingSalvou(true);
  assert.equal(await segundo, true);
});
test('fora do APK, nada disso é chamado', () => {
  assert.equal(noApk(), false);
  assert.doesNotThrow(() => { telaAcesa(true); corDasBarras('#eef0f2', false); });
});
test('tela acesa e cor das barras chegam ao Android', () => {
  const chamadas = comPonte();
  telaAcesa(true); corDasBarras('#15171a', true);
  assert.deepEqual(chamadas, [['telaAcesa', true], ['cor', '#15171a', true]]);
});
test('o lembrete abre o calendário com o próximo treino e a repetição', () => {
  const e = eventoNoCalendario({ dias: [1, 3], hora: '19:30' }, '2026-12-22'); // terça: o próximo é quarta
  assert.equal(e.inicio, new Date(2026, 11, 23, 19, 30).getTime());
  assert.equal(e.fim, new Date(2026, 11, 23, 20, 30).getTime());
  assert.equal(e.regra, 'FREQ=WEEKLY;BYDAY=MO,WE');
  const viraODia = eventoNoCalendario({ dias: [2], hora: '23:30' }, '2026-12-22');
  assert.equal(viraODia.fim, new Date(2026, 11, 23, 0, 30).getTime());
  const chamadas = comPonte(); abrirCalendario(e);
  assert.deepEqual(chamadas, [['calendario', String(e.inicio), String(e.fim), e.regra]]);
});
test('o botão Voltar do celular fecha a janela aberta antes de sair da tela', () => {
  ligarAndroid();
  const eventos = []; const janela = { dispatchEvent: (e) => eventos.push(e.type) };
  globalThis.document = { querySelectorAll: () => [janela] };
  assert.equal(globalThis.gymlingVoltar(), true);
  assert.deepEqual(eventos, ['cancel']);
  globalThis.document = { querySelectorAll: () => [] };
  assert.equal(globalThis.gymlingVoltar(), false);
});
test('o que o app chama no Android existe do outro lado, com o mesmo nome', () => {
  const java = ler('android/java/io/github/gabrielhenriqueaf/gymling/Principal.java');
  for (const nome of [...ler('app/android.js').matchAll(/ponte\(\)\??\.(\w+)/g)].map((m) => m[1])) assert.match(java, new RegExp(`@JavascriptInterface\\s+public void ${nome}\\(`), nome);
  for (const nome of ['gymlingSalvou', 'gymlingVoltar', 'GymlingAndroid/1', '"GymlingAndroid"']) assert.ok(java.includes(nome), nome);
});
test('a foto tirada pelo app não vai para a galeria e a cópia de passagem é apagada', () => {
  const java = ler('android/java/io/github/gabrielhenriqueaf/gymling/Principal.java');
  const manifesto = ler('android/AndroidManifest.xml');
  assert.match(java, /ACTION_IMAGE_CAPTURE/);
  assert.doesNotMatch(java, /MediaStore\.Images/, 'gravar por aí deixaria a foto na galeria');
  assert.match(manifesto, /<provider[^>]*android:name="\.FotoDePassagem"[^>]*>/);
  const provedor = manifesto.match(/<provider[^>]*>/)[0];
  assert.match(provedor, /android:exported="false"/);
  assert.match(provedor, /android:grantUriPermissions="true"/);
  assert.doesNotMatch(manifesto, /permission\.CAMERA/, 'quem tira a foto é o app de câmera; declarar esta permissão obrigaria a pedir');
  const chamadas = comPonte(); fotoGuardada();
  assert.deepEqual(chamadas, [['fotoGuardada']]);
});
test('a chave que assina o APK nunca vai para a internet', () => assert.match(ler('.gitignore'), /^\.assinatura\/$/m));
