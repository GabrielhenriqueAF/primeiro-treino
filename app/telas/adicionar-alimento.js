import { html, useRef, useState } from '../lib/preact-htm.js';
import { ALIMENTOS } from '../dados/alimentos.js';
import { mudar, usarLoja } from '../loja.js';
import { buscar, lerRotulo, maisUsados, novoProduto, registrar } from '../regras/alimentos.js';
import { hojeLocal } from '../regras/datas.js';
import { nomeDoDia, plural } from '../textos.js';
import { Campo, Folha, Icone, Titulo, ir } from './comum.js';
import { REFEICOES, diaDaComida } from './comida.js';
import { Quantidade } from './quantidade.js';

const PARA_COMECAR = ['t3', 't561', 't410', 't488', 't326', 't53', 't182', 'u171265'];
const novoCodigo = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const CAMPOS = [['porcao', 'Porção', 'g/ml'], ['kcal', 'Valor energético', 'kcal'], ['c', 'Carboidratos', 'g'], ['p', 'Proteínas', 'g'], ['g', 'Gorduras totais', 'g']];
function Rotulo({ nome, aoSalvar, aoFechar }) {
  const [campos, setCampos] = useState({ nome, porcao: '', kcal: '', p: '', c: '', g: '' });
  const [erros, setErros] = useState({});
  const escrever = (k) => (v) => { setCampos({ ...campos, [k]: v }); setErros({ ...erros, [k]: null }); };
  const enviar = (e) => {
    e.preventDefault();
    const r = lerRotulo(campos);
    if (r.ok) aoSalvar(novoProduto(r.valores, novoCodigo()));
    else setErros(r.erros);
  };
  return html`<${Folha} titulo="Produto da embalagem" aoFechar=${aoFechar}><p class="apoio">Copie os números da tabela nutricional, na coluna da porção.</p>
    <form onSubmit=${enviar}><${Campo} rotulo="Nome" tipo="text" tamanho="60" valor=${campos.nome} erro=${erros.nome} aoMudar=${escrever('nome')} />
      <div class="dupla">${CAMPOS.map(([k, rotulo, unidade]) => html`<${Campo} key=${k} rotulo=${rotulo} unidade=${unidade} valor=${campos[k]} erro=${erros[k]} aoMudar=${escrever(k)} />`)}</div>
      <div class="escolhas"><button class="botao">Salvar produto</button><button type="button" class="botao texto" onClick=${aoFechar}>Cancelar</button></div></form><//>`;
}

export function AdicionarAlimento({ id }) {
  const { estado } = usarLoja();
  const [texto, setTexto] = useState('');
  const [escolhido, setEscolhido] = useState(null);
  const [rotulo, setRotulo] = useState(false);
  const [feitos, setFeitos] = useState([]);
  const campo = useRef();
  const refeicao = REFEICOES.find(([r]) => r === id) ?? REFEICOES[1];
  const dia = diaDaComida();

  const todos = [...estado.produtos, ...ALIMENTOS];
  const usados = maisUsados(estado.diario);
  const porCodigo = (codigos) => codigos.map((c) => todos.find((a) => a.id === c)).filter(Boolean);
  const procurando = texto.trim() !== '';
  const habituais = porCodigo([...new Set([...usados.slice(0, 10), ...PARA_COMECAR])]).slice(0, 10);
  const lista = procurando ? buscar(texto, todos, { usados: usados.slice(0, 20) }) : habituais;

  const adicionar = (gramas, medida) => {
    mudar((e) => registrar(e, { dia, refeicao: refeicao[0], alimento: escolhido, gramas, medida, uid: novoCodigo() }));
    setFeitos([...feitos, escolhido.nome]);
    setEscolhido(null);
    setTexto('');
    campo.current.focus();
  };
  const salvarProduto = (produto) => { mudar((e) => ({ ...e, produtos: [...e.produtos, produto] })); setRotulo(false); setEscolhido(produto); };
  const apagarProduto = () => { mudar((e) => ({ ...e, produtos: e.produtos.filter((p) => p.id !== escolhido.id) })); setEscolhido(null); };

  return html`<main class="guiado"><header class="guiado-topo"><button class="icone-botao" aria-label="Voltar" onClick=${() => ir('comida')}><${Icone} nome="voltar" /></button>
      <span class="apoio">${nomeDoDia(dia, hojeLocal())}</span></header>
    <div class="guiado-corpo"><${Titulo}>${refeicao[1]}<//>
      <label class="caixa busca"><span class="so-leitor">Procurar alimento</span><input ref=${campo} type="search" autocomplete="off" placeholder="Procurar: arroz, ovo, frango…" value=${texto} onInput=${(e) => setTexto(e.target.value)} /></label>
      ${!procurando && html`<h2 class="titulo-lista">${usados.length ? 'O que você costuma comer' : 'Comece por estes'}</h2>`}
      ${procurando && !lista.length && html`<p class="apoio" style="margin-top:18px">Não achei "${texto.trim()}". Tente um nome mais simples ou copie os números da embalagem.</p>`}
      <ul class="comidas">${lista.map((a) => html`<li key=${a.id}><button onClick=${() => setEscolhido(a)}><b>${a.nome}</b><small>${resumo(a)}</small></button></li>`)}</ul>
      <button class="botao claro" style="margin-top:18px" onClick=${() => setRotulo(true)}>Adicionar pela embalagem</button></div>
    ${feitos.length > 0 && html`<footer class="guiado-pe"><p class="apoio pequeno" role="status" style="margin-bottom:8px">${feitos.at(-1)} entrou. ${plural(feitos.length, 'alimento', 'alimentos')} até agora.</p><button class="botao" onClick=${() => ir('comida')}>Pronto</button></footer>`}
    ${rotulo && html`<${Rotulo} nome=${texto.trim()} aoSalvar=${salvarProduto} aoFechar=${() => setRotulo(false)} />`}
    ${escolhido && html`<${Quantidade} key=${escolhido.id} alimento=${escolhido} botao="Adicionar" aoConfirmar=${adicionar} aoFechar=${() => setEscolhido(null)}>
      ${escolhido.id.startsWith('p') && html`<button class="botao texto" onClick=${apagarProduto}>Apagar este produto</button>`}<//>`}
  </main>`;
}

/** "1 filé médio: 32 g de proteína, 159 kcal" */
function resumo({ medidas, p, kcal }) {
  const [nome, gramas] = medidas ? [`1 ${medidas[0][0]}`, medidas[0][2]] : ['100 g', 100];
  return `${nome}: ${Math.round((p * gramas) / 100)} g de proteína, ${Math.round((kcal * gramas) / 100)} kcal`;
}
