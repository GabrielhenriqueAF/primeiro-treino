import { html, useEffect, useRef, useState } from '../lib/preact-htm.js';
import { noApk, telaAcesa } from '../android.js';
import { esteAparelho, instalar, temConvite } from '../aparelho.js';
import { FICHAS } from '../dados/exercicios.js';
import { mudar, mudarTreino, usarLoja } from '../loja.js';
import { VETOS, cuidados } from '../regras/catalogo.js';
import { nomeDoTreino } from '../regras/plano.js';
import { lerPeso, metaDeHoje, pesoSugerido } from '../regras/evolucao.js';
import { proximaData, resumoSemana } from '../regras/frequencia.js';
import { temEvolucao } from '../regras/historico.js';
import { avaliarSeguranca } from '../regras/seguranca.js';
import * as sessao from '../regras/sessao.js';
import { AVISO_MENOR, SERIE_E_REPETICAO, aquecimentoEm, dataPorExtenso, dicaDoDia, listaDeIncomodos, numero, plural, sensacoes } from '../textos.js';
import { Animacao, Barra, Folha, Icone, Titulo, ir, irNoLugar } from './comum.js';
import { Explicacao } from './ficha.js';
import { Trocar } from './trocar.js';

const vibrar = () => navigator.vibrate?.([200, 100, 200]);

