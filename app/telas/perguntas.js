import { html, useEffect, useRef, useState } from '../lib/preact-htm.js';
import { FICHAS } from '../dados/exercicios.js';
import { mudar, usarLoja } from '../loja.js';
import { hojeLocal } from '../regras/datas.js';
import { fecharPerfil, lerAltura, lerIdade, lerPesoDoCorpo, perguntas } from '../regras/respostas.js';
import { SAUDE, avaliarSeguranca } from '../regras/seguranca.js';
import { planoCompleto } from '../regras/sessao.js';
import { numero, plural } from '../textos.js';
import { AvisoDePoucos, Campo, Icone, Titulo, ir } from './comum.js';

const liberar = () => mudar((e) => ({ ...e, perfil: { ...e.perfil, liberado: true } }));

export const Liberacao = () => html`<p class="apoio" style="margin-top:8px">Pelo que você marcou nas perguntas de saúde, um médico precisa dizer que você pode treinar. Enquanto isso, dá para ver os exercícios na aba Treino.</p>
  <button class="botao" style="margin-top:18px" onClick=${liberar}>Já tenho liberação médica</button>`;

/** Uma resposta só: tocar já avança. */
const Escolha = ({ opcoes, valor, aoEscolher }) => html`<div class="opcoes">${opcoes.map(([v, nome, texto]) => html`
  <button key=${v} class="opcao" aria-pressed=${v === valor} onClick=${() => aoEscolher(v)}><b>${nome}</b>${texto && html`<small>${texto}</small>`}</button>`)}</div>`;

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
    <fieldset class="campo"><legend>Sexo, usado só na conta de calorias</legend><div class="segmentos">${SEXOS.map(([v, nome]) => html`<button type="button" key=${v} aria-pressed=${sexo === v} onClick=${() => setSexo(v)}>${nome}</button>`)}</div>
      ${erros.sexo && html`<span class="erro-campo" role="alert">${erros.sexo}</span>`}</fieldset>
    <button class="botao">Continuar</button><button type="button" class="botao texto" onClick=${aoPular}>Pular, quero só o treino</button></form>`;
}

const TELAS = {
  objetivo: { titulo: 'O que você quer primeiro?', apoio: 'O treino do começo é parecido para todos. Isto muda a alimentação e as dicas.' },
  idade: { titulo: 'Quantos anos você tem?', apoio: 'A idade muda alguns cuidados e a conta de calorias.' },
  local: { titulo: 'Onde você vai treinar?', apoio: 'Dá para mudar depois.' },
  dias: { titulo: 'Quantos dias por semana?', apoio: 'Escolha o que cabe na sua rotina. Dois dias já dão resultado.' },
  saude: { titulo: 'Algum destes vale para você?', apoio: 'Marque tudo o que se aplica. Fica só no seu celular.' },
  incomodos: { titulo: 'Sente incômodo em alguma parte?', apoio: 'O app troca os exercícios que costumam incomodar mais.' },
  corpo: { titulo: 'Qual é sua altura e seu peso?', apoio: 'Serve para calcular quanta proteína e energia você precisa.' },
  rotina: { titulo: 'Como é o seu dia, fora do treino?', apoio: 'Quem se mexe mais precisa comer mais.' },
};
const OBJETIVOS = [['gordura', 'Perder gordura'], ['musculo', 'Ganhar músculo'], ['saude', 'Ter mais saúde e disposição']];
const LOCAIS = [['A', 'Academia', 'Aparelhos, cabos e halteres'], ['H', 'Casa, com halteres', 'Pesos de mão'], ['N', 'Casa, sem nada', 'Só o peso do corpo']];
const DIAS = [[2, '2 dias', 'Bom para começar'], [3, '3 dias', 'O mais indicado'], [4, '4 dias', 'Treinos menores, dividindo o corpo']];
const ROTINAS = [['sentado', 'Mais tempo sentado', 'Escritório, estudo, direção'], ['pe', 'Parte do dia em pé', 'Loja, escola, casa'], ['pesado', 'Trabalho pesado', 'Obra, carga, limpeza']];
const INCOMODOS = [{ id: 'joelho', nome: 'Joelho' }, { id: 'lombar', nome: 'Lombar (parte de baixo das costas)' }, { id: 'ombro', nome: 'Ombro' }];

function Resumo({ perfil, estado, aoConfirmar }) {
  const plano = planoCompleto({ ...estado, perfil }, FICHAS, hojeLocal());
  const { precisaLiberacao, avisoMenor } = avaliarSeguranca(perfil);
  const maior = Math.max(...plano.map((t) => t.itens.length));
  const menor = plano.reduce((a, b) => (b.itens.length < a.itens.length ? b : a));
  return html`<${Titulo}>Seu plano está pronto<//>
    <ul class="resumo"><li><b>${plural(perfil.dias, 'dia', 'dias')}</b> por semana</li>
      <li><b>${plano.length} treinos</b> que se alternam</li>
      <li><b>Até ${maior} exercícios</b> em cada um</li></ul>
    <p class="dica">Nas primeiras 6 vezes são menos séries, para o corpo se acostumar.</p>
    <${AvisoDePoucos} itens=${menor.itens} />
    ${avisoMenor && html`<p class="aviso">Você tem menos de 18 anos. Treine com um responsável ou professor por perto.</p>`}
    ${precisaLiberacao && html`<p class="aviso">Pelo que você marcou, é preciso ter liberação de um médico antes do primeiro treino.</p>`}
    <p class="apoio pequeno" style="margin:18px 0">O app traz orientação geral. Não substitui médico, nutricionista nem professor de educação física.</p>
    <button class="botao" onClick=${aoConfirmar}>${precisaLiberacao ? 'Continuar' : 'Ver meu treino de hoje'}</button>`;
}

/** As perguntas do começo. Com `anterior`, a pessoa está refazendo e o histórico continua. */
export function Perguntas({ estado, inicio, aoSair, aoTerminar }) {
  const anterior = estado.perfil;
  const [r, setR] = useState(() => (anterior ? { ...anterior, pulouCorpo: !anterior.altura } : {}));
  // Quem veio da aba Comida responde só o que falta, sem repetir tudo.
  const primeiro = Math.max(0, perguntas({ ...r, pulouCorpo: false }).indexOf(inicio));
  const [passo, setPasso] = useState(primeiro);
  const lista = perguntas(r);
  const qual = lista[passo];
  const confirmar = (respostas) => { mudar((e) => ({ ...e, perfil: fecharPerfil(respostas, hojeLocal(), anterior) })); aoTerminar(); };
  const responder = (mudancas) => {
    const novas = { ...r, ...mudancas };
    if (primeiro && passo + 1 >= perguntas(novas).length) return confirmar(novas);
    setR(novas);
    setPasso(passo + 1);
  };
  const voltar = () => (passo > primeiro ? setPasso(passo - 1) : aoSair());

  const corpo = {
    objetivo: () => html`<${Escolha} opcoes=${OBJETIVOS} valor=${r.objetivo} aoEscolher=${(objetivo) => responder({ objetivo })} />`,
    idade: () => html`<${Idade} valor=${r.idade} aoContinuar=${(idade) => responder({ idade })} />`,
    local: () => html`<${Escolha} opcoes=${LOCAIS} valor=${r.local} aoEscolher=${(local) => responder({ local })} />`,
    dias: () => html`<${Escolha} opcoes=${DIAS.filter(([d]) => d < 4 || r.local === 'A')} valor=${r.dias} aoEscolher=${(dias) => responder({ dias })} />`,
    saude: () => html`<${Marcar} opcoes=${SAUDE} valores=${r.saude} nenhuma="Nenhum destes" aoContinuar=${(saude) => responder({ saude })} />`,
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

/** Tela de refazer as perguntas, aberta por Ajustes ou pela aba Comida. */
export function Refazer({ id }) {
  const { estado } = usarLoja();
  const sair = () => ir(id ? 'comida' : 'ajustes');
  return html`<${Perguntas} estado=${estado} inicio=${id} aoSair=${sair} aoTerminar=${id ? sair : () => ir('hoje')} />`;
}
