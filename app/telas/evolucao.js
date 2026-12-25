// A evolução em cada exercício: a lista de tudo o que a pessoa já fez e o gráfico de um exercício.
import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { usarLoja } from '../loja.js';
import { hojeLocal } from '../regras/datas.js';
import { escala, feitos, historico, lugares, maisPerto } from '../regras/historico.js';
import { NOME_DA_MEDIDA, dataCurta, detalheDoDia, evolucaoCurta, fraseDaEvolucao, numero, valorDaMedida } from '../textos.js';
import { Icone, Linha, LinhaExercicio, Titulo, ir } from './comum.js';

const quando = (data) => (data === hojeLocal() ? 'Hoje' : dataCurta(data));
/** O número e o "kg" ficam sempre na mesma linha. */
const semQuebrarKg = (frase) => frase.replaceAll(' kg', '\u00a0kg');
/** Com muitos treinos, uma bolinha em cada um viraria um borrão: fica só a linha e o treino escolhido. */
const MAXIMO_DE_BOLINHAS = 16;

/** Exercícios que saíram do app continuam guardados, mas não têm mais tela. */
const conhecidos = (sessoes) => feitos(sessoes).filter((id) => Object.hasOwn(FICHAS, id));

function Grafico({ medida, pontos, escolhido, aoEscolher }) {
  const marcas = escala(pontos.map((p) => p.valor));
  const onde = lugares(pontos, marcas);
  const fim = pontos.length - 1;
  const datas = [pontos[0].data, pontos[fim].data];
  const mesmoAno = datas[0].slice(0, 4) === datas[1].slice(0, 4);
  const tocar = (e) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    aoEscolher(maisPerto(onde, ((e.clientX - left) / width) * 100));
  };
  const teclar = (e) => {
    const para = { ArrowLeft: escolhido - 1, ArrowDown: escolhido - 1, ArrowRight: escolhido + 1, ArrowUp: escolhido + 1, Home: 0, End: fim }[e.key];
    if (para === undefined) return;
    e.preventDefault();
    aoEscolher(Math.min(fim, Math.max(0, para)));
  };
  const { valor, data } = pontos[escolhido];
  return html`<div class="grafico" style=${{ '--rotulo': `${Math.max(...marcas.map((m) => String(m).length))}ch` }}>
    <div class="grafico-area" role="slider" tabindex="0" aria-label="Escolher um treino no gráfico" aria-valuemin="1" aria-valuemax=${fim + 1} aria-valuenow=${escolhido + 1}
      aria-valuetext=${`${valorDaMedida(valor, medida)}, ${quando(data)}`} onPointerDown=${tocar} onPointerMove=${tocar} onKeyDown=${teclar}>
      ${marcas.map((m, i) => html`<span key=${m} class="grafico-marca" style=${{ top: `${100 - (i / (marcas.length - 1)) * 100}%` }}>${m}</span>`)}
      <span class="grafico-fio" style=${{ left: `${onde[escolhido].x}%` }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points=${onde.map((p) => `${p.x},${p.y}`).join(' ')} /></svg>
      ${onde.map((p, i) => (i === escolhido || pontos.length <= MAXIMO_DE_BOLINHAS) && html`<i key=${i} class=${i === escolhido ? 'escolhido' : ''} style=${{ left: `${p.x}%`, top: `${p.y}%` }} />`)}
    </div>
    <p class="grafico-datas" aria-hidden="true">${datas.map((d) => html`<span key=${d}>${dataCurta(d).slice(0, mesmoAno ? 5 : 10)}</span>`)}</p></div>`;
}

