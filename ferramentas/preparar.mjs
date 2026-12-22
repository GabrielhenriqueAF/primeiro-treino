// Gera lista-offline.js: o que o celular guarda para o app abrir sem internet.
// Rode "npm run preparar" depois de mudar qualquer arquivo do app e antes de publicar.
// O número da versão muda sozinho quando algum arquivo muda, e é assim que o celular sabe que há novidade.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const TEXTO = /\.(html|css|js|webmanifest)$/;

const dentro = (pasta) => readdirSync(RAIZ + pasta, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => `${d.parentPath.slice(RAIZ.length)}/${d.name}`.replaceAll('\\', '/'));

function impressao(arquivos) {
  const h = createHash('sha256');
  for (const f of arquivos) {
    const corpo = readFileSync(RAIZ + f);
    h.update(f).update(TEXTO.test(f) ? corpo.toString('utf8').replaceAll('\r', '') : corpo);
  }
  return h.digest('hex').slice(0, 12);
}

export function calcularLista() {
  const animacoes = dentro('midia').filter((f) => /^midia\/[^/]+\.webp$/.test(f)).sort();
  const casca = ['index.html', 'estilo.css', 'manifest.webmanifest', 'sw.js', ...dentro('app'), ...dentro('icones'), ...dentro('midia/parado')].sort();
  return { versao: impressao(casca), versaoMidia: impressao(animacoes), casca: casca.filter((f) => f !== 'sw.js') };
}

export const textoDaLista = ({ versao, versaoMidia, casca }) => `// Gerado por "npm run preparar". Não edite.
self.VERSAO = '${versao}';
self.VERSAO_MIDIA = '${versaoMidia}';
self.CASCA = ${JSON.stringify(casca, null, 1)};
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lista = calcularLista();
  writeFileSync(`${RAIZ}lista-offline.js`, textoDaLista(lista));
  console.log(`Pronto: versão ${lista.versao}, ${lista.casca.length} arquivos na primeira abertura.`);
}
