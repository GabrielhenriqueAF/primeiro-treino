import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { usarLoja } from '../loja.js';
import { ESCADAS, FOCOS, GRUPOS, NOME_GRUPO, NOME_TREINO } from '../regras/catalogo.js';
import { ciclo } from '../regras/ciclo.js';
import { hojeLocal } from '../regras/datas.js';
import { proximoTreino, seriesPorMusculo } from '../regras/plano.js';
import { planoCompleto } from '../regras/sessao.js';
import { musculosDoDia, nomeDoFoco, numero, plural, resumoDoItem } from '../textos.js';
import { AvisoDePoucos, Barra, LinhaExercicio, ir } from './comum.js';
import { FolhaLembrete } from './lembrete.js';
import { Semana } from './semana.js';

const GRUPO_DA_ESCADA = { flexao: 'peito', agachamento: 'quad', quadril: 'gluteo', prancha: 'abdomen' };
const idsDoGrupo = (g) => [...new Set([...GRUPOS[g].map((x) => x.id), ...Object.keys(ESCADAS).filter((e) => GRUPO_DA_ESCADA[e] === g).flatMap((e) => ESCADAS[e])])];
const BIBLIOTECA = [...Object.keys(GRUPOS).map((g) => [NOME_GRUPO[g], idsDoGrupo(g)]), ['Aquecimento', ['walking', 'rowing-machine']]];

// Lembra quais grupos estavam abertos quando a pessoa volta de uma explicação.
const abertos = new Set();

const Lista = ({ ids, texto }) => html`<ul class="exercicios">${ids.map((id, i) => html`<${LinhaExercicio} key=${id} id=${id} texto=${texto?.(i)} aoTocar=${() => ir(`exercicio/${id}`)} />`)}</ul>`;

const gruposDoFoco = (focos) => focos.flatMap((f) => FOCOS[f]?.grupos ?? []);

function CartaoDivisao({ estado, plano }) {
  const [lembrete, setLembrete] = useState(false);
  const { perfil } = estado;
  const c = ciclo(perfil, hojeLocal());
  return html`<section class="cartao"><p class="apoio pequeno">Destaque</p><h2 class="destaque-nome">${nomeDoFoco(perfil.focos)}</h2>
    ${c && html`<div class="linha-titulo prazo"><span class="apoio pequeno">${c.acabou ? 'Prazo terminado' : `Semana ${c.semana} de ${c.total}`}</span></div><${Barra} valor=${c.semana} total=${c.total} rotulo="Andamento do prazo" />`}
    <${Semana} estado=${estado} plano=${plano} />
    ${perfil.agenda ? html`<button class="botao claro" onClick=${() => setLembrete(true)}>Criar lembrete no celular</button>`
      : html`<button class="botao claro" onClick=${() => ir('perguntas/dias')}>Marcar dias e hora</button>`}
    <button class="botao texto" onClick=${() => ir('perguntas/foco')}>Mudar destaque, dias ou prazo</button>
    ${lembrete && html`<${FolhaLembrete} agenda=${perfil.agenda} aoFechar=${() => setLembrete(false)} />`}</section>`;
}

/** Quanto cada músculo trabalha na semana. O destaque vem primeiro. */
function CartaoSeries({ perfil, plano }) {
  const destaque = gruposDoFoco(perfil.focos);
  const linhas = Object.entries(seriesPorMusculo(perfil, plano)).filter(([, s]) => s.total > 0)
    .sort(([a, x], [b, y]) => destaque.includes(b) - destaque.includes(a) || y.total - x.total);
  const maior = Math.max(...linhas.map(([, s]) => s.total));
  const redondo = (n) => numero(Math.round(n * 2) / 2);
  return html`<section class="cartao biblioteca series"><details><summary><b>Séries por músculo na semana</b></summary>
    <p class="apoio pequeno">Uma série vale inteira para o músculo principal e metade para o que ajuda. Nos estudos, 4 por semana já fazem crescer, e mais séries rendem um pouco mais, cada vez menos.</p>
    <ul class="musculos">${linhas.map(([g, s]) => html`<li key=${g} class=${destaque.includes(g) ? 'foco' : ''}><span>${NOME_GRUPO[g].split(' (')[0]}</span><i style=${{ '--parte': `${(s.total / maior) * 100}%` }} /><b>${redondo(s.total)}</b></li>`)}</ul></details></section>`;
}

const CartaoSeios = () => html`<section class="cartao"><h2>Por que o treino é do corpo todo</h2>
  <p class="apoio" style="margin-top:6px">Não existe exercício que diminua os seios. Eles podem diminuir quando a pessoa emagrece no corpo todo, e isso varia muito. O que ajuda: estes treinos, a meta da aba Comida e caminhar mais, chegando a uns 30 a 50 minutos em 5 dias da semana.</p></section>`;

export function Plano() {
  const { estado } = usarLoja();
  const plano = planoCompleto(estado, FICHAS, hojeLocal());
  const proximo = estado.emAndamento?.treino ?? proximoTreino(estado.perfil, estado.sessoes);
  const destaque = gruposDoFoco(estado.perfil.focos);
  const texto = (item) => `${resumoDoItem(item)}${destaque.includes(item.grupo) ? ', no seu destaque' : ''}`;
  return html`<main class="tela"><h1 class="titulo-aba">Seu plano</h1>
    <${CartaoDivisao} estado=${estado} plano=${plano} />
    ${estado.perfil.focos.includes('seios') && html`<${CartaoSeios} />`}
    <${CartaoSeries} perfil=${estado.perfil} plano=${plano} />
    <h2 class="titulo-parte">Seus treinos</h2>
    <p class="apoio">Toque num exercício para ver como faz ou trocar de aparelho.</p>
    ${plano.map(({ treino, itens }) => html`<section key=${treino} class="cartao"><div class="linha-titulo"><h2>${NOME_TREINO[treino]}</h2>${treino === proximo && html`<b class="marca">O próximo</b>`}</div>
      <p class="apoio pequeno">${musculosDoDia(itens)}</p>
      <${Lista} ids=${itens.map((i) => i.id)} texto=${(i) => texto(itens[i])} /><${AvisoDePoucos} itens=${itens} /></section>`)}
    <h2 class="titulo-parte">Todos os aparelhos e exercícios</h2>
    <p class="apoio">Viu um aparelho e não sabe para que serve? Procure pela parte do corpo.</p>
    <section class="cartao biblioteca">${BIBLIOTECA.map(([nome, ids]) => html`<details key=${nome} open=${abertos.has(nome)} onToggle=${(e) => abertos[e.target.open ? 'add' : 'delete'](nome)}>
      <summary><b>${nome}</b><span>${plural(ids.length, 'opção', 'opções')}</span></summary><${Lista} ids=${ids} /></details>`)}</section></main>`;
}
