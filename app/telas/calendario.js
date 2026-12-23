import { html, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { mudar } from '../loja.js';
import { agendaVisivel, diaDaSemana } from '../regras/agenda.js';
import { diasDoMes, mudarMes, treinosDoDia, ultimoMes } from '../regras/calendario.js';
import { NOME_TREINO } from '../regras/catalogo.js';
import { segundaDaSemana } from '../regras/datas.js';
import { alternarPresenca, resumoSemana, semanasSeguidas } from '../regras/frequencia.js';
import { nomeDoTreino } from '../regras/plano.js';
import { avaliarSeguranca } from '../regras/seguranca.js';
import { planoCompleto } from '../regras/sessao.js';
import { dataPorExtenso, mesPorExtenso, plural, resumoDoDia, resumoFeito } from '../textos.js';
import { Icone, ir } from './comum.js';

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

const Feito = ({ treino, completo, minutos, feitos }) => html`<div class="treino-feito"><p><b>${NOME_TREINO[treino]}</b>${!completo && ', pela metade'}${minutos && html`<span>${minutos} min</span>`}</p>
  ${feitos.length > 0 && html`<ul>${feitos.filter((i) => FICHAS[i.id]).map((i) => html`<li key=${i.id}><span>${FICHAS[i.id].nome}</span><small>${resumoFeito(i)}</small></li>`)}</ul>`}</div>`;

/** O que aconteceu, ou vai acontecer, no dia tocado. */
function DiaAberto({ estado, dia, hoje }) {
  const { perfil } = estado;
  const treinos = treinosDoDia(estado, dia.data);
  const planejado = dia.treino && !dia.marcado && planoCompleto(estado, FICHAS, hoje).find((t) => t.treino === dia.treino);
  const vazio = !treinos.length && !dia.marcado && !planejado && !dia.fimDoPrazo;
  // Dia escolhido pela pessoa que ficou sem treino: o app pulou para não repetir o músculo.
  const descanso = dia.futuro && perfil.agenda?.dias.includes(diaDaSemana(dia.data));
  const alternar = () => mudar((e) => ({ ...e, checkins: alternarPresenca(e.checkins, dia.data, hoje) }));
  return html`<div class="dia-aberto"><h3>${dataPorExtenso(dia.data)}</h3>
    ${treinos.map((t, i) => html`<${Feito} key=${i} ...${t} />`)}
    ${!treinos.length && dia.marcado && html`<p>Você foi.</p>`}
    ${planejado && html`<p><b>${nomeDoTreino(perfil, dia.treino)}</b>, às ${perfil.agenda.hora}</p><p class="apoio">${resumoDoDia(nomeDoTreino(perfil, dia.treino), planejado.itens, FICHAS)}</p>`}
    ${dia.fimDoPrazo && html`<p>Último dia das suas ${perfil.prazo} semanas.</p>`}
    ${vazio && html`<p class="apoio">${descanso ? perfil.idade < 18 ? 'Descanso. Antes dos 18 anos, é um dia de folga entre os treinos.' : 'Descanso. O treino deste dia repetiria os músculos do anterior.' : dia.futuro ? 'Dia livre.' : dia.data === hoje && perfil.agenda ? 'Hoje não é um dia marcado.' : 'Sem treino neste dia.'}</p>`}
    ${dia.podeMudar && !treinos.length && html`<button class="botao claro" onClick=${alternar}>${dia.marcado ? 'Não fui neste dia' : 'Marcar que eu fui'}</button>`}</div>`;
}

const rotulo = (d, hoje, perfil) => [d.data === hoje && 'hoje', dataPorExtenso(d.data), d.marcado && 'você foi', d.treino && nomeDoTreino(perfil, d.treino), d.fimDoPrazo && 'fim do prazo'].filter(Boolean).join(', ');

export function CartaoCalendario({ estado, hoje }) {
  const { perfil, checkins } = estado;
  const mesAtual = hoje.slice(0, 7);
  const [mes, setMes] = useState(mesAtual);
  const [aberto, setAberto] = useState(null);
  const visto = agendaVisivel(estado);
  const { vazios, dias } = diasDoMes(mes, visto, hoje);
  const casas = [...Array(vazios).fill(null), ...dias];
  const semanas = Array.from({ length: Math.ceil(casas.length / 7) }, (_, i) => casas.slice(i * 7, i * 7 + 7));
  const { feitos, meta } = resumoSemana(checkins, hoje, perfil.dias);
  const seguidas = semanasSeguidas(checkins, hoje, meta);
  const irPara = (n) => { setMes(mudarMes(mes, n)); setAberto(null); };
  const diaAberto = dias.find((d) => d.data === aberto);
  const classe = (d) => [d.marcado && 'marcado', d.treino && 'planejado', d.data === hoje && 'hoje', d.fimDoPrazo && 'fim'].filter(Boolean).join(' ');

  return html`<section class="cartao" aria-label="Calendário">
    <div class="mes"><h2 aria-live="polite">${mesPorExtenso(mes)}</h2><span>
      <button class="icone-botao" aria-label="Mês anterior" onClick=${() => irPara(-1)}><${Icone} nome="voltar" /></button>
      <button class="icone-botao" aria-label="Próximo mês" disabled=${mes >= ultimoMes(visto.perfil, hoje)} onClick=${() => irPara(1)}><${Icone} nome="avancar" /></button></span></div>
    <div class="calendario" aria-hidden="true">${LETRAS.map((l, i) => html`<span key=${i}>${l}</span>`)}</div>
    ${semanas.map((s) => html`<div key=${s.find(Boolean).data} class=${`calendario ${segundaDaSemana(s.find(Boolean).data) === segundaDaSemana(hoje) ? 'atual' : ''}`}>
      ${s.map((d, i) => (d ? html`<button key=${d.data} class=${classe(d)} aria-label=${rotulo(d, hoje, perfil)} aria-pressed=${d.data === aberto}
        onClick=${() => setAberto(d.data === aberto ? null : d.data)}><i>${d.dia}</i></button>` : html`<span key=${i} />`))}</div>`)}
    <ul class="legenda"><li class="marcado"><i />Você foi</li>${visto.perfil.agenda && html`<li class="planejado"><i />Treino marcado</li>`}${dias.some((d) => d.fimDoPrazo) && html`<li class="fim"><i />Fim do prazo</li>`}</ul>
    <div aria-live="polite">${diaAberto ? html`<${DiaAberto} estado=${visto} dia=${diaAberto} hoje=${hoje} />` : html`<p class="apoio pequeno">Toque em um dia para ver o treino.</p>`}</div>
    <div class="linha-titulo da-semana"><span>Esta semana</span><b>${feitos} de ${meta}</b></div>
    ${seguidas > 0 && html`<p class="apoio">${plural(seguidas, 'semana seguida', 'semanas seguidas')} cumprindo a meta</p>`}
    ${avaliarSeguranca(perfil).podeTreinar && !perfil.agenda && html`<button class="botao texto" onClick=${() => ir('perguntas/dias')}>Marcar meus dias de treino</button>`}
  </section>`;
}
