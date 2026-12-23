// Guarda as fotos de antes e depois neste aparelho. Nenhuma sai daqui.
// Elas ficam no IndexedDB, um armário do navegador que aceita arquivos grandes: o localStorage, onde ficam os treinos, só cabe texto.
import { useEffect, useState } from './lib/preact-htm.js';
import { EXEMPLO } from './loja.js';
import { idDaFoto, medidas } from './regras/fotos.js';

const ARMARIO = 'primeiro-treino-fotos'; // não mude: é onde estão as fotos de quem já usa
const GAVETA = 'fotos';
const LADO_MAIOR = 1280;
const QUALIDADE = 0.82;

let situacao = { fotos: [], pronto: false };
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f({}));

const esperar = (pedido) => new Promise((ok, falhou) => { pedido.onsuccess = () => ok(pedido.result); pedido.onerror = () => falhou(pedido.error); });

let armario = null;
function abrir() {
  armario ??= new Promise((ok, falhou) => {
    const pedido = indexedDB.open(ARMARIO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(GAVETA, { keyPath: 'id' });
    pedido.onsuccess = () => { pedido.result.onversionchange = () => { pedido.result.close(); armario = null; }; ok(pedido.result); };
    pedido.onerror = () => falhou(pedido.error);
  }).catch((e) => { armario = null; throw e; });
  return armario;
}
/** Faz uma mudança e só responde depois que ela foi mesmo gravada. */
async function gravar(fazer) {
  const db = await abrir();
  await new Promise((ok, falhou) => {
    const t = db.transaction(GAVETA, 'readwrite');
    t.oncomplete = ok;
    t.onabort = t.onerror = () => falhou(t.error);
    fazer(t.objectStore(GAVETA));
  });
}

/** O endereço que a tela usa para mostrar a foto. Só existe enquanto o app está aberto. */
const comEndereco = (f) => ({ ...f, url: URL.createObjectURL(f.arquivo) });
function trocarNaTela(fotos) {
  const ficam = new Set(fotos.map((f) => f.url));
  situacao.fotos.filter((f) => !ficam.has(f.url)).forEach((f) => URL.revokeObjectURL(f.url));
  situacao = { fotos, pronto: true };
  avisar();
}

let lendo = null;
async function ler() {
  try {
    const guardadas = EXEMPLO ? [] : await esperar((await abrir()).transaction(GAVETA).objectStore(GAVETA).getAll());
    trocarNaTela(guardadas.map(comEndereco));
  } catch {
    trocarNaTela([]); // navegador que não deixa guardar: a pessoa fica sabendo quando tentar
  }
}

export function useFotos() {
  const [, redesenhar] = useState({});
  useEffect(() => {
    ouvintes.add(redesenhar);
    lendo ??= ler();
    redesenhar({});
    return () => ouvintes.delete(redesenhar);
  }, []);
  return situacao;
}

export async function guardarFotos(novas) {
  await (lendo ??= ler());
  const prontas = novas.map(({ parte, data, arquivo }) => ({ id: idDaFoto(parte, data), parte, data, arquivo }));
  if (!EXEMPLO) await gravar((g) => prontas.forEach((f) => g.put(f)));
  const ids = new Set(prontas.map((f) => f.id));
  trocarNaTela([...situacao.fotos.filter((f) => !ids.has(f.id)), ...prontas.map(comEndereco)]);
  navigator.storage?.persist?.(); // pede ao navegador para não apagar os dados
}

export async function apagarFoto(id) {
  if (!EXEMPLO) await gravar((g) => g.delete(id));
  trocarNaTela(situacao.fotos.filter((f) => f.id !== id));
}

export async function apagarFotos() {
  if (!EXEMPLO) await gravar((g) => g.clear());
  trocarNaTela([]);
}

/** Encolhe a foto e refaz o arquivo. Isso também tira o que a câmera anota escondido nela, como o lugar onde foi tirada. */
export async function prepararFoto(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const imagem = new Image();
    imagem.src = url;
    await imagem.decode();
    const tela = document.createElement('canvas');
    [tela.width, tela.height] = medidas(imagem.naturalWidth, imagem.naturalHeight, LADO_MAIOR);
    const lapis = tela.getContext('2d');
    lapis.fillStyle = '#fff'; // imagem com fundo transparente não vira um borrão preto
    lapis.fillRect(0, 0, tela.width, tela.height);
    lapis.drawImage(imagem, 0, 0, tela.width, tela.height);
    const pronta = await new Promise((ok) => tela.toBlob(ok, 'image/jpeg', QUALIDADE));
    if (!pronta) throw new Error('sem imagem');
    return pronta;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** As fotos como texto, para irem dentro da cópia. */
export async function fotosParaCopia() {
  await (lendo ??= ler());
  return Promise.all(situacao.fotos.map(({ parte, data, arquivo }) => new Promise((ok, falhou) => {
    const leitor = new FileReader();
    leitor.onload = () => ok({ parte, data, jpeg: leitor.result.split(',')[1] });
    leitor.onerror = () => falhou(leitor.error);
    leitor.readAsDataURL(arquivo);
  })));
}
/** O caminho de volta. As fotos que já estão aqui continuam. */
export const trazerFotos = (lista) => guardarFotos(lista.map(({ parte, data, jpeg }) => ({
  parte, data, arquivo: new Blob([Uint8Array.from(atob(jpeg), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }),
})));
