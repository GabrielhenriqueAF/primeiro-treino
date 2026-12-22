import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { Animacao, Folha, LinhaExercicio } from './comum.js';

/**
 * Escolher outro aparelho para a mesma parte do corpo.
 * Sem `aoPular`, a troca é feita direto no plano e vale sempre.
 */
export function Trocar({ opcoes, atual, academia, aoEscolher, aoPular, aoFechar }) {
  const [vendo, setVendo] = useState(null);
  const { parecidos, outros } = opcoes;
  const nomeAtual = FICHAS[atual].nome;

  if (vendo) {
    const f = FICHAS[vendo];
    return html`<${Folha} key=${vendo} titulo=${f.nome} aoFechar=${aoFechar}>
      <p class="apoio">${f.achar}</p><${Animacao} id=${vendo} nome=${f.nome} />
      <div class="escolhas">
        ${aoPular && html`<button class="botao" onClick=${() => aoEscolher(vendo, false)}>Usar só hoje</button>`}
        <button class=${`botao ${aoPular ? 'claro' : ''}`} onClick=${() => aoEscolher(vendo, true)}>${aoPular ? 'Usar sempre' : 'Usar no meu plano'}</button>
        <button class="botao texto" onClick=${() => setVendo(null)}>Ver os outros</button></div>
      <p class="apoio pequeno">${aoPular ? `"Usar sempre" serve para quando a academia não tem o outro. ` : ''}Este entra no lugar de ${nomeAtual}. Dá para desfazer na aba Treino.</p><//>`;
  }

  const nenhum = !parecidos.length && !outros.length;
  const lista = (ids) => html`<ul class="exercicios">${ids.map((id) => html`<${LinhaExercicio} key=${id} id=${id} aoTocar=${() => setVendo(id)} />`)}</ul>`;
  return html`<${Folha} key="lista" titulo=${nenhum ? 'Não há outro parecido' : academia ? 'Qual destes tem aí?' : 'Qual você prefere?'} aoFechar=${aoFechar}>
    <p class="apoio">${nenhum ? 'Os exercícios parecidos já estão no seu treino.' : 'Todos trabalham a mesma parte do corpo. Toque em um para ver o movimento.'}</p>
    ${parecidos.length > 0 && html`<h3>Movimento parecido</h3>${lista(parecidos)}`}
    ${outros.length > 0 && html`<h3>${parecidos.length ? 'Outros para a mesma parte do corpo' : 'Para a mesma parte do corpo'}</h3>${lista(outros)}`}
    <div class="escolhas"><button class="botao claro" onClick=${aoFechar}>${aoPular ? 'Continuar com o atual' : 'Voltar'}</button>
      ${aoPular && html`<button class="botao texto" onClick=${aoPular}>Pular este exercício hoje</button>`}</div><//>`;
}
