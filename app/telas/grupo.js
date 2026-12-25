import { html, useEffect, useState } from '../lib/preact-htm.js';
import { linkDoConvite, participacao } from '../grupo.js';
import { mudar, usarLoja } from '../loja.js';
import { treinosDoDia } from '../regras/calendario.js';
import { hojeLocal } from '../regras/datas.js';
import { alternarPresenca } from '../regras/frequencia.js';
import { LIMITES, diasParaEnviar, formatarCodigo, lerCodigo, lerNome, podeGrupo, ranking } from '../regras/grupo.js';
import { conviteParaMandar, plural, quemFoiHoje, textoDoErro } from '../textos.js';
import { Campo, ComAcao, Folha, Icone, Titulo, irNoLugar } from './comum.js';

const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** Um botão que fala com o servidor: trava enquanto espera e mostra o que deu errado. */
function usarPedido() {
  const [esperando, setEsperando] = useState(false);
  const [erro, setErro] = useState(null);
  const pedir = async (fazer) => {
    setEsperando(true);
    setErro(null);
    try { await fazer(); return true; } catch (e) { setErro(e.tipo ?? 'erro'); return false; } finally { setEsperando(false); }
  };
  return { esperando, erro, pedir };
}
const Problema = ({ erro }) => erro && html`<p class="aviso" role="alert">${textoDoErro(erro)}</p>`;

const OQueAparece = () => html`<div class="nota"><h2>O que o grupo vê</h2><ul class="lista-pontos">
  <li>Seu apelido e os dias em que você foi, desta semana e deste mês.</li>
  <li>Peso, fotos, comida e respostas de saúde não saem deste aparelho.</li>
  <li>O grupo fica guardado em um servidor do Google. Quando você sai, seu apelido e seus dias somem de lá.</li></ul></div>`;

const Texto = ({ rotulo, limite, ...resto }) => html`<${Campo} rotulo=${rotulo} tipo="text" tamanho=${limite} ...${resto} />`;

function Criar({ aoVoltar }) {
  const [nome, setNome] = useState('');
  const [apelido, setApelido] = useState('');
  const { esperando, erro, pedir } = usarPedido();
  const [n, a] = [lerNome(nome, LIMITES.nome), lerNome(apelido, LIMITES.apelido)];
  return html`<form onSubmit=${(e) => { e.preventDefault(); if (n && a && !esperando) pedir(() => participacao.criar(n, a)); }}>
    <${Titulo}>Criar um grupo<//>
    <${Texto} rotulo="Nome do grupo" limite=${LIMITES.nome} valor=${nome} aoMudar=${setNome} foco />
    <${Texto} rotulo="Seu apelido" limite=${LIMITES.apelido} valor=${apelido} aoMudar=${setApelido} />
    <${OQueAparece} /><${Problema} erro=${erro} />
    <button class="botao" disabled=${!n || !a || esperando}>${esperando ? 'Criando…' : 'Criar grupo'}</button>
    <button type="button" class="botao texto" onClick=${aoVoltar}>Voltar</button></form>`;
}

function Entrar({ convite, aoVoltar }) {
  const [texto, setTexto] = useState(convite ? formatarCodigo(convite) : '');
  const [apelido, setApelido] = useState('');
  const { esperando, erro, pedir } = usarPedido();
  const [codigo, a] = [lerCodigo(texto), lerNome(apelido, LIMITES.apelido)];
  const incompleto = texto.trim().length >= 10 && !codigo;
  const entrar = async () => { if (await pedir(() => participacao.entrar(codigo, a))) irNoLugar('grupo'); };
  return html`<form onSubmit=${(e) => { e.preventDefault(); if (codigo && a && !esperando) entrar(); }}>
    <${Titulo}>${convite ? 'Você recebeu um convite' : 'Entrar em um grupo'}<//>
    <${Texto} rotulo="Código ou link do convite" limite=${300} valor=${texto} aoMudar=${setTexto} foco=${!convite} erro=${incompleto && 'Este código não está completo. Copie o convite de novo.'} />
    <${Texto} rotulo="Seu apelido" limite=${LIMITES.apelido} valor=${apelido} aoMudar=${setApelido} foco=${!!convite} />
    <${OQueAparece} /><${Problema} erro=${erro} />
    <button class="botao" disabled=${!codigo || !a || esperando}>${esperando ? 'Entrando…' : 'Entrar no grupo'}</button>
    <button type="button" class="botao texto" onClick=${aoVoltar}>Voltar</button></form>`;
}

function SemGrupo({ convite }) {
  const [modo, setModo] = useState(convite ? 'entrar' : 'inicio');
  const voltar = () => { setModo('inicio'); if (convite) irNoLugar('grupo'); };
  if (modo !== 'inicio') return html`<main class="tela"><section class="cartao formulario">${modo === 'criar' ? html`<${Criar} aoVoltar=${voltar} />` : html`<${Entrar} convite=${convite} aoVoltar=${voltar} />`}</section></main>`;
  return html`<main class="tela"><div class="titulo-aba"><${Titulo}>Treine com amigos<//></div>
    <p class="apoio" style="margin-top:6px">Monte um grupo e veja quem foi à academia, quantos dias cada um treinou e quem está na frente.</p>
    <section class="cartao"><${OQueAparece} /><button class="botao" style="margin-top:20px" onClick=${() => setModo('criar')}>Criar um grupo</button>
      <button class="botao claro" onClick=${() => setModo('entrar')}>Entrar com um convite</button></section></main>`;
}

