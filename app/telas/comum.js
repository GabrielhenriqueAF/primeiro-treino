import { html, useEffect, useRef, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { avisoDePoucos } from '../textos.js';

export const ir = (rota) => { location.hash = rota; };
/** Troca de tela sem deixar a atual no histórico: o botão Voltar do celular não cai nela de novo. */
export const irNoLugar = (rota) => location.replace(`#${rota}`);

/** Uma linha que abre outra tela, e uma linha com um botão no canto. */
export const Linha = ({ nome, texto, aoTocar }) => html`<li><button onClick=${aoTocar}><span><b>${nome}</b>${texto && html`<small>${texto}</small>`}</span><${Icone} nome="avancar" /></button></li>`;
export const ComAcao = ({ nome, texto, acao, aoTocar }) => html`<li><div class="linha"><span><b>${nome}</b>${texto && html`<small>${texto}</small>`}</span>${acao && html`<button onClick=${aoTocar} aria-label=${`${acao}: ${nome}`}>${acao}</button>`}</div></li>`;

const DESENHOS = {
  hoje: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  treino: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  grupo: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 19c0-3 2.5-5 6-5s6 2 6 5M16 5.5a3 3 0 0 1 0 5M17.5 14.5c2.2.7 3.5 2.3 3.5 4.5',
  comida: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 3c-2 2-2.5 5-2.5 8H17v10',
  ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  fechar: 'M6 6l12 12M18 6 6 18',
  certo: 'M5 12.5 10 17l9-10',
  voltar: 'M15 5l-7 7 7 7',
  avancar: 'M9 5l7 7-7 7',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z',
};
export const Icone = ({ nome }) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${DESENHOS[nome]} /></svg>`;

/** Título que recebe o foco quando a tela muda, para o leitor de tela anunciar. `altura` é onde a tela deve abrir. */
export function Titulo({ altura = 0, children }) {
  const ref = useRef();
  useEffect(() => { scrollTo(0, altura); ref.current.focus({ preventScroll: true }); }, []);
  return html`<h1 ref=${ref} tabindex="-1">${children}</h1>`;
}

/** Campo de número grande, com a unidade ao lado. */
export function Campo({ rotulo, unidade, valor, aoMudar, erro, foco, tipo = 'decimal', tamanho = 7 }) {
  const ref = useRef();
  useEffect(() => { if (foco) ref.current.focus(); }, []);
  return html`<label class="campo"><span>${rotulo}</span><span class=${`caixa ${erro ? 'erro' : ''}`}>
      <input ref=${ref} inputmode=${tipo} autocomplete="off" maxlength=${tamanho} value=${valor} aria-invalid=${!!erro} onInput=${(e) => aoMudar(e.target.value)} />${unidade}</span>
    ${erro && html`<span class="erro-campo" role="alert">${erro}</span>`}</label>`;
}

/** Uma resposta só: tocar já avança. */
export const Escolha = ({ opcoes, valor, aoEscolher }) => html`<div class="opcoes">${opcoes.map(([v, nome, texto]) => html`
  <button key=${v} class="opcao" aria-pressed=${v === valor} onClick=${() => aoEscolher(v)}><b>${nome}</b>${texto && html`<small>${texto}</small>`}</button>`)}</div>`;

/** Avisa quando as restrições deixam o treino pequeno demais. */
export const AvisoDePoucos = ({ itens }) => { const texto = avisoDePoucos(itens.length); return texto && html`<p class="aviso">${texto}</p>`; };

/** Quem respondeu a lista de saúde antiga responde a nova uma vez, antes do próximo treino. */
export const PerguntaDeSaude = ({ titulo = 'h2' }) => html`<${titulo}>Antes, uma pergunta de saúde<//>
  <p class="apoio" style="margin-top:8px">A lista de saúde ganhou perguntas novas. Responda uma vez e o app segue com o seu plano. Seu histórico continua aqui.</p>
  <button class="botao" style="margin-top:18px" onClick=${() => ir('perguntas/saude')}>Responder agora</button>`;

/** Um exercício numa lista: imagem, nome e uma linha de apoio. */
export const LinhaExercicio = ({ id, texto, aoTocar }) => html`<li><button class="exercicio" onClick=${aoTocar}>
  <img src=${`./midia/parado/${id}.webp`} alt="" loading="lazy" /><span><b>${FICHAS[id].nome}</b><small>${texto ?? FICHAS[id].achar}</small></span></button></li>`;

const pedeMenosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Animação do exercício. Toca sempre, mesmo quando o aparelho pede menos movimento: ela é a aula, não um enfeite.
 * Quem pediu menos movimento ganha um botão para parar.
 */
export function Animacao({ id, nome }) {
  const [tocando, setTocando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [id]);
  const pasta = tocando && !falhou ? 'midia' : 'midia/parado';
  return html`<div class="animacao">
    <img key=${id + pasta} src=${`./${pasta}/${id}.webp`} alt=${`Como fazer: ${nome}`} onError=${() => setFalhou(true)} />
    ${pedeMenosMovimento() && html`<button onClick=${() => setTocando(!tocando)}>${tocando ? 'Parar' : 'Ver movimento'}</button>`}
  </div>`;
}

export const Barra = ({ valor, total, rotulo }) => {
  const pct = Math.min(100, Math.round((valor / total) * 100));
  return html`<div class="barra" role="progressbar" aria-label=${rotulo} aria-valuenow=${pct} aria-valuemin="0" aria-valuemax="100"><i style=${{ width: `${pct}%` }} /></div>`;
};

/** Painel que sobe da parte de baixo da tela. Fecha com Esc ou tocando fora. */
export function Folha({ titulo, aoFechar, children }) {
  const ref = useRef();
  const nome = useRef();
  useEffect(() => { ref.current.showModal(); nome.current.focus(); }, []);
  return html`<dialog ref=${ref} aria-label=${titulo} onCancel=${(e) => { e.preventDefault(); aoFechar(); }} onClick=${(e) => e.target === ref.current && aoFechar()}>
    <div class="folha"><h2 ref=${nome} tabindex="-1">${titulo}</h2>${children}</div>
  </dialog>`;
}
