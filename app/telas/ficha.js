import { html } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';

/** Explicação completa de um exercício. */
export function Explicacao({ id }) {
  const f = FICHAS[id];
  return html`<div>
    <section class="bloco"><h2>Passo a passo</h2><ol class="lista-passos">${f.passos.map((p) => html`<li key=${p}><span>${p}</span></li>`)}</ol></section>
    <section class="bloco"><h2>Antes de começar</h2><p>${f.ajuste}</p></section>
    <section class="bloco"><h2>Erros comuns</h2><ul class="lista-erros">${f.erros.map((e) => html`<li key=${e}>${e}</li>`)}</ul></section>
    <section class="bloco"><h2>Onde você deve sentir</h2><p>${f.sentir}</p></section>
  </div>`;
}