/** Redesenha a tela 4 vezes por segundo enquanto houver contagem. A conta usa o relógio, então não atrasa. */
function useAgora(ligado) {
  const [, tique] = useState(0);
  useEffect(() => {
    if (!ligado) return;
    const t = setInterval(() => tique((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [ligado]);
  return new Date();
}

/** Não deixa a tela do celular apagar durante o treino. */
function useTelaAcesa() {
  useEffect(() => {
    if (noApk()) {
      telaAcesa(true);
      return () => telaAcesa(false);
    }
    let trava;
    let saiu = false;
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        trava = await navigator.wakeLock?.request('screen');
        if (saiu) trava?.release();
      } catch { /* o celular pode recusar, por exemplo com pouca bateria */ }
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => { saiu = true; trava?.release(); document.removeEventListener('visibilitychange', pedir); };
  }, []);
}

function terminar() {
  const antes = mudar((e) => e).sessoes.length;
  const depois = mudar((e) => sessao.encerrar(e, new Date())).sessoes.length;
  irNoLugar(depois > antes ? 'fim' : 'hoje');
}

function Topo({ emAndamento, aoSair }) {
  const { itens, passo } = emAndamento;
  return html`<header class="guiado-topo">
    <button class="icone-botao" aria-label="Sair do treino" onClick=${aoSair}><${Icone} nome="fechar" /></button>
    <div class="passos" aria-hidden="true">${itens.map((i, n) => html`<i key=${i.id} class=${n < passo ? 'feito' : n === passo ? 'atual' : ''} />`)}</div>
    <span class="contagem">${passo < 0 ? '' : html`<span class="so-leitor">Exercício </span>${Math.min(passo + 1, itens.length)}/${itens.length}`}</span>
  </header>`;
}

function Aquecimento({ local, retorno, menor, novato, comPeso }) {
  return html`<${Animacao} id="walking" nome="Caminhada" />
    <div class="guiado-corpo"><${Titulo}>Aqueça por 5 minutos<//>
      <p class="apoio">${aquecimentoEm(local)}</p>
      ${retorno && html`<p class="aviso">Faz mais de duas semanas desde o último treino. Hoje são menos séries, para você voltar com calma.</p>`}
      ${menor && html`<p class="aviso">${AVISO_MENOR}</p>`}
      <p class="dica">Depois, antes de valer, ${comPeso ? 'faça umas 10 repetições bem leves do primeiro exercício.' : 'faça umas 10 flexões na parede e uns 10 agachamentos rasos, sem pressa.'} É o que melhor prepara o corpo para fazer força.</p>
      ${novato && html`<p class="dica">${SERIE_E_REPETICAO}</p>`}</div>
    <footer class="guiado-pe"><button class="botao" onClick=${() => mudarTreino(sessao.comecarExercicios)}>Já aqueci</button></footer>`;
}

function Contagem({ segundos, lado, aoAcabar }) {
  const [inicio] = useState(Date.now);
  const passou = Math.floor((useAgora(true) - inicio) / 1000);
  const resta = Math.max(0, segundos - passou);
  const avisou = useRef(false);
  useEffect(() => {
    if (resta || avisou.current) return;
    avisou.current = true;
    vibrar();
    aoAcabar(segundos);
  }, [resta]);
  return html`<div class="descanso"><p class="serie-de">Segure a posição${lado && `, ${lado}`}</p>
    <p class="relogio" role="timer">${resta}</p><p class="apoio">segundos</p>
    <${Barra} valor=${passou} total=${segundos} rotulo="Tempo na posição" />
    <button class="botao claro" onClick=${() => aoAcabar(passou)}>Parei antes</button></div>`;
}

function Serie({ estado, item, aoAbrir }) {
  const ficha = FICHAS[item.id];
  const progresso = estado.progresso[item.id];
  const { retorno, local } = estado.emAndamento;
  const pesoInicial = pesoSugerido(item, progresso, retorno);
  const [texto, setTexto] = useState(pesoInicial == null ? '' : numero(pesoInicial));
  const [reps, setReps] = useState(null);
  const [erro, setErro] = useState(false);
  const [contando, setContando] = useState(false);
  const [umLado, setUmLado] = useState(null); // segundos do primeiro lado, nos exercícios feitos um lado por vez
  const incomodos = sessao.incomodosDeAgora(estado);
  const vetam = incomodos.filter((i) => VETOS[i].includes(item.id));

  const peso = lerPeso(texto);
  const meta = metaDeHoje(ficha, item, progresso, peso, retorno);
  const feitas = reps ?? meta;
  const porTempo = item.tipo === 'tempo';
  const registrar = (n) => mudarTreino((e) => sessao.registrarSerie(e, { reps: n, peso }, new Date()));
  const fiz = () => {
    if (item.tipo === 'peso' && texto.trim() && peso === null) return setErro(true);
    registrar(feitas);
  };

  const segurou = (s) => {
    if (s > 0 && ficha.lado && umLado === null) setUmLado(s);
    else if (s > 0) return registrar(Math.min(s, umLado ?? s));
    setContando(false);
  };
  if (contando) return html`<${Contagem} segundos=${item.meta} lado=${ficha.lado && (umLado === null ? 'primeiro lado' : 'outro lado')} aoAcabar=${segurou} />`;
  return html`<${Animacao} id=${item.id} nome=${ficha.nome} />
    <div class="guiado-corpo"><${Titulo}>${ficha.nome}<//>
      <p class="apoio">${ficha.achar}</p>
      <div class="meta">
        ${porTempo ? html`<i />` : html`<button class="redondo" aria-label="Uma repetição a menos" onClick=${() => setReps(Math.max(1, feitas - 1))}>−</button>`}
        <div aria-live="polite"><span class="serie-de">Série ${item.series.length + 1} de ${item.previstas}</span>
          <strong>${porTempo ? item.meta : feitas}</strong>
          <span>${porTempo ? 'segundos' : 'repetições'}${ficha.lado ? ' de cada lado' : ''}</span></div>
        ${porTempo ? html`<i />` : html`<button class="redondo" aria-label="Uma repetição a mais" onClick=${() => setReps(Math.min(99, feitas + 1))}>+</button>`}
      </div>
      ${item.tipo === 'peso' && html`<label class="linha-peso"><span><b>${item.ajuda ? 'Ajuda usada' : 'Peso usado'}</b></span>
        <span class=${`campo-peso ${erro ? 'erro' : ''}`}><input inputmode="decimal" autocomplete="off" placeholder="0" maxlength="6" value=${texto}
          aria-invalid=${erro} onInput=${(e) => { setTexto(e.target.value); setErro(false); }} />kg</span></label>
        ${erro && html`<p class="aviso" role="alert">Escreva só o número, como 12,5. Se não souber, deixe em branco.</p>`}`}
      ${vetam.length > 0 && html`<p class="aviso">Por causa ${listaDeIncomodos(vetam)}, este exercício vai sair do seu plano. Troque ou pule hoje.</p>`}
      ${cuidados(incomodos, item.id).map((c) => html`<p key=${c} class="aviso">${c}</p>`)}
      <p class="dica" aria-live="polite">${umLado === null ? dicaDoDia(item, progresso, retorno) : 'Um lado feito. Troque de lado e comece quando estiver pronto.'}</p></div>
    <footer class="guiado-pe">
      <button class="botao" onClick=${porTempo ? () => setContando(true) : fiz}>${!porTempo ? 'Fiz a série' : umLado === null ? `Começar os ${item.meta} segundos` : 'Começar o outro lado'}</button>
      <div class="secundarios"><button onClick=${() => aoAbrir('como')}>Como fazer</button>
        <button onClick=${() => aoAbrir('trocar')}>${local === 'A' && item.tipo === 'peso' ? 'Trocar aparelho' : 'Trocar exercício'}</button>
        <button onClick=${() => aoAbrir('dor', item.id)}>Senti dor</button></div></footer>`;
}

function ComoFoi({ item, aoOferecer, aoAbrir }) {
  const escolher = (s) => {
    let oferta;
    mudarTreino((e) => { const r = sessao.avaliar(e, s, FICHAS); oferta = r.oferecerDegrau; return r.estado; });
    if (oferta) aoOferecer({ ...oferta, id: item.id, series: item.previstas });
  };
  return html`<${Animacao} id=${item.id} nome=${FICHAS[item.id].nome} />
    <div class="guiado-corpo"><${Titulo}>Como foi?<//>
      <p class="apoio">Sua resposta ajusta o próximo treino.</p>
      <div class="escolhas">${sensacoes(item.tipo).map(([s, nome, texto]) => html`<button key=${s} class="botao claro" onClick=${() => escolher(s)}>${nome}<small>${texto}</small></button>`)}</div>
      <button class="botao texto" onClick=${() => aoAbrir('dor', item.id)}>Senti dor</button></div>`;
}

function Descanso({ descanso, item, aoPular, aoSentirDor }) {
  const { restam, total } = descanso;
  const minutos = `${Math.floor(restam / 60)}:${String(restam % 60).padStart(2, '0')}`;
  const nova = !item.series.length;
  return html`<div class="descanso"><${Titulo}>Descanse<//>
    <p class="relogio" role="timer">${minutos}</p>
    <${Barra} valor=${total - restam} total=${total} rotulo="Descanso" />
    <p class="apoio">${nova ? 'A seguir' : `Depois, série ${item.series.length + 1} de ${item.previstas}`}</p>
    <h2>${FICHAS[item.id].nome}</h2>
    ${nova && html`<p class="apoio">${FICHAS[item.id].achar}</p>`}
    <button class="botao claro" onClick=${aoPular}>Pular descanso</button>
    <button class="botao texto" onClick=${aoSentirDor}>Senti dor</button></div>`;
}

function Folhas({ estado, aberta, idDaDor, item, oferta, fechar }) {
  const agir = (fn) => () => { mudarTreino(fn); fechar(); };
  if (oferta) {
    const nova = FICHAS[oferta.para];
    return html`<${Folha} titulo="Que tal uma versão mais difícil?" aoFechar=${fechar}>
      <p>Você cumpriu a meta máxima deste exercício. O próximo passo é: <b>${nova.nome}</b>.</p><${Animacao} id=${oferta.para} nome=${nova.nome} />
      <div class="escolhas"><button class="botao" onClick=${agir((e) => sessao.mudarDegrau(e, oferta.escada, 1))}>Usar no próximo treino</button>
        <button class="botao claro" onClick=${agir((e) => sessao.recusarDegrau(e, oferta.id, oferta.series))}>Continuar na versão atual</button></div><//>`;
  }
  if (aberta === 'sair')
    return html`<${Folha} titulo="Sair do treino?" aoFechar=${fechar}><p>O que você já fez está salvo.</p>
      <div class="escolhas"><button class="botao" onClick=${fechar}>Voltar ao treino</button>
        <button class="botao claro" onClick=${() => irNoLugar('hoje')}>Pausar e continuar depois</button>
        <button class="botao claro" onClick=${terminar}>Terminar por hoje</button></div><//>`;
  if (!item) return null;
  if (aberta === 'como')
    return html`<${Folha} titulo=${FICHAS[item.id].nome} aoFechar=${fechar}><${Explicacao} id=${item.id} /><section class="bloco"><h2>Série e repetição</h2><p>${SERIE_E_REPETICAO}</p></section><div class="escolhas"><button class="botao" onClick=${fechar}>Entendi</button></div><//>`;
  if (aberta === 'dor')
    return html`<${Folha} titulo="Pare este exercício" aoFechar=${fechar}>
      <p>Músculo ardendo ou cansado é normal. Dor aguda, ou dor na articulação, não é.</p>
      <p class="aviso"><b>Dor no peito, falta de ar forte ou desmaio?</b> Pare tudo e ligue <a href="tel:192">192 (SAMU)</a>.</p>
      <p style="margin-top:14px"><b>${FICHAS[idDaDor].nome}</b> sai do seu treino e só volta se você liberar em Ajustes.</p>
      <div class="escolhas"><button class="botao" onClick=${agir((e) => sessao.sentiDor(e, idDaDor))}>Tirar este exercício</button>
        <button class="botao claro" onClick=${fechar}>Era só cansaço</button></div><//>`;
  if (aberta === 'trocar')
    return html`<${Trocar} opcoes=${sessao.opcoesDeTroca(estado)} atual=${item.id} academia=${estado.emAndamento.local === 'A'} aoFechar=${fechar}
      aoEscolher=${(id, sempre) => agir((e) => sessao.trocarExercicio(e, FICHAS, id, sempre))()} aoPular=${agir(sessao.pularExercicio)} />`;
  return null;
}

export function TreinoGuiado() {
  const { estado } = usarLoja();
  const { emAndamento } = estado;
  const [aberta, setAberta] = useState(null);
  const [idDaDor, setIdDaDor] = useState(null);
  const [oferta, setOferta] = useState(null);
  const [pulado, setPulado] = useState(null);
  const passo = emAndamento?.passo ?? -1;
  const item = emAndamento?.itens[passo];
  const falta = item && item.series.length < item.previstas;
  const descanso = falta ? sessao.descansoAtual(emAndamento, new Date()) : null;
  const descansando = !!descanso && descanso.em !== pulado;
  useAgora(descansando);
  useTelaAcesa();

  const antes = useRef(false);
  useEffect(() => {
    if (antes.current && !descansando && descanso === null && falta) vibrar();
    antes.current = descansando;
  }, [descansando]);
  const { podeTreinar, avisoMenor } = avaliarSeguranca(estado.perfil);
  const aqui = !!emAndamento && podeTreinar;
  useEffect(() => { if (!aqui && location.hash === '#sessao') irNoLugar('hoje'); }, [aqui]);
  const acabou = aqui && passo >= emAndamento.itens.length && !oferta;
  useEffect(() => { if (acabou) terminar(); }, [acabou]);

  if (!aqui) return null;
  // Guarda de qual exercício é a dor: o descanso pode acabar com o aviso aberto.
  const abrir = (qual, id) => { setIdDaDor(id ?? null); setAberta(qual); };
  const fechar = () => { setAberta(null); setOferta(null); };

  return html`<main class="guiado"><${Topo} emAndamento=${emAndamento} aoSair=${() => setAberta('sair')} />
    ${passo < 0 && html`<${Aquecimento} local=${emAndamento.local} retorno=${emAndamento.retorno} menor=${avisoMenor} novato=${estado.sessoes.length < 3} comPeso=${emAndamento.itens[0]?.tipo === 'peso'} />`}
    ${item && !falta && html`<${ComoFoi} key=${`c${item.id}`} item=${item} aoOferecer=${setOferta} aoAbrir=${abrir} />`}
    ${falta && descansando && html`<${Descanso} key=${descanso.em} descanso=${descanso} item=${item} aoPular=${() => setPulado(descanso.em)} aoSentirDor=${() => abrir('dor', sessao.ultimoFeito(emAndamento).id)} />`}
    ${falta && !descansando && html`<${Serie} key=${item.id + item.series.length} estado=${estado} item=${item} aoAbrir=${abrir} />`}
    <${Folhas} estado=${estado} aberta=${aberta} idDaDor=${idDaDor} item=${item} oferta=${oferta} fechar=${fechar} />
  </main>`;
}

function ConviteParaInstalar() {
  const [some, setSome] = useState(!temConvite() || esteAparelho().instalado);
  if (some) return null;
  return html`<section class="cartao"><h2>Deixe o app na tela inicial</h2><p class="apoio" style="margin-top:6px">Fica mais rápido abrir na academia, mesmo sem internet.</p>
    <button class="botao claro" onClick=${() => { instalar(); setSome(true); }}>Colocar na tela inicial</button></section>`;
}

export function FimDoTreino() {
  const { estado } = usarLoja();
  const { perfil, sessoes, checkins } = estado;
  const ultima = sessoes.at(-1);
  useEffect(() => { if (!ultima) irNoLugar('hoje'); }, []);
  if (!ultima) return null;
  const series = ultima.itens.reduce((t, i) => t + i.series.length, 0);
  const exercicios = ultima.itens.filter((i) => i.series.length).length;
  const minutos = Math.max(1, Math.round((ultima.fim - ultima.inicio) / 60000));
  const { feitos, meta } = resumoSemana(checkins, ultima.data, perfil.dias);
  const inteira = ultima.status === 'concluida';
  return html`<main class="tela"><section class="cartao"><${Titulo}>${inteira ? 'Treino feito!' : 'Treino encerrado'}<//>
      <p class="apoio">${inteira ? `${plural(feitos, 'treino', 'treinos')} nesta semana, de uma meta de ${meta}.` : `Você foi, e isso conta. Como faltou mais da metade, o “${nomeDoTreino(perfil, ultima.treino)}” volta na próxima vez.`}</p>
      <ul class="numeros"><li><b>${exercicios}</b> ${exercicios === 1 ? 'exercício' : 'exercícios'}</li><li><b>${series}</b> ${series === 1 ? 'série' : 'séries'}</li><li><b>${minutos}</b> min</li></ul>
      ${temEvolucao(sessoes) && html`<button class="botao claro" onClick=${() => ir('evolucao')}>Ver minha evolução</button>`}</section>
    ${inteira && perfil.objetivo !== 'musculo' && html`<section class="cartao"><h2>Ainda com energia?</h2><p class="apoio" style="margin-top:6px">Se quiser, caminhe ou pedale de 10 a 15 minutos. É opcional.</p></section>`}
    <section class="cartao"><h2>Próximo treino</h2>
      ${inteira && html`<p class="data-proxima">${dataPorExtenso(proximaData(perfil, ultima.data, ultima))}</p>`}
      <p class="apoio" style="margin-top:6px">Dormir bem e comer proteína ajudam o músculo a se recuperar.</p>
      <button class="botao" style="margin-top:18px" onClick=${() => irNoLugar('hoje')}>Voltar ao início</button></section>
    <${ConviteParaInstalar} /></main>`;
}
