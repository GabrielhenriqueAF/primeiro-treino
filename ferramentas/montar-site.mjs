// Monta a pasta site/: uma cópia do app só com o que ele precisa para abrir.
// Testes, estudos, ferramentas e anotações ficam de fora. Serve para o APK e para publicar em outra hospedagem.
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
