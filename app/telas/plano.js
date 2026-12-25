import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { usarLoja } from '../loja.js';
import { ESCADAS, FOCOS, GRUPOS, NOME_GRUPO } from '../regras/catalogo.js';
import { ciclo } from '../regras/ciclo.js';
import { agendaVisivel } from '../regras/agenda.js';
import { hojeLocal } from '../regras/datas.js';
import { avaliarSeguranca } from '../regras/seguranca.js';
import { nomeDoTreino, proximoTreino, seriesPorMusculo } from '../regras/plano.js';
import { escadasDoPlano, planoCompleto } from '../regras/sessao.js';
import { nomeDoFoco, numero, plural, resumoDoDia, resumoDoItem } from '../textos.js';
import { AvisoDePoucos, Barra, LinhaExercicio, ir } from './comum.js';
import { CartaoEvolucao } from './evolucao.js';
import { CartaoFotos } from './fotos.js';
import { FolhaLembrete } from './lembrete.js';
import { Semana } from './semana.js';

const GRUPO_DA_ESCADA = { flexao: 'peito', agachamento: 'quad', quadril: 'gluteo', prancha: 'abdomen', puxar: 'costas' };
const NOME_DA_ESCADA = { flexao: 'Flexão', agachamento: 'Agachamento', quadril: 'Quadril', prancha: 'Prancha', puxar: 'Barra fixa' };
const idsDoGrupo = (g) => [...new Set([...GRUPOS[g].map((x) => x.id), ...Object.keys(ESCADAS).filter((e) => GRUPO_DA_ESCADA[e] === g).flatMap((e) => ESCADAS[e])])];
const BIBLIOTECA = [...Object.keys(GRUPOS).map((g) => [NOME_GRUPO[g], idsDoGrupo(g)]), ['Aquecimento', ['walking', 'rowing-machine']]];

// Lembra quais grupos estavam abertos quando a pessoa volta de uma explicação.
const abertos = new Set();

const Lista = ({ ids, texto }) => html`<ul class="exercicios">${ids.map((id, i) => html`<${LinhaExercicio} key=${id} id=${id} texto=${texto?.(i)} aoTocar=${() => ir(`exercicio/${id}`)} />`)}</ul>`;

const letrasDaSemana = (n) => ['A', 'B', 'C', 'D', 'E'].slice(0, n).join(', ');
const gruposDoFoco = (focos) => focos.flatMap((f) => FOCOS[f]?.grupos ?? []);

