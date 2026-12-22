// As perguntas que montam a divisão da semana: o que desenvolver, quantos dias, quando e em quanto tempo.
import { html, useEffect, useRef, useState } from '../lib/preact-htm.js';
import { avisosDaAgenda, DIAS_DA_SEMANA, agendaServe, sugestaoDeDias } from '../regras/agenda.js';
import { FOCOS, focosDoLocal } from '../regras/catalogo.js';
import { divisoesPara, maxDias } from '../regras/respostas.js';
import { plural } from '../textos.js';
import { Escolha, Folha, Icone } from './comum.js';

const MAX_FOCOS = 3;
const igual = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** O que dá para esperar, dito antes de a pessoa escolher. */
const SobreSeios = ({ aoUsar, aoFechar }) => html`<${Folha} titulo="O que o treino consegue fazer" aoFechar=${aoFechar}><div class="texto-longo">
    <p>Nenhum exercício tira gordura de um lugar só. Isso já foi testado em 13 estudos, com mais de mil pessoas.</p>
    <p>O seio é feito de gordura e de glândula. Quando a pessoa emagrece no corpo todo, ele pode diminuir, mas quanto muda varia muito. Não dá para prometer.</p>
    <h3>O que o app vai montar</h3>
    <ul><li>Treino do corpo todo, sem deixar o peito de fora.</li><li>Seu objetivo passa a ser <b>perder gordura</b>, e a meta de comida acompanha.</li><li>Caminhadas, começando com o que der e chegando a 30 a 50 minutos em 5 dias da semana.</li></ul>
    <p class="aviso">O peso dos seios causa dor nas costas, no pescoço ou nos ombros? Converse com um médico. Existe tratamento para isso.</p></div>
  <div class="escolhas"><button class="botao" onClick=${aoUsar}>Montar este plano</button><button class="botao claro" onClick=${aoFechar}>Escolher outro</button></div><//>`;

function PorMusculo({ local, valores, aoContinuar, aoVoltar }) {
  const [marcados, setMarcados] = useState(valores.filter((f) => focosDoLocal(local).includes(f)));
  const alternar = (f) => setMarcados((m) => (m.includes(f) ? m.filter((x) => x !== f) : [...m, f]));
  return html`<p class="dica">Escolha até ${MAX_FOCOS}. Quanto mais partes, menos destaque cada uma ganha.</p>
    <div class="opcoes duas">${focosDoLocal(local).map((f) => html`<label key=${f} class="opcao marcar"><input type="checkbox" checked=${marcados.includes(f)} disabled=${marcados.length >= MAX_FOCOS && !marcados.includes(f)} onChange=${() => alternar(f)} /><b>${FOCOS[f].nome}</b></label>`)}</div>
    ${marcados.includes('abdomen') && html`<p class="aviso">Exercício de abdômen fortalece a barriga, mas não queima a gordura dela. A gordura diminui no corpo todo, com treino e alimentação.</p>`}
    <button class="botao" disabled=${!marcados.length} onClick=${() => aoContinuar(marcados)}>Continuar</button>
    <button class="botao texto" onClick=${aoVoltar}>Ver as divisões prontas</button>`;
}

export function Foco({ r, responder }) {
  const divisoes = divisoesPara(r);
  const atuais = r.focos ?? null;
  const pronta = atuais && divisoes.find((d) => igual(d.focos, atuais));
  const [porMusculo, setPorMusculo] = useState(!!atuais && !pronta);
  const [seios, setSeios] = useState(false);
  // Trocar de lista tira da tela o botão tocado: o foco volta ao título, para quem usa teclado ou leitor de tela.
  const abrindo = useRef(true);
  useEffect(() => {
    if (!abrindo.current) { scrollTo(0, 0); document.querySelector('h1').focus({ preventScroll: true }); }
    abrindo.current = false;
  }, [porMusculo]);
  const escolher = (id) => {
    if (id === 'musculo') return setPorMusculo(true);
    if (id === 'seios') return setSeios(true);
    responder({ focos: divisoes.find((d) => d.id === id).focos });
  };
  if (porMusculo) return html`<${PorMusculo} local=${r.local} valores=${atuais ?? []} aoContinuar=${(focos) => responder({ focos })} aoVoltar=${() => setPorMusculo(false)} />`;
  return html`<${Escolha} valor=${pronta?.id} aoEscolher=${escolher}
      opcoes=${[...divisoes.map((d) => [d.id, d.nome, d.texto]), ['musculo', 'Escolher músculo por músculo', `Até ${MAX_FOCOS} partes do corpo`]]} />
    ${r.local === 'N' && html`<p class="aviso">Só com o peso do corpo não há exercício suficiente para dar destaque a costas, peito, ombros e braços. Para isso, volte e escolha academia ou halteres.</p>`}
    <p class="apoio pequeno nota">Todas servem para qualquer pessoa. Nos estudos, homens e mulheres ganham músculo em proporção parecida. O resto do corpo continua no plano.</p>
    ${seios && html`<${SobreSeios} aoFechar=${() => setSeios(false)} aoUsar=${() => responder({ focos: ['seios'] })} />`}`;
}

