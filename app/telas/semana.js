import { html } from '../lib/preact-htm.js';
import { semanaDoPlano } from '../regras/agenda.js';
import { NOME_TREINO } from '../regras/catalogo.js';
import { hojeLocal, paraDate } from '../regras/datas.js';
import { musculosDoDia } from '../textos.js';

const diaCurto = (data) => paraDate(data).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.,', '').replace(/^./, (l) => l.toUpperCase());

/** Os próximos treinos, um por linha: quando, qual e que músculos. */
export const Semana = ({ estado, plano }) => html`<ol class="semana-plano">${semanaDoPlano(estado, hojeLocal()).map(({ data, treino }, i) => html`
  <li key=${i}><span>${data ? (data === hojeLocal() ? 'Hoje' : diaCurto(data)) : `Dia ${i + 1}`}</span><div><b>${NOME_TREINO[treino]}</b><small>${musculosDoDia(plano.find((t) => t.treino === treino).itens)}</small></div></li>`)}</ol>`;
