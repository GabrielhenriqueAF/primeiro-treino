// Guarda o app no celular para abrir sem internet.
import { useEffect, useState } from './lib/preact-htm.js';
import { noApk } from './android.js';
import { FICHAS } from './dados/exercicios.js';

const endereco = (id) => `./midia/${id}.webp`;
export const TOTAL_ANIMACOES = Object.keys(FICHAS).length;

// No computador de quem programa isto fica desligado, senão as mudanças no código não apareceriam.
// Para testar: abra com ?offline no endereço.
const noComputador = ['localhost', '127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('offline');
// O APK já traz tudo dentro dele.
const LIGADO = 'serviceWorker' in navigator && !noComputador && !noApk();

let situacao = { ligado: false, guardadas: 0, baixando: false, erro: false };
const ouvintes = new Set();
const avisar = (mudancas) => { situacao = { ...situacao, ...mudancas }; ouvintes.forEach((f) => f({})); };

export function useSemInternet() {
  const [, redesenhar] = useState({});
  useEffect(() => {
    ouvintes.add(redesenhar);
    redesenhar({}); // algo pode ter mudado entre desenhar a tela e começar a escutar
    return () => ouvintes.delete(redesenhar);
  }, []);
  return situacao;
}

async function contar() {
  const nome = (await caches.keys()).find((n) => n.startsWith('midia-'));
  return nome ? (await (await caches.open(nome)).keys()).length : 0;
}

export async function ligar() {
  // Quem testou com ?offline volta a ver as mudanças no código na abertura seguinte.
  if (noComputador) for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) r.unregister();
  if (!LIGADO) return;
  try {
    await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
    avisar({ ligado: true, guardadas: await contar() });
  } catch { /* sem isso o app funciona igual, só precisa de internet */ }
}

/** Baixa as animações uma por uma. Quem já está guardada não gasta internet. */
export async function guardarAnimacoes(ids) {
  if (!situacao.ligado || situacao.baixando) return;
  avisar({ baixando: true, erro: false });
  let erro = false;
  for (const id of ids) {
    try {
      const r = await fetch(endereco(id));
      if (!r.ok) throw new Error(r.status);
      await r.blob();
      avisar({ guardadas: await contar() });
    } catch {
      erro = true;
      break;
    }
  }
  avisar({ baixando: false, erro });
}

/** As do plano vêm sozinhas, menos para quem pediu ao celular para economizar dados. */
export const guardarPlano = (ids) => (navigator.connection?.saveData ? undefined : guardarAnimacoes(ids));
export const guardarTodas = () => guardarAnimacoes(Object.keys(FICHAS));
