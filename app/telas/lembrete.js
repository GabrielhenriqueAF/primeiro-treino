import { html } from '../lib/preact-htm.js';
import { abrirCalendario, noApk } from '../android.js';
import { esteAparelho } from '../aparelho.js';
import { arquivoIcs, eventoNoCalendario, linkGoogle, nomesDosDias } from '../regras/agenda.js';
import { hojeLocal } from '../regras/datas.js';
import { entregarArquivo } from './arquivo.js';
import { Folha } from './comum.js';

const comMaiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const textoDaAgenda = ({ dias, hora }) => `${comMaiuscula(nomesDosDias(dias))}, às ${hora}`;

/** O site não consegue avisar quando está fechado. Quem toca o lembrete é o calendário do celular. */
export function FolhaLembrete({ agenda, aoFechar }) {
  const { iphone } = esteAparelho();
  const google = html`<a class=${`botao ${iphone ? 'claro' : ''}`} href=${linkGoogle(agenda, hojeLocal(), Intl.DateTimeFormat().resolvedOptions().timeZone)} target="_blank" rel="noopener">Usar o Google Agenda</a>`;
  const arquivo = html`<button class=${`botao ${iphone ? '' : 'claro'}`} onClick=${() => entregarArquivo(arquivoIcs(agenda, hojeLocal()), 'treino.ics', 'text/calendar')}>${iphone ? 'Usar o calendário do iPhone' : 'Usar outro calendário'}</button>`;
  if (noApk())
    return html`<${Folha} titulo="Lembrete no celular" aoFechar=${aoFechar}>
      <p><b>${textoDaAgenda(agenda)}</b></p>
      <p class="apoio" style="margin-top:8px">Quem avisa é o calendário do seu celular. O treino abre preenchido: confira o aviso e toque em <b>Salvar</b>.</p>
      <div class="escolhas"><button class="botao" onClick=${() => abrirCalendario(eventoNoCalendario(agenda, hojeLocal()))}>Abrir o calendário</button><button class="botao texto" onClick=${aoFechar}>Fechar</button></div>
      <p class="apoio pequeno">Só vão o nome “Treino”, os dias e a hora. Mudou os dias? Apague o lembrete antigo e crie outro.</p><//>`;
  return html`<${Folha} titulo="Lembrete no celular" aoFechar=${aoFechar}>
    <p><b>${textoDaAgenda(agenda)}</b></p>
    <p class="apoio" style="margin-top:8px">Quem avisa é o calendário do seu celular. Assim o aviso chega mesmo com este app fechado.</p>
    <ol class="lista-passos"><li><span>Escolha um calendário aqui embaixo.</span></li><li><span>O treino abre preenchido. Toque em <b>Salvar</b> ou <b>Adicionar</b>.</span></li></ol>
    <div class="escolhas">${iphone ? [arquivo, google] : [google, arquivo]}<button class="botao texto" onClick=${aoFechar}>Fechar</button></div>
    <p class="apoio pequeno">Só vão o nome “Treino”, os dias e a hora. No Google Agenda, o tempo do aviso é o que você usa nos outros eventos. No outro calendário, são 30 minutos antes. Mudou os dias? Apague o lembrete antigo e crie outro.</p><//>`;
}