function CartaoDoExercicio({ h }) {
  const { medida, faltaPeso, pontos, dias } = h;
  const [escolhido, setEscolhido] = useState(pontos.length - 1);
  const ponto = pontos[escolhido];
  return html`<section class="cartao evolucao"><p class="apoio pequeno">${NOME_DA_MEDIDA[medida]}</p>
    <p class="evolucao-numero">${valorDaMedida(ponto.valor, medida)}</p>
    <p class="apoio">${quando(ponto.data)} · ${detalheDoDia(ponto, medida)}</p>
    ${pontos.length > 1 && html`<${Grafico} medida=${medida} pontos=${pontos} escolhido=${escolhido} aoEscolher=${setEscolhido} />
      <p class="apoio pequeno grafico-ajuda">Toque no gráfico para ver cada treino.</p>`}
    <p class="dica">${semQuebrarKg(fraseDaEvolucao(h))}</p>
    ${faltaPeso && html`<p class="apoio pequeno nota">Para o gráfico mostrar os quilos, escreva o peso quando anotar cada série.</p>`}
    ${dias.length > 1 && html`<details class="explica"><summary>Todos os treinos (${dias.length})</summary>
      <ul class="evolucao-dias">${[...dias].reverse().map((d) => html`<li key=${d.data}><span>${quando(d.data)}</span><b>${d.valor === null ? 'Sem peso anotado' : valorDaMedida(d.valor, medida)}</b><small>${detalheDoDia(d, medida)}</small></li>`)}</ul></details>`}
  </section>`;
}

const Topo = ({ para }) => html`<header class="guiado-topo ajustes-topo"><button class="icone-botao" aria-label="Voltar" onClick=${() => ir(para)}><${Icone} nome="voltar" /></button></header>`;

function DeUmExercicio({ id, h, de }) {
  return html`<main class="tela"><${Topo} para=${de === 'exercicio' ? `exercicio/${id}` : 'evolucao'} />
    <${Titulo}>${FICHAS[id].nome}<//>
    <${CartaoDoExercicio} h=${h} />
    ${de !== 'exercicio' && html`<button class="botao texto" onClick=${() => ir(`exercicio/${id}`)}>Ver como faz este exercício</button>`}</main>`;
}

export function Evolucao({ id, de, altura }) {
  const { estado: { sessoes } } = usarLoja();
  const h = Object.hasOwn(FICHAS, id ?? '') && historico(sessoes, id);
  if (h) return html`<${DeUmExercicio} id=${id} h=${h} de=${de} />`;
  const ids = conhecidos(sessoes);
  return html`<main class="tela"><${Topo} para="treino" />
    <${Titulo} altura=${altura}>Sua evolução<//>
    <p class="apoio">${ids.length ? 'Os exercícios que você já fez, começando pelos mais recentes. Toque em um para ver o gráfico.' : 'Depois do primeiro treino, cada exercício que você fizer aparece aqui.'}</p>
    ${ids.length > 0 && html`<section class="cartao linhas-cartao"><ul class="exercicios">${ids.map((x) => [x, historico(sessoes, x)]).filter(([, y]) => y)
      .map(([x, y]) => html`<${LinhaExercicio} key=${x} id=${x} texto=${evolucaoCurta(y)} aoTocar=${() => ir(`evolucao/${x}`)} />`)}</ul></section>`}</main>`;
}

/** A entrada na aba Treino. Só aparece quando já existe algum treino guardado. */
export function CartaoEvolucao({ sessoes }) {
  if (!conhecidos(sessoes).length) return null;
  return html`<section class="cartao"><h2>Sua evolução</h2>
    <p class="apoio" style="margin-top:6px">O peso e as repetições de cada exercício, desde o seu primeiro treino.</p>
    <button class="botao claro" onClick=${() => ir('evolucao')}>Ver por exercício</button></section>`;
}

/** A linha que leva ao gráfico, dentro da explicação do exercício. */
export function LinhaEvolucao({ sessoes, id }) {
  const h = historico(sessoes, id);
  return h && html`<ul class="linhas linha-evolucao"><${Linha} nome="Sua evolução" texto=${evolucaoCurta(h)} aoTocar=${() => ir(`evolucao/${id}`)} /></ul>`;
}