/** Uma pessoa no ranking. Na semana aparecem os sete dias dela. */
const Lugar = ({ p, semana, hoje }) => html`<li class=${p.eu ? 'eu' : ''}><span class=${`lugar ${p.lugar === 1 && p.total ? 'primeiro' : ''}`}>${p.lugar}</span>
  <span class="quem"><b>${p.apelido}</b>${p.eu && html`<small>você</small>`}
    ${semana && html`<span class="marcas" aria-hidden="true">${p.marcas.map((foi, i) => html`<i key=${i} class=${[foi && 'foi', i === hoje && 'hoje'].filter(Boolean).join(' ')}>${SEMANA[i]}</i>`)}</span>`}</span>
  <span class="total"><b>${p.total}</b> ${p.total === 1 ? 'dia' : 'dias'}</span></li>`;

function Convidar({ grupo, aoFechar }) {
  const [copiado, setCopiado] = useState(null);
  const recado = conviteParaMandar(grupo, linkDoConvite(grupo.codigo));
  const copiar = () => navigator.clipboard.writeText(recado).then(() => setCopiado(true), () => setCopiado(false));
  return html`<${Folha} titulo="Chamar alguém" aoFechar=${aoFechar}><p>Mande o convite para quem você quer no grupo. Quem tem o código consegue entrar.</p>
    <p class="codigo">${formatarCodigo(grupo.codigo)}</p>
    <p aria-live="polite">${copiado ? 'Convite copiado. Agora é só colar na conversa.' : copiado === false ? 'Não consegui copiar. Mande o código acima.' : ''}</p>
    <div class="escolhas"><a class="botao" href=${`https://wa.me/?text=${encodeURIComponent(recado)}`} target="_blank" rel="noopener">Mandar pelo WhatsApp</a>
      <button class="botao claro" onClick=${copiar}>Copiar convite</button></div><//>`;
}

function Opcoes({ grupo, dados, aoFechar, aoMudar }) {
  const [apelido, setApelido] = useState(grupo.apelido);
  const [certeza, setCerteza] = useState(null); // 'sair' ou a pessoa que o dono quer tirar
  const { esperando, erro, pedir } = usarPedido();
  const novo = lerNome(apelido, LIMITES.apelido);
  const { uid } = grupo.conta;
  const outros = dados?.dono === uid ? dados.pessoas.filter((p) => p.uid !== uid) : [];
  const fazer = async (acao) => { if (await pedir(acao)) { aoFechar(); aoMudar(); } };
  if (certeza === 'sair')
    return html`<${Folha} key="sair" titulo="Sair do grupo?" aoFechar=${aoFechar}><p>Seu apelido e seus dias somem do grupo. Seus treinos continuam neste aparelho.${dados?.pessoas.length === 1 && ' Como só tem você, o grupo acaba.'}</p><${Problema} erro=${erro} />
      <div class="escolhas"><button class="botao" onClick=${aoFechar}>Continuar no grupo</button><button class="botao claro" disabled=${esperando} onClick=${() => pedir(participacao.sair)}>${esperando ? 'Saindo…' : 'Sair do grupo'}</button></div><//>`;
  if (certeza)
    return html`<${Folha} key="tirar" titulo=${`Tirar ${certeza.apelido}?`} aoFechar=${aoFechar}><p>O nome e os dias dessa pessoa somem do grupo. Se ela ainda tiver o código, consegue entrar de novo.</p><${Problema} erro=${erro} />
      <div class="escolhas"><button class="botao" onClick=${aoFechar}>Não tirar</button><button class="botao claro" disabled=${esperando} onClick=${() => fazer(() => participacao.tirar(certeza.uid))}>Tirar do grupo</button></div><//>`;
  return html`<${Folha} titulo="Opções do grupo" aoFechar=${aoFechar}>
    <form onSubmit=${(e) => { e.preventDefault(); if (novo && novo !== grupo.apelido && !esperando) fazer(() => participacao.trocarApelido(novo)); }}>
      <${Texto} rotulo="Seu apelido" limite=${LIMITES.apelido} valor=${apelido} aoMudar=${setApelido} />
      <${Problema} erro=${erro} />
      <button class="botao claro" style="margin-top:12px" disabled=${!novo || novo === grupo.apelido || esperando}>Trocar apelido</button></form>
    ${outros.length > 0 && html`<h3>Pessoas no grupo</h3><ul class="linhas">${outros.map((p) => html`<${ComAcao} key=${p.uid} nome=${p.apelido} acao="Tirar" aoTocar=${() => setCerteza(p)} />`)}</ul>`}
    <button class="botao texto" onClick=${() => setCerteza('sair')}>Sair do grupo</button><//>`;
}

let ultimaVisita = null; // para a lista aparecer na hora ao voltar para a aba

