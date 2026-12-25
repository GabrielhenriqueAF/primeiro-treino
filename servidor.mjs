// Liga o app no seu computador: http://localhost:5173
// "localhost" é o endereço da própria máquina. Ninguém de fora enxerga.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ligarNuvemDeMentira } from './ferramentas/nuvem-de-mentira.mjs';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PORTA = Number(process.env.PORT) || 5173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
};

const nuvem = ligarNuvemDeMentira(); // os grupos, só para testar aqui

createServer(async (req, res) => {
  if (req.url.startsWith('/nuvem/')) return nuvem(req, res);
  try {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const arquivo = normalize(join(RAIZ, caminho.endsWith('/') ? caminho + 'index.html' : caminho));
    const tipo = TIPOS[extname(arquivo)];
    const oculto = arquivo.slice(RAIZ.length).split(sep).some((p) => p.startsWith('.'));
    if (!arquivo.startsWith(RAIZ) || !tipo || oculto) throw new Error('fora');
    const corpo = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' }).end(corpo);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`App ligado em http://localhost:${PORTA}  (Ctrl+C desliga)`));