function CartaoDivisao({ estado, plano }) {
  const [lembrete, setLembrete] = useState(false);
  const { perfil } = estado;
  const { podeTreinar } = avaliarSeguranca(perfil);
  const c = ciclo(perfil, hojeLocal());
  return html`<section class="cartao"><p class="apoio pequeno">Destaque</p><h2 class="destaque-nome">${nomeDoFoco(perfil.focos)}</h2>
    ${c && html`<div class="linha-titulo prazo"><span class="apoio pequeno">${c.acabou ? 'Prazo terminado' : `Semana ${c.semana} de ${c.total}`}</span></div><${Barra} valor=${c.semana} total=${c.total} rotulo="Andamento do prazo" />`}
    <${Semana} estado=${agendaVisivel(estado)} plano=${plano} />
    ${!podeTreinar && html`<p class="apoio pequeno" style="margin-top:12px">Os dias e o lembrete aparecem aqui quando o treino estiver liberado. Veja como na aba Hoje.</p>`}
    <details class="explica"><summary>Como funciona a divisão em letras</summary>
      <p>Cada letra é um treino. Faça na ordem: ${letrasDaSemana(plano.length)}, e volte para o A. Faltou um dia? Faça a letra seguinte, sem pular nenhuma.</p>
      <p>No A, B, C mais comum das academias, cada músculo treina uma vez por semana. Aqui, os músculos grandes aparecem em pelo menos 2 dias. É o que as recomendações pedem para ganhar força.</p>
      <p>O que você quer desenvolver vem primeiro no treino e ganha mais séries. O abdômen é a exceção: fica no fim, porque ele firma o corpo nos outros exercícios. O resto do corpo continua, para não ficar para trás.</p></details>
    ${!podeTreinar ? null : perfil.agenda ? html`<button class="botao claro" onClick=${() => setLembrete(true)}>Criar lembrete no celular</button>`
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

/** Com o peso do corpo, evoluir é trocar de versão. Aqui a pessoa vê o caminho e onde está nele. */
function Progressoes({ estado }) {
  const escadas = escadasDoPlano(estado, FICHAS, hojeLocal()).filter((e) => e.ids.length > 1);
  if (escadas.length < 2) return null;
  const onde = (i, atual) => (i === atual ? 'Você está nesta' : i < atual ? 'Mais fácil' : i === atual + 1 ? 'A próxima' : 'Mais difícil');
  return html`<h2 class="titulo-parte">Suas progressões</h2>
    <p class="apoio">Sem pesos para aumentar, o treino fica mais difícil trocando a versão do exercício. O app oferece a próxima quando você chega à meta. Já consegue uma mais difícil? Toque nela.</p>
    <section class="cartao biblioteca">${escadas.map(({ escada, atual, ids }) => html`<details key=${escada} open=${abertos.has(escada)} onToggle=${(e) => abertos[e.target.open ? 'add' : 'delete'](escada)}>
      <summary><b>${NOME_DA_ESCADA[escada]}</b><span>${ids.indexOf(atual) + 1} de ${ids.length}</span></summary><${Lista} ids=${ids} texto=${(i) => onde(i, ids.indexOf(atual))} /></details>`)}</section>`;
}

const CartaoSeios = () => html`<section class="cartao"><h2>Por que o treino é do corpo todo</h2>
  <p class="apoio" style="margin-top:6px">Não existe exercício que diminua os seios. Eles podem diminuir quando a pessoa emagrece no corpo todo, e isso varia muito. O que ajuda: estes treinos, a meta da aba Comida e caminhar mais, chegando a 150 minutos por semana: uns 20 a 30 por dia.</p></section>`;

export function Plano() {
  const { estado } = usarLoja();
  const plano = planoCompleto(estado, FICHAS, hojeLocal());
  const proximo = avaliarSeguranca(estado.perfil).podeTreinar && (estado.emAndamento?.treino ?? proximoTreino(estado.perfil, estado.sessoes));
  const destaque = gruposDoFoco(estado.perfil.focos);
  const texto = (item) => `${resumoDoItem(item)}${destaque.includes(item.grupo) ? ', no seu destaque' : ''}`;
  return html`<main class="tela"><h1 class="titulo-aba">Seu plano</h1>
    <${CartaoDivisao} estado=${estado} plano=${plano} />
    ${estado.perfil.focos.includes('seios') && html`<${CartaoSeios} />`}
    <${CartaoSeries} perfil=${estado.perfil} plano=${plano} />
    <${CartaoEvolucao} sessoes=${estado.sessoes} />
    <${CartaoFotos} perfil=${estado.perfil} />
    <h2 class="titulo-parte">Seus treinos</h2>
    <p class="apoio">Toque num exercício para ver como faz ou ${estado.perfil.local === 'A' ? 'trocar de aparelho' : 'trocar por outro'}.</p>
    ${plano.map(({ treino, itens }) => html`<section key=${treino} class="cartao"><div class="linha-titulo"><h2>${nomeDoTreino(estado.perfil, treino)}</h2>${treino === proximo && html`<b class="marca">O próximo</b>`}</div>
      <p class="apoio pequeno">${resumoDoDia(nomeDoTreino(estado.perfil, treino), itens, FICHAS)}</p>
      <${Lista} ids=${itens.map((i) => i.id)} texto=${(i) => texto(itens[i])} /><${AvisoDePoucos} itens=${itens} /></section>`)}
    <${Progressoes} estado=${estado} />
    <h2 class="titulo-parte">Todos os aparelhos e exercícios</h2>
    <p class="apoio">Viu um aparelho e não sabe para que serve? Procure pela parte do corpo.</p>
    <section class="cartao biblioteca">${BIBLIOTECA.map(([nome, ids]) => html`<details key=${nome} open=${abertos.has(nome)} onToggle=${(e) => abertos[e.target.open ? 'add' : 'delete'](nome)}>
      <summary><b>${nome}</b><span>${plural(ids.length, 'opção', 'opções')}</span></summary><${Lista} ids=${ids} /></details>`)}</section></main>`;
}
