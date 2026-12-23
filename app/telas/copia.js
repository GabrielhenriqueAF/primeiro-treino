import { html, useEffect, useState } from '../lib/preact-htm.js';
import { fotosParaCopia, useFotos } from '../fotos.js';
import { mudar } from '../loja.js';
import { gerarBackup } from '../regras/armazenamento.js';
import { hojeLocal } from '../regras/datas.js';
import { plural } from '../textos.js';
import { entregarArquivo } from './arquivo.js';
import { Folha } from './comum.js';

async function salvarCopia(estado, fotos) {
  const hoje = hojeLocal();
  if (await entregarArquivo(gerarBackup({ ...estado, ultimoBackup: hoje }, new Date(), fotos), `gymling-${hoje}.json`)) mudar((e) => ({ ...e, ultimoBackup: hoje }));
}

function FolhaCopia({ estado, quantas, aoFechar }) {
  // As fotos são preparadas antes do toque: o iPhone só abre a tela de compartilhar logo depois dele.
  const [fotos, setFotos] = useState(null);
  const [erro, setErro] = useState(false);
  useEffect(() => { fotosParaCopia().then(setFotos, () => setErro(true)); }, []);
  const salvar = (levar) => { salvarCopia(estado, levar); aoFechar(); };
  return html`<${Folha} titulo="Levar as fotos na cópia?" aoFechar=${aoFechar}>
    <p>Você tem ${plural(quantas, 'foto', 'fotos')} de antes e depois. Quem abrir o arquivo consegue ver, então guarde em um lugar só seu.</p>
    ${erro && html`<p class="aviso" role="alert">Não consegui ler as fotos agora. Dá para salvar o resto.</p>`}
    <div class="escolhas"><button class="botao" disabled=${!fotos} onClick=${() => salvar(fotos)}>Salvar com as fotos</button><button class="botao claro" onClick=${() => salvar([])}>Salvar sem as fotos</button></div><//>`;
}

/** Salvar uma cópia. Se há fotos, pergunta antes se elas vão junto. */
export function useCopia(estado) {
  const { fotos } = useFotos();
  const [aberta, setAberta] = useState(false);
  const pedir = () => (fotos.length ? setAberta(true) : salvarCopia(estado, []));
  return [pedir, aberta && html`<${FolhaCopia} estado=${estado} quantas=${fotos.length} aoFechar=${() => setAberta(false)} />`];
}
