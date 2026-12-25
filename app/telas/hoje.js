import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { useFotos } from '../fotos.js';
import { mudar, usarLoja } from '../loja.js';
import { somarDia } from '../regras/alimentos.js';
import { lembrarCopia } from '../regras/armazenamento.js';
import { semanaDoPlano } from '../regras/agenda.js';
import { ciclo, renovarCiclo } from '../regras/ciclo.js';
import { hojeLocal } from '../regras/datas.js';
import { motivoDoDescanso, proximaData, situacaoHoje } from '../regras/frequencia.js';
import { temEvolucao } from '../regras/historico.js';
import { calcularMetas } from '../regras/nutricao.js';
import { nomeDoTreino } from '../regras/plano.js';
import { avaliarSeguranca } from '../regras/seguranca.js';
import { iniciarSessao, preverTreino } from '../regras/sessao.js';
import { avisoForaDoDia, dataPorExtenso, nomeDoFoco, plural, resumoDoDia, tempoEstimado } from '../textos.js';
import { CartaoCalendario } from './calendario.js';
import { AvisoDePoucos, Barra, Icone, PerguntaDeSaude, ir } from './comum.js';
import { useCopia } from './copia.js';
import { Liberacao } from './perguntas.js';

const comecar = () => { mudar((e) => iniciarSessao(e, FICHAS, new Date())); ir('sessao'); };

const Fila = ({ itens }) => html`<ul class="fila" aria-label="Exercícios de hoje">
  ${itens.map((i) => html`<li key=${i.id}><img src=${`./midia/parado/${i.id}.webp`} alt=${FICHAS[i.id].nome} loading="lazy" /></li>`)}
</ul>`;

function CartaoTreino({ estado, hoje }) {
  const [mesmoAssim, setMesmoAssim] = useState(false);
  const situacao = situacaoHoje(estado, hoje);
  const { perfil, emAndamento } = estado;
  const ultima = estado.sessoes.findLast((s) => s.status === 'concluida');

  const { montaTreino, saudeAntiga, precisaLiberacao, motivoLiberacao } = avaliarSeguranca(perfil);
  if (!montaTreino)
    return html`<section class="cartao"><h1>Treine com um professor</h1><p class="apoio" style="margin-top:8px">Este app monta treinos a partir dos 14 anos. Antes disso, um professor ajusta cada exercício para o seu tamanho.</p></section>`;
  if (saudeAntiga) return html`<section class="cartao"><${PerguntaDeSaude} titulo="h1" /></section>`;
  if (precisaLiberacao)
    return html`<section class="cartao"><h1>Antes, fale com um médico</h1><${Liberacao} motivo=${motivoLiberacao} /></section>`;
  if (situacao === 'continuar') {
    const feitos = Math.max(0, emAndamento.passo);
    return html`<section class="cartao cartao-treino"><${Fila} itens=${emAndamento.itens} />
      <div class="texto-cartao"><h1>${nomeDoTreino(perfil, emAndamento.treino)}</h1>
        <p class="apoio">Em andamento: ${feitos} de ${plural(emAndamento.itens.length, 'exercício feito', 'exercícios feitos')}</p>
        <button class="botao" onClick=${() => ir('sessao')}>Continuar treino</button></div></section>`;
  }
  if (situacao === 'concluido')
    return html`<section class="cartao"><h1>Treino de hoje feito</h1>
      <p class="apoio">Agora descanse. O próximo é ${dataPorExtenso(proximaData(perfil, hoje, ultima))}.</p></section>`;
  if (situacao === 'descanso' && !mesmoAssim)
    return html`<section class="cartao"><h1>Dia de descanso</h1>
      <p class="apoio">${motivoDoDescanso(perfil)} É no descanso que os músculos se recuperam e ficam mais fortes. Volte ${dataPorExtenso(proximaData(perfil, ultima.data, ultima))}.</p>
      <button class="botao texto" onClick=${() => setMesmoAssim(true)}>Quero treinar mesmo assim</button></section>`;

  if (situacao === 'folga' && !mesmoAssim) {
    const [proximo] = semanaDoPlano(estado, hoje);
    return html`<section class="cartao"><h1>Hoje é seu dia livre</h1>
      <p class="apoio">O próximo é ${dataPorExtenso(proximo.data)}, às ${perfil.agenda.hora}: <b>${nomeDoTreino(perfil, proximo.treino)}</b>.</p>
      <button class="botao texto" onClick=${() => setMesmoAssim(true)}>Quero treinar hoje</button></section>`;
  }

  const { treino, itens } = preverTreino(estado, FICHAS, hoje);
  const nome = nomeDoTreino(perfil, treino);
  const fora = avisoForaDoDia(estado, hoje);
  return html`<section class="cartao cartao-treino"><${Fila} itens=${itens} />
    <div class="texto-cartao"><h1>${nome}</h1>
      ${situacao === 'treinar' && fora && html`<p class="apoio" style="margin-top:6px">${fora}</p>`}
      <p style="margin-top:6px">${resumoDoDia(nome, itens, FICHAS)}</p>
      <p class="apoio">${plural(itens.length, 'exercício', 'exercícios')}, uns ${tempoEstimado(itens)} minutos</p>
      <${AvisoDePoucos} itens=${itens} />
      ${itens.length > 0 && html`<button class="botao" onClick=${comecar}>${perfil.local === 'A' ? 'Cheguei na academia' : 'Vou treinar agora'}</button>`}</div></section>`;
}

