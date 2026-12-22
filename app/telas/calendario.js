import { html, useState } from '../lib/preact-htm.js';
import { mudar } from '../loja.js';
import { alternarPresenca, diasDoMes, mudarMes } from '../regras/frequencia.js';
import { dataPorExtenso, mesPorExtenso } from '../textos.js';
import { Folha, Icone } from './comum.js';

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

export function Calendario({ estado, hoje, aoFechar }) {
  const mesAtual = hoje.slice(0, 7);
  const [mes, setMes] = useState(mesAtual);
  const { vazios, dias } = diasDoMes(mes, estado.checkins, hoje);
  const tocar = (data) => mudar((e) => ({ ...e, checkins: alternarPresenca(e.checkins, data, hoje) }));
  return html`<${Folha} titulo="Dias em que você foi" aoFechar=${aoFechar}>
    <p class="apoio">Esqueceu de marcar? Toque num dos últimos 7 dias.</p>
    <div class="mes"><button class="icone-botao" aria-label="Mês anterior" onClick=${() => setMes(mudarMes(mes, -1))}><${Icone} nome="voltar" /></button>
      <b aria-live="polite">${mesPorExtenso(mes)}</b>
      <button class="icone-botao" aria-label="Próximo mês" disabled=${mes >= mesAtual} onClick=${() => setMes(mudarMes(mes, 1))}><${Icone} nome="avancar" /></button></div>
    <div class="calendario" aria-hidden="true">${LETRAS.map((l, i) => html`<span key=${i}>${l}</span>`)}</div>
    <div class="calendario">${Array.from({ length: vazios }, (_, i) => html`<i key=${`v${i}`} />`)}
      ${dias.map((d) => html`<button key=${d.data} class=${`${d.marcado ? 'marcado' : ''} ${d.data === hoje ? 'hoje' : ''}`} disabled=${!d.podeMudar}
        aria-pressed=${d.marcado} aria-label=${`${dataPorExtenso(d.data)}${d.marcado ? ', você foi' : ''}`} onClick=${() => tocar(d.data)}>${d.dia}</button>`)}</div>
    <div class="escolhas"><button class="botao" onClick=${aoFechar}>Pronto</button></div><//>`;
}
