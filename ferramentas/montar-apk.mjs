// Monta o Gymling.apk, o arquivo de instalação para Android, com o app inteiro dentro dele.
// Usa as ferramentas do Android SDK e o Java que já estão neste computador. Rode com "npm run apk".
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { montarSite } from './montar-site.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ANDROID_MINIMO = '24', ANDROID_ALVO = '34';
const APK = join(RAIZ, 'Gymling.apk');

const sdk = [process.env.ANDROID_HOME, join(homedir(), 'AppData/Local/Android/Sdk'), 'C:/Android'].find((p) => p && existsSync(join(p, 'build-tools')));
if (!sdk) throw new Error('Não achei o Android SDK neste computador.');
const ferramentas = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1));
const androidJar = join(sdk, 'platforms', `android-${ANDROID_ALVO}`, 'android.jar');
const java = (nome) => (process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', nome) : nome);
const rodar = (programa, args, cwd = RAIZ) => execFileSync(programa, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString();

/** A assinatura prova que uma atualização veio da mesma pessoa. Sem esta chave, só desinstalando o app antigo. */
function chave() {
  const pasta = join(RAIZ, '.assinatura');
  const [arquivo, senha] = [join(pasta, 'gymling.keystore'), join(pasta, 'senha.txt')];
  if (!existsSync(arquivo)) {
    mkdirSync(pasta, { recursive: true });
    writeFileSync(senha, randomBytes(24).toString('hex'));
    rodar(java('keytool'), ['-genkeypair', '-alias', 'gymling', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '10950', '-dname', 'CN=Gymling', '-storetype', 'PKCS12', '-keystore', arquivo, '-storepass:file', senha]);
    console.log('Criei a chave de assinatura na pasta .assinatura. Guarde uma cópia dela.');
  }
  return { arquivo, senha };
}

/** Os nomes dos arquivos exatamente como estão gravados no APK, lidos do índice no fim do arquivo. */
function nomesNoApk(arquivo) {
  const b = readFileSync(arquivo);
  const fim = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  const nomes = [];
  for (let p = b.readUInt32LE(fim + 16), n = b.readUInt16LE(fim + 10); n > 0; n--) {
    const tamanho = b.readUInt16LE(p + 28);
    nomes.push(b.toString('utf8', p + 46, p + 46 + tamanho));
    p += 46 + tamanho + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return nomes;
}

/** O Android só acha um arquivo se o nome for idêntico. Já aconteceu de sair "app\\main.js" em vez de "app/main.js", e o app não abria. */
function conferir(arquivo, esperados) {
  const nomes = new Set(nomesNoApk(arquivo));
  const faltam = [...esperados, 'classes.dex', 'AndroidManifest.xml', 'resources.arsc'].filter((f) => !nomes.has(f));
  if (faltam.length) throw new Error(`O APK saiu com defeito: faltam ${faltam.length} arquivos, como ${faltam[0]}.`);
}

const obra = mkdtempSync(join(tmpdir(), 'apk-'));
try {
  const em = (...p) => join(obra, ...p);
  const versao = montarSite(em('assets'));
  const doApp = readdirSync(em('assets'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(obra.length + 1).replaceAll('\\', '/'));
  const agora = new Date().toISOString().replace(/\D/g, '');
  const codigo = agora.slice(2, 10); // ano, mês, dia e hora: sempre maior que o anterior
  const { version } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));

  rodar(join(ferramentas, 'aapt2'), ['compile', '--dir', join(RAIZ, 'android/res'), '-o', em('res.zip')]);
  rodar(join(ferramentas, 'aapt2'), ['link', '-o', em('cru.apk'), '-I', androidJar, '--manifest', join(RAIZ, 'android/AndroidManifest.xml'), '--java', em('gerado'),
    '--min-sdk-version', ANDROID_MINIMO, '--target-sdk-version', ANDROID_ALVO, '--version-code', codigo, '--version-name', version, em('res.zip')]);
  const fontes = ['android/java', null].flatMap((p) => { const base = p ? join(RAIZ, p) : em('gerado'); return readdirSync(base, { recursive: true }).filter((f) => f.endsWith('.java')).map((f) => join(base, f)); });
  mkdirSync(em('classes'));
  rodar(java('javac'), ['-encoding', 'UTF-8', '-source', '8', '-target', '8', '-Xlint:all,-options', '-Werror', '-bootclasspath', [androidJar, join(ferramentas, 'core-lambda-stubs.jar')].join(delimiter), '-d', em('classes'), ...fontes]);
  const classes = readdirSync(em('classes'), { recursive: true }).filter((f) => f.endsWith('.class')).map((f) => em('classes', f));
  rodar(java('java'), ['-cp', join(ferramentas, 'lib/d8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', ANDROID_MINIMO, '--lib', androidJar, '--output', obra, ...classes]);
  // Os arquivos do app entram um a um, com "/" no nome: o aapt2 do Windows gravaria "\\". Em lotes, porque a linha de comando tem limite.
  const entram = ['classes.dex', ...doApp];
  for (let i = 0; i < entram.length; i += 100) rodar(join(ferramentas, 'aapt'), ['add', em('cru.apk'), ...entram.slice(i, i + 100)], obra);
  rodar(join(ferramentas, 'zipalign'), ['-f', '-p', '4', em('cru.apk'), em('alinhado.apk')]);
  const { arquivo, senha } = chave();
  const assinador = ['-jar', join(ferramentas, 'lib/apksigner.jar')];
  rodar(java('java'), [...assinador, 'sign', '--ks', arquivo, '--ks-key-alias', 'gymling', '--ks-pass', `file:${senha}`, '--v4-signing-enabled', 'false', '--out', em('pronto.apk'), em('alinhado.apk')]);
  rodar(java('java'), [...assinador, 'verify', em('pronto.apk')]);
  conferir(em('pronto.apk'), doApp);
  copyFileSync(em('pronto.apk'), APK); // só chega na pasta depois de conferido
  console.log(`Gymling.apk pronto: ${(statSync(APK).size / 1048576).toFixed(1)} MB, app ${versao}, código ${codigo}.`);
} finally {
  rmSync(obra, { recursive: true, force: true });
}
