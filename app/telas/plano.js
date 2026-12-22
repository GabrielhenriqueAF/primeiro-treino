import { html } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { usarLoja } from '../loja.js';
import { ESCADAS, GRUPOS, NOME_GRUPO, NOME_TREINO } from '../regras/catalogo.js';
import { hojeLocal } from '../regras/datas.js';
import { proximoTreino } from '../regras/plano.js';
import { planoCompleto } from '../regras/sessao.js';
import { plural, resumoDoItem } from '../textos.js';
import { AvisoDePoucos, LinhaExercicio, ir } from './comum.js';

const GRUPO_DA_ESCADA = { flexao: 'peito', agachamento: 'quad', quadril: 'post', prancha: 'abdomen' };
const idsDoGrupo = (g) => [...new Set([...GRUPOS[g].map((x) => x.id), ...Object.keys(ESCADAS).filter((e) => GRUPO_DA_ESCADA[e] === g).flatMap((e) => ESCADAS[e])])];
const BIBLIOTECA = [...Object.keys(GRUPOS).map((g) => [NOME_GRUPO[g], idsDoGrupo(g)]), ['Aquecimento', ['walking', 'rowing-machine']]];

// Lembra quais grupos estavam abertos quando a pessoa volta de uma explicação.
const abertos = new Set();

const Lista = ({ ids, texto }) => html`<ul class="exercicios">${ids.map((id, i) => html`<${LinhaExercicio} key=${id} id=${id} texto=${texto?.(i)} aoTocar=${() => ir(`exercicio/${id}`)} />`)}</ul>`;

export function Plano() {
  const { estado } = usarLoja();
  const plano = planoCompleto(estado, FICHAS, hojeLocal());
  const proximo = estado.emAndamento?.treino ?? proximoTreino(estado.perfil, estado.sessoes);
  return html`<main class="tela"><h1 class="titulo-aba">Seu plano</h1>
    <p class="apoio">Toque num exercício para ver como faz ou trocar de aparelho.</p>
    ${plano.map(({ treino, itens }) => html`<section key=${treino} class="cartao"><div class="linha-titulo"><h2>${NOME_TREINO[treino]}</h2>${treino === proximo && html`<b class="marca">O próximo</b>`}</div>
      <${Lista} ids=${itens.map((i) => i.id)} texto=${(i) => resumoDoItem(itens[i])} /><${AvisoDePoucos} itens=${itens} /></section>`)}
    <h2 class="titulo-parte">Todos os aparelhos e exercícios</h2>
    <p class="apoio">Viu um aparelho e não sabe para que serve? Procure pela parte do corpo.</p>
    <section class="cartao biblioteca">${BIBLIOTECA.map(([nome, ids]) => html`<details key=${nome} open=${abertos.has(nome)} onToggle=${(e) => abertos[e.target.open ? 'add' : 'delete'](nome)}>
      <summary><b>${nome}</b><span>${plural(ids.length, 'opção', 'opções')}</span></summary><${Lista} ids=${ids} /></details>`)}</section></main>`;
}
