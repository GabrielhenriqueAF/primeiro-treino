import { html, useEffect, useRef, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { mudar, usarLoja } from '../loja.js';
import { agendaVisivel } from '../regras/agenda.js';
import { hojeLocal } from '../regras/datas.js';
import { fecharPerfil, lerAltura, lerIdade, lerPesoDoCorpo, perguntas, respostasDe } from '../regras/respostas.js';
import { SAUDE, VERSAO_SAUDE, avaliarSeguranca } from '../regras/seguranca.js';
import { adaptado, planoCompleto, sessoesDeAdaptacao } from '../regras/sessao.js';
import { AVISO_MENOR, nomeDoFoco, numero, plural } from '../textos.js';
import { AvisoDePoucos, Campo, Escolha, Icone, Titulo, ir } from './comum.js';
import { PassoFotos } from './fotos.js';
import { FolhaLembrete, textoDaAgenda } from './lembrete.js';
import { Dias, Foco, Prazo, Quando } from './perguntas-do-plano.js';
import { Semana } from './semana.js';

const liberar = () => mudar((e) => ({ ...e, perfil: { ...e.perfil, liberado: true } }));

const POR_QUE_LIBERACAO = {
  saude: 'Pelo que você marcou nas perguntas de saúde, um médico precisa dizer que você pode treinar.',
  idade: 'A partir dos 70 anos, faça uma avaliação médica antes de começar. Muitas academias também pedem o atestado.',
};
export const Liberacao = ({ motivo }) => html`<p class="apoio" style="margin-top:8px">${POR_QUE_LIBERACAO[motivo]} Enquanto isso, dá para ver os exercícios na aba Treino.</p>
  <button class="botao" style="margin-top:18px" onClick=${liberar}>Já tenho liberação médica</button>`;

/** Várias respostas. "Nenhuma" desmarca o resto. */
function Marcar({ opcoes, valores, nenhuma, aoContinuar }) {
  const [marcados, setMarcados] = useState(valores);
  const alternar = (id) => setMarcados((m) => ((m ?? []).includes(id) ? m.filter((x) => x !== id) : [...(m ?? []), id]));
  return html`<div class="opcoes">${opcoes.map(({ id, nome }) => html`<label key=${id} class="opcao marcar"><input type="checkbox" checked=${!!marcados?.includes(id)} onChange=${() => alternar(id)} /><b>${nome}</b></label>`)}
      <label class="opcao marcar"><input type="checkbox" checked=${marcados?.length === 0} onChange=${() => setMarcados([])} /><b>${nenhuma}</b></label></div>
    <button class="botao" disabled=${!marcados} onClick=${() => aoContinuar(marcados)}>Continuar</button>`;
}

function Idade({ valor, aoContinuar }) {
  const [texto, setTexto] = useState(valor ? String(valor) : '');
  const [erro, setErro] = useState(null);
  const [jovem, setJovem] = useState(false);
  const enviar = (e) => {
    e.preventDefault();
    const n = lerIdade(texto);
    if (n === null) return setErro('Escreva sua idade em anos, como 30.');
    if (!avaliarSeguranca({ idade: n, saude: [], liberado: false }).montaTreino) return setJovem(true);
    aoContinuar(n);
  };
  if (jovem) return html`<div class="aviso"><b>Este app monta treinos a partir dos 14 anos.</b><p style="margin-top:6px">Antes disso, o melhor é treinar com um professor, que ajusta cada exercício para o seu tamanho.</p></div>
    <button class="botao claro" onClick=${() => setJovem(false)}>Corrigir a idade</button>`;
  return html`<form onSubmit=${enviar}><${Campo} rotulo="Idade" unidade="anos" valor=${texto} foco erro=${erro} aoMudar=${(t) => { setTexto(t); setErro(null); }} />
    <button class="botao">Continuar</button></form>`;
}

const SEXOS = [['F', 'Feminino'], ['M', 'Masculino'], ['X', 'Prefiro não dizer']];
/** Altura e peso. O sexo só aparece aqui para quem pulou essa pergunta numa versão antiga do app. */
function Corpo({ r, aoContinuar, aoPular }) {
  const [altura, setAltura] = useState(r.altura ? String(r.altura) : '');
  const [peso, setPeso] = useState(r.peso ? numero(r.peso) : '');
  const [sexo, setSexo] = useState(r.sexo ?? null);
  const [erros, setErros] = useState({});
  const enviar = (e) => {
    e.preventDefault();
    const a = lerAltura(altura);
    const p = lerPesoDoCorpo(peso);
    const novos = { altura: a === null && 'Escreva como 170 ou 1,70.', peso: p === null && 'Escreva só o número, como 72,5.', sexo: !sexo && 'Escolha uma opção.' };
    setErros(novos);
    if (a !== null && p !== null && sexo) aoContinuar({ altura: a, peso: p, sexo });
  };
  return html`<form onSubmit=${enviar}><div class="dupla"><${Campo} rotulo="Altura" unidade="cm" valor=${altura} erro=${erros.altura} aoMudar=${setAltura} />
      <${Campo} rotulo="Peso" unidade="kg" valor=${peso} erro=${erros.peso} aoMudar=${setPeso} /></div>
    ${!r.sexo && html`<fieldset class="campo"><legend>Sexo, usado só na conta de calorias</legend><div class="segmentos">${SEXOS.map(([v, nome]) => html`<button type="button" key=${v} aria-pressed=${sexo === v} onClick=${() => setSexo(v)}>${nome}</button>`)}</div>
      ${erros.sexo && html`<span class="erro-campo" role="alert">${erros.sexo}</span>`}</fieldset>`}
    <button class="botao">Continuar</button><button type="button" class="botao texto" onClick=${aoPular}>Pular, quero só o treino</button></form>`;
}

const TELAS = {
  objetivo: { titulo: 'O que você quer primeiro?', apoio: 'Isto muda a meta de comida e as dicas.' },
  idade: { titulo: 'Quantos anos você tem?', apoio: 'A idade muda alguns cuidados e a conta de calorias.' },
  sexo: { titulo: 'Qual é o seu sexo?', apoio: 'Muda a conta de calorias e a ordem das sugestões de treino.' },
  foco: { titulo: 'O que você quer desenvolver mais?', apoio: 'Essa parte ganha mais exercícios e vem antes das outras. Só o abdômen fica para o fim.' },
  local: { titulo: 'Onde você vai treinar?', apoio: 'Dá para mudar depois.' },
  dias: { titulo: 'Quantos dias por semana?', apoio: 'Escolha o que cabe na sua rotina de verdade.' },
  quando: { titulo: 'Em quais dias e a que horas?', apoio: 'O app mostra qual treino cai em cada dia e cria o lembrete no seu celular.' },
  prazo: { titulo: 'Em quanto tempo?', apoio: 'O prazo marca quando parar, olhar o que mudou e escolher o próximo foco.' },
  fotos: { titulo: 'Quer guardar como você está hoje?', apoio: 'No dia a dia quase não dá para notar a mudança. Com fotos de hoje, dá para comparar depois.' },
  saude: { titulo: 'Algum destes vale para você?', apoio: 'Marque tudo o que se aplica. Fica só no seu celular.' },
  incomodos: { titulo: 'Sente incômodo em alguma parte?', apoio: 'O app troca os exercícios que costumam incomodar mais.' },
  corpo: { titulo: 'Qual é sua altura e seu peso?', apoio: 'Serve para calcular quanta proteína e energia você precisa.' },
  rotina: { titulo: 'Como é o seu dia, fora do treino?', apoio: 'Quem se mexe mais precisa comer mais.' },
};
const OBJETIVOS = [['gordura', 'Perder gordura'], ['musculo', 'Ganhar músculo'], ['saude', 'Ter mais saúde e disposição']];
const LOCAIS = [['A', 'Academia', 'Aparelhos, cabos e halteres'], ['H', 'Casa, com halteres', 'Pesos de mão'],
  ['B', 'Casa, com barra fixa', 'O peso do corpo e uma barra firme para se pendurar'], ['N', 'Casa, sem nada', 'Só o peso do corpo, a calistenia']];
const ROTINAS = [['sentado', 'Mais tempo sentado', 'Escritório, estudo, direção'], ['pe', 'Parte do dia em pé', 'Loja, escola, casa'], ['pesado', 'Trabalho pesado', 'Obra, carga, limpeza']];
const INCOMODOS = [{ id: 'joelho', nome: 'Joelho' }, { id: 'lombar', nome: 'Lombar (parte de baixo das costas)' }, { id: 'ombro', nome: 'Ombro' }];

function Resumo({ perfil, estado, aoConfirmar }) {
  const [lembrete, setLembrete] = useState(false);
  const plano = planoCompleto({ ...estado, perfil }, FICHAS, hojeLocal());
  const { precisaLiberacao, motivoLiberacao, avisoMenor, podeTreinar } = avaliarSeguranca(perfil);
  const menor = plano.reduce((a, b) => (b.itens.length < a.itens.length ? b : a));
  return html`<${Titulo}>Seu plano está pronto<//>
    <ul class="resumo"><li><small>Destaque</small><b>${nomeDoFoco(perfil.focos)}</b></li>
      <li><small>Dias</small><b>${perfil.agenda ? textoDaAgenda(perfil.agenda) : `${perfil.dias} por semana`}</b></li>
      <li><small>Prazo</small><b>${perfil.prazo ? `${perfil.prazo} semanas` : 'Sem prazo'}</b></li></ul>
    <h2 class="titulo-lista">Sua primeira semana</h2>
    <${Semana} estado=${agendaVisivel({ ...estado, perfil })} plano=${plano} />
    ${perfil.agenda && podeTreinar && html`<button class="botao claro" onClick=${() => setLembrete(true)}>Criar lembrete no celular</button>`}
    ${!adaptado(estado.sessoes, perfil.dias) && html`<p class="dica">Nos primeiros ${sessoesDeAdaptacao(perfil.dias)} treinos são menos séries, para o corpo se acostumar.</p>`}
    <${AvisoDePoucos} itens=${menor.itens} />
    ${avisoMenor && html`<p class="aviso">${AVISO_MENOR}</p>`}
    ${precisaLiberacao && html`<p class="aviso">${POR_QUE_LIBERACAO[motivoLiberacao]}</p>`}
    <p class="apoio pequeno" style="margin:18px 0">O app traz orientação geral. Não substitui médico, nutricionista nem professor de educação física.</p>
    <button class="botao" onClick=${aoConfirmar}>${precisaLiberacao ? 'Continuar' : 'Ver meu treino de hoje'}</button>
    ${lembrete && html`<${FolhaLembrete} agenda=${perfil.agenda} aoFechar=${() => setLembrete(false)} />`}`;
}

/** Quem quer mudar uma coisa só responde só aquele pedaço, sem repetir tudo. */
const TRECHOS = {
  corpo: { de: 'corpo', ate: 'rotina', volta: 'comida' },
  foco: { de: 'foco', ate: 'prazo', volta: 'treino' },
  dias: { de: 'dias', ate: 'quando', volta: 'treino' },
  saude: { de: 'saude', ate: 'saude', volta: 'hoje' },
};
function listaDe(r, trecho) {
  const todas = perguntas(r);
  if (!trecho || !todas.includes(trecho.de)) return todas;
  const fim = todas.indexOf(trecho.ate);
  return todas.slice(todas.indexOf(trecho.de), fim < 0 ? undefined : fim + 1);
}

/** As perguntas do começo. Com perfil salvo, a pessoa está refazendo e o histórico continua. */
export function Perguntas({ estado, trecho, aoSair, aoTerminar }) {
  const anterior = estado.perfil;
  const [r, setR] = useState(() => (anterior ? { ...respostasDe(anterior), pulouCorpo: !anterior.altura && !trecho } : {}));
  const [passo, setPasso] = useState(0);
  const lista = listaDe(r, trecho);
  const qual = lista[passo];
  const confirmar = (respostas) => { mudar((e) => ({ ...e, perfil: fecharPerfil(respostas, hojeLocal(), anterior) })); aoTerminar(); };
  const responder = (mudancas) => {
    const novas = { ...r, ...mudancas };
    if (trecho && passo + 1 >= listaDe(novas, trecho).length) return confirmar({ ...novas, pulouCorpo: novas.pulouCorpo || !novas.altura });
    setR(novas);
    setPasso(passo + 1);
  };
  const voltar = () => (passo > 0 ? setPasso(passo - 1) : aoSair());

  const corpo = {
    objetivo: () => html`<${Escolha} opcoes=${OBJETIVOS} valor=${r.objetivo} aoEscolher=${(objetivo) => responder({ objetivo })} />`,
    idade: () => html`<${Idade} valor=${r.idade} aoContinuar=${(idade) => responder({ idade })} />`,
    local: () => html`<${Escolha} opcoes=${LOCAIS} valor=${r.local} aoEscolher=${(local) => responder({ local })} />`,
    sexo: () => html`<${Escolha} opcoes=${SEXOS} valor=${r.sexo} aoEscolher=${(sexo) => responder({ sexo })} />`,
    foco: () => html`<${Foco} r=${r} responder=${responder} />`,
    dias: () => html`<${Dias} r=${r} responder=${responder} />`,
    quando: () => html`<${Quando} r=${r} responder=${responder} />`,
    prazo: () => html`<${Prazo} r=${r} responder=${responder} />`,
    fotos: () => html`<${PassoFotos} r=${r} responder=${responder} />`,
    saude: () => html`<${Marcar} opcoes=${SAUDE} valores=${r.versaoSaude < VERSAO_SAUDE && !r.saude.length ? null : r.saude} nenhuma="Nenhum destes" aoContinuar=${(saude) => responder({ saude, versaoSaude: VERSAO_SAUDE })} />`,
    incomodos: () => html`<${Marcar} opcoes=${INCOMODOS} valores=${r.incomodos} nenhuma="Nenhuma" aoContinuar=${(incomodos) => responder({ incomodos })} />`,
    corpo: () => html`<${Corpo} r=${r} aoContinuar=${(c) => responder({ ...c, pulouCorpo: false })} aoPular=${() => responder({ pulouCorpo: true })} />`,
    rotina: () => html`<${Escolha} opcoes=${ROTINAS} valor=${r.rotina} aoEscolher=${(rotina) => responder({ rotina })} />`,
  };
  return html`<main class="perguntas"><header class="guiado-topo">
      <button class="icone-botao" aria-label="Voltar" onClick=${voltar}><${Icone} nome="voltar" /></button>
      <div class="passos" role="progressbar" aria-label="Perguntas respondidas" aria-valuemin="0" aria-valuemax=${lista.length} aria-valuenow=${passo}>${lista.map((p, i) => html`<i key=${p} class=${i < passo ? 'feito' : i === passo ? 'atual' : ''} />`)}</div><span class="contagem" /></header>
    <div class="pergunta" key=${qual ?? 'resumo'}>
      ${qual ? html`<${Titulo}>${TELAS[qual].titulo}<//><p class="apoio">${TELAS[qual].apoio}</p>${corpo[qual]()}`
        : html`<${Resumo} perfil=${fecharPerfil(r, hojeLocal(), anterior)} estado=${estado} aoConfirmar=${() => confirmar(r)} />`}</div></main>`;
}

/** Tela de refazer as perguntas, aberta por Ajustes, pela aba Treino ou pela aba Comida. */
export function Refazer({ id }) {
  const { estado } = usarLoja();
  const trecho = Object.hasOwn(TRECHOS, id ?? '') ? TRECHOS[id] : null;
  const sair = () => ir(trecho?.volta ?? 'ajustes');
  return html`<${Perguntas} estado=${estado} trecho=${trecho} aoSair=${sair} aoTerminar=${trecho ? sair : () => ir('hoje')} />`;
}
