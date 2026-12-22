// Monta a pasta site/: a cópia do app que vai para a internet, só com o que o navegador precisa.
// Testes, estudos, ferramentas e anotações ficam de fora. O Firebase roda este arquivo sozinho antes de publicar.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { calcularLista, textoDaLista } from './preparar.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const VAI = ['index.html', 'estilo.css', 'manifest.webmanifest', 'sw.js', 'app', 'icones', 'midia', 'licencas'];

export function montarSite(destino = join(RAIZ, 'site')) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  for (const item of VAI) cpSync(join(RAIZ, item), join(destino, item), { recursive: true });
  const lista = calcularLista();
  writeFileSync(join(destino, 'lista-offline.js'), textoDaLista(lista));
  return lista.versao;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(`Pasta site/ pronta, versão ${montarSite()}.`);