function Turma({ estado, convite }) {
  const { grupo, checkins } = estado;
  const hoje = hojeLocal();
  const [dados, setDados] = useState(ultimaVisita?.codigo === grupo.codigo ? ultimaVisita.dados : null);
  const [periodo, setPeriodo] = useState('semana');
  const [folha, setFolha] = useState(null);
  const { esperando, erro, pedir } = usarPedido();
  const buscar = () => pedir(async () => { const g = await participacao.ver(); ultimaVisita = { codigo: grupo.codigo, dados: g }; setDados(g); });
  useEffect(() => {
    buscar();
    const voltou = () => document.visibilityState === 'visible' && buscar();
    document.addEventListener('visibilitychange', voltou);
    return () => document.removeEventListener('visibilitychange', voltou);
  }, []);

  if (erro === 'fora' || erro === 'naoExiste')
    return html`<main class="tela"><section class="cartao"><${Titulo}>${grupo.nome}<//><p class="apoio" style="margin-top:8px">${erro === 'fora' ? textoDoErro('fora') : 'Este grupo não existe mais. Seus treinos continuam aqui.'}</p>
      <button class="botao" style="margin-top:18px" onClick=${participacao.esquecer}>Entendi</button></section></main>`;

  // A própria linha vem deste aparelho: a presença que a pessoa acabou de marcar aparece na hora.
  const pessoas = dados?.pessoas.map((p) => (p.uid === grupo.conta.uid ? { ...p, apelido: grupo.apelido, dias: diasParaEnviar(checkins, hoje) } : p));
  const lista = pessoas && ranking(pessoas, periodo, hoje, grupo.conta.uid);
  const diaDeHoje = (new Date().getDay() + 6) % 7;
  const outroGrupo = convite && convite !== grupo.codigo;
  const alternarHoje = () => mudar((e) => ({ ...e, checkins: alternarPresenca(e.checkins, hoje, hoje) }));
  const marcouSemTreinar = checkins.includes(hoje) && !estado.emAndamento && !treinosDoDia(estado, hoje).length;
  return html`<main class="tela"><div class="linha-titulo titulo-aba"><${Titulo}>${grupo.nome}<//>
      <button class="icone-botao" aria-label="Opções do grupo" onClick=${() => setFolha('opcoes')}><${Icone} nome="ajustes" /></button></div>
    ${outroGrupo && html`<p class="aviso">Você já está neste grupo. Para aceitar o outro convite, saia dele primeiro, em Opções do grupo.</p>`}
    ${lista && html`<p class="apoio" aria-live="polite">${quemFoiHoje(lista)}</p>`}
    ${!checkins.includes(hoje) && html`<button class="botao" style="margin-top:14px" onClick=${alternarHoje}>Fui treinar hoje</button>`}
    ${marcouSemTreinar && html`<button class="botao texto" onClick=${alternarHoje}>Marquei hoje sem querer</button>`}
    ${erro && html`<div class="aviso" role="alert"><p>${textoDoErro(erro)}</p><button class="botao claro" style="margin-top:12px" onClick=${buscar}>Tentar de novo</button></div>`}
    ${lista ? html`<section class="cartao"><div class="segmentos dois">${[['semana', 'Esta semana'], ['mes', 'Este mês']].map(([v, nome]) => html`<button key=${v} aria-pressed=${periodo === v} onClick=${() => setPeriodo(v)}>${nome}</button>`)}</div>
      <ol class="ranking">${lista.map((p) => html`<${Lugar} key=${p.uid} p=${p} semana=${periodo === 'semana'} hoje=${diaDeHoje} />`)}</ol>
      <p class="apoio pequeno">${lista.length === 1 ? 'Por enquanto só tem você. Chame alguém para o ranking começar.' : `${plural(lista.length, 'pessoa', 'pessoas')}. Conta um por dia, mesmo indo duas vezes.`}</p>
      <button class=${`botao ${lista.length > 1 ? 'claro' : ''}`} onClick=${() => setFolha('convidar')}>Chamar alguém</button></section>`
      : esperando && html`<p class="apoio" style="margin-top:20px" role="status">Buscando o grupo…</p>`}
    ${folha === 'convidar' && html`<${Convidar} grupo=${grupo} aoFechar=${() => setFolha(null)} />`}
    ${folha === 'opcoes' && html`<${Opcoes} grupo=${grupo} dados=${dados} aoFechar=${() => setFolha(null)} aoMudar=${buscar} />`}
  </main>`;
}

export function Grupo({ id }) {
  const { estado } = usarLoja();
  const convite = lerCodigo(id);
  if (estado.grupo) return html`<${Turma} key=${estado.grupo.codigo} estado=${estado} convite=${convite} />`;
  if (!podeGrupo(estado.perfil.idade))
    return html`<main class="tela"><section class="cartao"><${Titulo}>Grupo é para maiores de 18 anos<//><p class="apoio" style="margin-top:8px">No grupo, seu apelido e seus dias de treino vão para a internet. Por cuidado, essa parte abre só para adultos. O resto do app continua igual.</p></section></main>`;
  return html`<${SemGrupo} convite=${convite} />`;
}