/** Quando o prazo acaba, é hora de olhar o que mudou e decidir o próximo passo. */
function CartaoPrazo({ estado, hoje }) {
  const { perfil } = estado;
  const { fotos } = useFotos();
  const c = ciclo(perfil, hoje);
  if (!c?.acabou) return null;
  return html`<section class="cartao"><h2>Suas ${c.total} semanas terminaram</h2>
    <p class="apoio" style="margin-top:6px">Destaque até aqui: ${nomeDoFoco(perfil.focos).toLowerCase()}. Compare os pesos que você usa hoje com os do começo. Gostou do resultado? Siga igual. Quer outra parte? Mude o destaque.</p>
    ${temEvolucao(estado.sessoes) && html`<button class="botao claro" onClick=${() => ir('evolucao')}>Ver minha evolução</button>`}
    ${fotos.length > 0 && html`<button class="botao claro" onClick=${() => ir('fotos')}>Comparar as fotos</button>`}
    <button class="botao claro" onClick=${() => mudar((e) => ({ ...e, perfil: renovarCiclo(e.perfil, hoje) }))}>Mais ${c.total} semanas igual</button>
    <button class="botao texto" onClick=${() => ir('perguntas/foco')}>Mudar o destaque</button></section>`;
}

function CartaoComida({ estado, hoje }) {
  const metas = calcularMetas(estado.perfil);
  if (!metas.ok) return null;
  const { p } = somarDia(estado.diario[hoje]);
  const falta = Math.max(0, Math.round(metas.proteina - p));
  return html`<section class="cartao"><div class="linha-titulo"><h2>Proteína de hoje</h2><b>${Math.round(p)} de ${metas.proteina} g</b></div>
    <${Barra} valor=${p} total=${metas.proteina} rotulo="Proteína de hoje" />
    <p class="apoio">${falta ? `Faltam ${falta} g. É a proteína que constrói o músculo.` : 'Meta de proteína alcançada.'}</p></section>`;
}

export function Hoje() {
  const { estado } = usarLoja();
  const hoje = hojeLocal();
  const [pedirCopia, folhaCopia] = useCopia(estado);
  return html`<main class="tela">
    <header class="topo"><p class="apoio">${dataPorExtenso(hoje)}</p>
      <button class="icone-botao" aria-label="Ajustes" onClick=${() => ir('ajustes')}><${Icone} nome="ajustes" /></button></header>
    <${CartaoTreino} estado=${estado} hoje=${hoje} />
    <${CartaoPrazo} estado=${estado} hoje=${hoje} />
    <${CartaoCalendario} estado=${estado} hoje=${hoje} />
    <${CartaoComida} estado=${estado} hoje=${hoje} />
    ${lembrarCopia(estado, hoje) && html`<section class="cartao"><h2>Guarde uma cópia dos seus treinos</h2><p class="apoio" style="margin-top:6px">Eles ficam só neste celular. Leva um toque.</p>
      <button class="botao claro" onClick=${pedirCopia}>Salvar cópia</button></section>`}
    ${folhaCopia}
  </main>`;
}
