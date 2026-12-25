import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { mudar, usarLoja } from '../loja.js';
import { ESCADAS, VETOS, cuidados } from '../regras/catalogo.js';
import { prescrever } from '../regras/evolucao.js';
import { nomeDoTreino } from '../regras/plano.js';
import { hojeLocal } from '../regras/datas.js';
import { escadaNoPlano, opcoesNoPlano, planoCompleto, preferir, sentiDor, vagasQueAceitam } from '../regras/sessao.js';
import { listaDeIncomodos } from '../textos.js';
import { Animacao, Folha, Icone, LinhaExercicio, Titulo, ir } from './comum.js';
import { LinhaEvolucao } from './evolucao.js';
import { Explicacao } from './ficha.js';
import { Trocar } from './trocar.js';

const liberar = (id) => mudar((e) => ({ ...e, bloqueados: e.bloqueados.filter((x) => x !== id) }));

/** Onde este exercício está no plano e o que dá para mudar. */
function NoPlano({ estado, id }) {
  const [aberta, setAberta] = useState(false);
  const plano = planoCompleto(estado, FICHAS, hojeLocal());
  const onde = plano.filter(({ itens }) => itens.some((i) => i.id === id));
  const fechar = () => setAberta(false);
  // Trocar muda o plano; a tela volta para ele, onde a mudança aparece.
  const usar = (vaga, novo) => { mudar((e) => preferir(e, vaga, novo)); ir('treino'); };

  const escada = !onde.length && escadaNoPlano(estado, FICHAS, hojeLocal(), id);
  if (escada) {
    const degrau = estado.degraus[escada];
    const maisDificil = ESCADAS[escada].indexOf(id) > degrau;
    const { meta, tipo } = prescrever(FICHAS[id], undefined, 2);
    return html`<p class="apoio no-plano">É uma versão ${maisDificil ? 'mais difícil' : 'mais fácil'} de um exercício do seu plano: ${FICHAS[ESCADAS[escada][degrau]].nome}.</p>
      ${maisDificil && html`<p class="apoio pequeno">Escolha se você já consegue ${tipo === 'tempo' ? `ficar ${meta} segundos` : `fazer ${meta} repetições`} sem perder a posição.</p>`}
      <button class="botao claro" onClick=${() => usar(escada, id)}>Usar esta no meu plano</button>`;
  }

  if (!onde.length) {
    const vagas = vagasQueAceitam(estado, FICHAS, hojeLocal(), id);
    if (!vagas.length) return null;
    return html`<button class="botao claro" onClick=${() => setAberta(true)}>Usar no meu plano</button>
      ${aberta && html`<${Folha} titulo="No lugar de qual?" aoFechar=${fechar}><p class="apoio">Estes trabalham a mesma parte do corpo.</p>
        <ul class="exercicios">${vagas.map((v) => html`<${LinhaExercicio} key=${v.vaga} id=${v.id} aoTocar=${() => usar(v.vaga, id)} />`)}</ul>
        <div class="escolhas"><button class="botao claro" onClick=${fechar}>Cancelar</button></div><//>`}`;
  }

  const { itens } = onde[0];
  const item = itens.find((i) => i.id === id);
  const original = estado.preferidos[item.vaga] === id ? (ESCADAS[item.vaga]?.[estado.degraus[item.vaga]] ?? item.vaga) : null;
  const maisFacil = item.escada && ESCADAS[item.escada][ESCADAS[item.escada].indexOf(id) - 1];
  return html`<p class="apoio no-plano">No seu plano: ${onde.map((t) => nomeDoTreino(estado.perfil, t.treino)).join(' · ')}</p>
    <button class="botao claro" onClick=${() => setAberta(true)}>Trocar no meu plano</button>
    ${original && html`<button class="botao texto" onClick=${() => usar(item.vaga, null)}>Voltar para ${FICHAS[original].nome}</button>`}
    ${maisFacil && html`<button class="botao texto" onClick=${() => usar(item.vaga, maisFacil)}>Voltar para a versão mais fácil</button>`}
    <button class="botao texto" onClick=${() => mudar((e) => sentiDor(e, id))}>Senti dor neste exercício</button>
    ${aberta && html`<${Trocar} opcoes=${opcoesNoPlano(estado, itens, item)} atual=${id} academia=${estado.perfil.local === 'A'} aoFechar=${fechar} aoEscolher=${(novo) => usar(item.vaga, novo)} />`}`;
}

export function Exercicio({ id }) {
  const { estado } = usarLoja();
  const f = FICHAS[id];
  const { incomodos } = estado.perfil;
  const vetam = incomodos.filter((i) => VETOS[i].includes(id));
  const bloqueado = estado.bloqueados.includes(id);
  return html`<main class="guiado"><header class="guiado-topo"><button class="icone-botao" aria-label="Voltar" onClick=${() => ir('treino')}><${Icone} nome="voltar" /></button></header>
    <${Animacao} id=${id} nome=${f.nome} />
    <div class="guiado-corpo"><${Titulo}>${f.nome}<//><p class="apoio">${f.achar}</p>
      ${bloqueado && html`<div class="aviso"><p>Você marcou dor neste exercício, e ele saiu do seu treino.</p><button class="botao texto" onClick=${() => liberar(id)}>Já estou bem, pode voltar</button></div>`}
      ${vetam.length > 0 && html`<p class="aviso">Fica fora do seu treino por causa ${listaDeIncomodos(vetam)}. Só faça com um professor por perto.</p>`}
      ${cuidados(incomodos, id).map((c) => html`<p key=${c} class="aviso">${c}</p>`)}
      <${NoPlano} estado=${estado} id=${id} />
      <${LinhaEvolucao} sessoes=${estado.sessoes} id=${id} />
      <${Explicacao} id=${id} /></div></main>`;
}
