// Desenha o ícone do Gymling em icones/: uma ficha de treino que sorri e levanta a barra.
// Para mudar o desenho, mexa nas formas daqui e rode "node ferramentas/desenhar-icones.mjs".
// Usa o Edge ou o Chrome do computador, sem abrir janela, para transformar o desenho em imagem.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PASTA = fileURLToPath(new URL('../icones/', import.meta.url));
const DO_APK = '../android/res/mipmap-xxxhdpi/';
const VERMELHO = '#d23a1e', AMARELO = '#ffb340', ESCURO = '#191d22', BRANCO = '#ffffff';

const anilha = (x, largura, altura) => `<rect x="${x - largura / 2}" y="${128 - altura / 2}" width="${largura}" height="${altura}" rx="${Math.round(largura * 0.38)}"/>`;
const olho = (x) => `<rect x="${x - 19}" y="252" width="38" height="66" rx="19"/>`;
const PERSONAGEM = `<g fill="${AMARELO}"><rect x="26" y="114" width="460" height="28" rx="14"/>${[[58, 26, 90], [98, 38, 140], [414, 38, 140], [454, 26, 90]].map((a) => anilha(...a)).join('')}</g>
<path d="M176 250V124M336 250V124" stroke="${BRANCO}" stroke-width="40" stroke-linecap="round"/>
<path d="M164 204H348a40 40 0 0 1 40 40V378L310 456H164a40 40 0 0 1-40-40V244a40 40 0 0 1 40-40Z" fill="${BRANCO}"/>
<path d="M388 378L310 456V406a28 28 0 0 1 28-28Z" fill="${AMARELO}"/>
<g fill="${ESCURO}">${olho(205)}${olho(307)}</g>
<path d="M198 352Q256 408 314 352" fill="none" stroke="${ESCURO}" stroke-width="24" stroke-linecap="round"/>`;

/** `escala` diz quanto do quadrado o personagem ocupa. `canto` arredonda o fundo: só a aba do navegador precisa, o celular já arredonda. */
const desenho = (escala, canto = 0, fundo = VERMELHO) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${canto}" fill="${fundo}"/>
<g transform="translate(256 256) scale(${escala}) translate(-256 -257)">${PERSONAGEM}</g></svg>
`;

const NORMAL = 0.93;
const RECORTE = 0.74; // Android pode cortar o ícone em círculo: o desenho inteiro cabe nele.
const IMAGENS = [['192', 192, desenho(NORMAL)], ['512', 512, desenho(NORMAL)], ['180', 180, desenho(NORMAL)], ['32', 32, desenho(1.05, 90)], ['512-recorte', 512, desenho(RECORTE)],
  // No APK, o Android recebe o personagem separado do fundo e corta no formato que cada celular usa.
  [`${DO_APK}ic_frente`, 432, desenho(0.59, 0, 'none')], [`${DO_APK}ic_launcher`, 192, desenho(NORMAL, 115)]];

const navegador = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!navegador) throw new Error('Não achei o Edge nem o Chrome neste computador.');

const perfil = mkdtempSync(join(tmpdir(), 'icones-'));
const programa = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endereco = await new Promise((ok) => { let texto = ''; programa.stderr.on('data', (d) => { texto += d; const achou = texto.match(/ws:\/\/\S+/); if (achou) ok(achou[0]); }); });
const canal = new WebSocket(endereco);
await new Promise((ok) => { canal.onopen = ok; });
let numero = 0;
const esperando = new Map();
canal.onmessage = (e) => { const m = JSON.parse(e.data); esperando.get(m.id)?.(m.result); esperando.delete(m.id); };
const pedir = (method, params = {}, sessionId) => new Promise((ok) => { esperando.set(++numero, ok); canal.send(JSON.stringify({ id: numero, method, params, sessionId })); });

const { targetId } = await pedir('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await pedir('Target.attachToTarget', { targetId, flatten: true });
await pedir('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }, sessionId);
for (const [nome, lado, svg] of IMAGENS) {
  await pedir('Emulation.setDeviceMetricsOverride', { width: 512, height: 512, deviceScaleFactor: lado / 512, mobile: false }, sessionId);
  await pedir('Runtime.evaluate', { expression: `document.body.style.margin = 0; document.body.innerHTML = ${JSON.stringify(svg)}; document.querySelector('svg').style.display = 'block'; new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))`, awaitPromise: true }, sessionId);
  const { data } = await pedir('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 512, height: 512, scale: 1 } }, sessionId);
  writeFileSync(join(PASTA, `${nome}.png`), Buffer.from(data, 'base64'));
}
writeFileSync(join(PASTA, 'icone.svg'), desenho(NORMAL, 115));

const fechou = new Promise((ok) => programa.on('exit', ok));
pedir('Browser.close');
await fechou;
rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(`Ícones prontos: ${IMAGENS.map(([nome]) => `${nome}.png`).join(', ')} e icone.svg`);