const DIAS = [
  [2, '2 dias', 'O corpo todo em cada treino. Já dá resultado.'],
  [3, '3 dias', 'O mais indicado para começar'],
  [4, '4 dias', 'Parte de cima num dia, parte de baixo no outro'],
  [5, '5 dias', 'Cada dia com os seus músculos'],
];
const DIAS_SEM_PESO = { 3: 'O corpo todo, com um dia de descanso entre os treinos' };

export function Dias({ r, responder }) {
  const [cinco, setCinco] = useState(false);
  const maximo = maxDias(r);
  const opcoes = DIAS.filter(([n]) => n <= maximo).map(([n, nome, texto]) => [n, nome, (r.local === 'N' && DIAS_SEM_PESO[n]) || texto]);
  return html`<${Escolha} opcoes=${opcoes} valor=${r.dias} aoEscolher=${(dias) => (dias === 5 ? setCinco(true) : responder({ dias }))} />
    ${maximo === 3 && html`<p class="apoio pequeno nota">Sem aparelho nem halteres, treinar mais dias só repetiria os mesmos exercícios. Por isso o máximo aqui é 3.</p>`}
    ${maximo === 4 && html`<p class="apoio pequeno nota">Antes dos 18 anos, o app fica em até 4 dias. É uma cautela, para sobrar tempo de recuperar.</p>`}
    ${cinco && html`<${Folha} titulo="Antes de escolher 5 dias" aoFechar=${() => setCinco(false)}>
      <p>O que mais conta é o total de séries na semana, não o número de dias. Quando o total é igual, treinar mais vezes dá resultado parecido.</p>
      <ul class="lista-pontos"><li><b>Vale a pena</b> se você gosta de treinos divididos e consegue ir quase sempre.</li><li><b>Não vale</b> se você costuma faltar: com 5 dias, cada falta deixa uma parte do corpo para trás.</li><li>Dor forte, cansaço que não passa ou sono ruim são sinais para diminuir.</li></ul>
      <div class="escolhas"><button class="botao" onClick=${() => responder({ dias: 5 })}>Quero 5 dias</button><button class="botao claro" onClick=${() => setCinco(false)}>Escolher menos</button></div><//>`}`;
}

export function Quando({ r, responder }) {
  const salva = agendaServe(r.agenda) ? r.agenda : null;
  const [dias, setDias] = useState(salva?.dias.length === r.dias ? salva.dias : sugestaoDeDias(r.dias));
  const [hora, setHora] = useState(salva?.hora ?? '19:00');
  const agenda = { dias: [...dias].sort((a, b) => a - b), hora };
  const falta = r.dias - dias.length;
  const pronta = falta === 0 && agendaServe(agenda);
  const alternar = (n) => setDias((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]));
  const contagem = falta > 0 ? `Falta escolher ${plural(falta, 'dia', 'dias')}.` : falta < 0 ? `Seu plano é de ${r.dias} dias. Tire ${-falta}.` : `${r.dias} dias escolhidos.`;
  return html`<fieldset class="campo"><legend>Dias</legend><div class="semana-escolha">${DIAS_DA_SEMANA.map(({ n, curto, nome }) => html`
      <button type="button" key=${n} aria-pressed=${dias.includes(n)} aria-label=${nome} onClick=${() => alternar(n)}><i>${dias.includes(n) && html`<${Icone} nome="certo" />`}</i>${curto}</button>`)}</div>
      <p class=${falta ? 'erro-campo' : 'apoio pequeno'} role="status">${contagem}</p></fieldset>
    <label class="campo"><span>Hora</span><span class="caixa hora"><input type="time" value=${hora} onInput=${(e) => setHora(e.target.value)} /></span>
      ${!hora && html`<span class="erro-campo" role="alert">Escolha a hora para continuar.</span>`}</label>
    ${pronta && avisosDaAgenda({ ...r, focos: r.focos ?? [], incomodos: r.incomodos ?? [], agenda }).map((a) => html`<p key=${a} class="aviso">${a}</p>`)}
    <button class="botao" disabled=${!pronta} onClick=${() => responder({ agenda })}>Continuar</button>
    <button class="botao texto" onClick=${() => responder({ agenda: null })}>Prefiro não marcar dias</button>`;
}

const PRAZOS = [
  [8, '8 semanas', 'Para pegar o jeito e a rotina. A força costuma melhorar primeiro.'],
  [12, '12 semanas', 'Com esse tempo, os estudos já medem músculo novo'],
  [24, '24 semanas', 'Para uma mudança maior, com calma'],
  [null, 'Sem prazo', 'Treinar e ir vendo'],
];
export const Prazo = ({ r, responder }) => html`<${Escolha} opcoes=${PRAZOS} valor=${r.prazo} aoEscolher=${(prazo) => responder({ prazo })} />
  <p class="apoio pequeno nota">Escolher um prazo menor não faz o corpo mudar mais rápido. Cada pessoa responde num ritmo, e ir ao treino toda semana é o que mais conta.</p>`;
