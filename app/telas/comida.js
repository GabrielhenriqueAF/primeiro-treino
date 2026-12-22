import { html, useState } from '../lib/preact-htm.js';
import { ALIMENTOS } from '../dados/alimentos.js';
import { mudar, usarLoja } from '../loja.js';
import { apagar, corrigir, dicaDeProteina, somarDia } from '../regras/alimentos.js';
import { hojeLocal, somarDias } from '../regras/datas.js';
import { calcularMetas } from '../regras/nutricao.js';
import { ajusteDaMeta, contaDoObjetivo, inteiro, nomeDoDia } from '../textos.js';
import { Barra, Folha, Icone, PerguntaDeSaude, ir } from './comum.js';
import { Quantidade } from './quantidade.js';

export const REFEICOES = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanche'], ['jantar', 'Jantar']];

// null quer dizer "hoje", mesmo que o app fique aberto e vire o dia.
let diaEscolhido = null;
export const diaDaComida = () => diaEscolhido ?? hojeLocal();
/** Quem sai da aba Comida volta para hoje, e não anota no dia errado sem perceber. */
export const voltarParaHoje = () => { diaEscolhido = null; };

const NUTRIENTES = [
  ['p', 'Proteína', 'g', 'proteina', 'Constrói e recupera o músculo. Está em carne, ovo, leite e feijão.'],
  ['c', 'Carboidrato', 'g', 'carbo', 'É a energia para treinar e para o dia. Está em arroz, pão, massa, batata e frutas.'],
  ['g', 'Gordura', 'g', 'gordura', 'O corpo precisa dela para hormônios e vitaminas. Está em azeite, castanhas, carnes e queijos.'],
  ['kcal', 'Calorias', 'kcal', 'kcal', 'É a energia total da comida. Para perder gordura, come-se um pouco menos; para ganhar músculo, um pouco mais.'],
];

function Nutriente({ nome, unidade, comeu, meta, explica }) {
  const [aberto, setAberto] = useState(false);
  return html`<li class="nutriente"><div class="linha-titulo"><h2>${nome}<button class="duvida" aria-label=${`O que é ${nome.toLowerCase()}?`} aria-expanded=${aberto} onClick=${() => setAberto(!aberto)}>?</button></h2>
      <b>${inteiro(comeu)}${meta ? ` de ${inteiro(meta)}` : ''} ${unidade}</b></div>
    ${meta && html`<${Barra} valor=${comeu} total=${meta} rotulo=${nome} />`}
    ${aberto && html`<p class="apoio pequeno">${explica}</p>`}</li>`;
}

const SEM_META = {
  menor: 'Antes dos 18 anos, a meta de comida precisa ser feita com um nutricionista.',
  outro: 'Pelo que você marcou nas perguntas de saúde, sua meta precisa ser feita com um nutricionista.',
};
function SemMeta({ motivo }) {
  if (motivo === 'saudeAntiga') return html`<section class="cartao"><${PerguntaDeSaude} /></section>`;
  if (motivo !== 'faltamDados') return html`<p class="aviso">${SEM_META[motivo] ?? SEM_META.outro} Você ainda pode anotar o que come.</p>`;
  return html`<section class="cartao"><h2>Quanto você precisa comer?</h2><p class="apoio" style="margin-top:6px">Com sua altura, peso e rotina, o app calcula proteína, carboidrato e gordura do dia.</p>
    <button class="botao" style="margin-top:16px" onClick=${() => ir('perguntas/corpo')}>Calcular minha meta</button></section>`;
}

const POR_KG = { gordura: '1,6 g', musculo: '1,6 g', saude: '1,2 g' };
const SEM_CORTE = {
  idade: 'A partir dos 65 anos, cortar calorias sem acompanhamento pode levar músculo embora. Por isso a sua meta é de manter o peso. Para emagrecer, procure um nutricionista ou médico.',
  pesoBaixo: 'Seu peso está baixo para a sua altura e idade. Por isso a sua meta é de manter o peso, sem cortar calorias. Para mudar isso, converse com um nutricionista ou médico.',
  esperaMedico: 'Enquanto o médico não libera seus treinos, a meta é de manter o peso, sem cortar calorias.',
  pesoNormal: 'Seu peso é normal para a sua altura. Por isso a meta não corta calorias. Se quiser emagrecer mesmo assim, mude o seu objetivo em Ajustes.',
};
const PESO_ABAIXO = 'Seu peso está abaixo do esperado para a sua altura. Converse com um médico ou nutricionista antes de seguir esta meta.';
const ComoCalculamos = ({ metas, perfil, aoFechar }) => html`<${Folha} titulo="Como calculamos" aoFechar=${aoFechar}>
  <ol class="lista-passos"><li><span>Seu corpo gasta umas <b>${inteiro(metas.repouso)} kcal</b> por dia só para funcionar. A conta usa idade, altura, peso e sexo (fórmula de Mifflin-St Jeor).</span></li>
    <li><span>Somamos o gasto da sua rotina.</span></li>
    <li><span>Pelo seu objetivo, ${contaDoObjetivo(metas)}.</span></li>
    <li><span>A proteína é de ${POR_KG[metas.objetivoUsado]} por quilo. Para quem está acima do peso, a conta usa um peso menor, de referência para a altura. A gordura fica em 30% das calorias, de preferência de azeite, castanhas e peixes. O resto é carboidrato.</span></li></ol>
  <p class="aviso">É uma estimativa: pode errar uns 15% para mais ou para menos. Use por 3 a 4 semanas e veja a balança. ${ajusteDaMeta(metas.semCorte)}</p>
  ${perfil.idade >= 19 && !perfil.saude.length && html`<p class="apoio pequeno" style="margin-top:16px"><b>E suplemento?</b> Não precisa para começar. A creatina é o que tem mais estudo e ajuda um pouco na força, mas é opcional. Se você toma remédio contínuo ou pode estar grávida, fale antes com um médico.</p>`}
  <p class="apoio pequeno" style="margin-top:16px">Vale para adultos saudáveis e não é uma dieta. Um nutricionista ajusta para você.</p>
  <div class="escolhas"><button class="botao" onClick=${aoFechar}>Entendi</button></div><//>`;

function Refeicao({ id, nome, itens, aoAbrir }) {
  const { p, kcal } = somarDia(itens);
  return html`<section class="cartao"><div class="linha-titulo"><h2>${nome}</h2>${itens.length > 0 && html`<span class="apoio pequeno">${Math.round(p)} g de proteína, ${Math.round(kcal)} kcal</span>`}</div>
    ${itens.length > 0 && html`<ul class="comidas">${itens.map((i) => html`<li key=${i.uid}><button onClick=${() => aoAbrir(i)}><b>${i.nome}</b><small>${i.medida ? `${i.medida} (${inteiro(i.gramas)} g)` : `${inteiro(i.gramas)} g`}</small></button></li>`)}</ul>`}
    <button class="botao claro" onClick=${() => ir(`adicionar/${id}`)}>Adicionar alimento</button></section>`;
}

export function Comida() {
  const { estado } = usarLoja();
  const [, redesenhar] = useState(0);
  const [aberto, setAberto] = useState(null);
  const [conta, setConta] = useState(false);
  const hoje = hojeLocal();
  const dia = diaDaComida();
  const irPara = (d) => { diaEscolhido = d === hoje ? null : d; redesenhar((n) => n + 1); };

  const itens = estado.diario[dia] ?? [];
  const total = somarDia(itens);
  const metas = calcularMetas(estado.perfil);
  const dica = metas.ok && dia === hoje ? dicaDeProteina(metas.proteina - total.p) : null;
  const fechar = () => setAberto(null);

  return html`<main class="tela"><header class="mes dia-comida"><button class="icone-botao" aria-label="Dia anterior" onClick=${() => irPara(somarDias(dia, -1))}><${Icone} nome="voltar" /></button>
      <h1 aria-live="polite">${nomeDoDia(dia, hoje)}</h1>
      <button class="icone-botao" aria-label="Próximo dia" disabled=${dia >= hoje} onClick=${() => irPara(somarDias(dia, 1))}><${Icone} nome="avancar" /></button></header>
    ${!metas.ok && html`<${SemMeta} motivo=${metas.motivo} />`}
    <section class="cartao"><ul class="nutrientes">${NUTRIENTES.map(([k, nome, unidade, meta, explica]) => html`<${Nutriente} key=${k} nome=${nome} unidade=${unidade} comeu=${total[k]} meta=${metas.ok && metas[meta]} explica=${explica} />`)}</ul>
      ${dica && html`<p class="dica">${dica}</p>`}
      ${(metas.pesoAbaixo || metas.semCorte) && html`<p class="aviso">${metas.pesoAbaixo ? PESO_ABAIXO : SEM_CORTE[metas.semCorte]}</p>`}
      ${metas.ok && html`<button class="botao texto" onClick=${() => setConta(true)}>Como calculamos</button>`}</section>
    ${REFEICOES.map(([id, nome]) => html`<${Refeicao} key=${id} id=${id} nome=${nome} itens=${itens.filter((i) => i.refeicao === id)} aoAbrir=${setAberto} />`)}
    <p class="apoio pequeno nota">Anotar é opcional. Se contar calorias causa ansiedade ou culpa, pare: comer uma fonte de proteína em cada refeição já ajuda.</p>
    ${conta && html`<${ComoCalculamos} metas=${metas} perfil=${estado.perfil} aoFechar=${() => setConta(false)} />`}
    ${aberto && html`<${Quantidade} alimento=${paraCorrigir(aberto, estado.produtos)} gramas=${aberto.gramas} botao="Salvar" aoFechar=${fechar}
      aoConfirmar=${(g, medida) => { mudar((e) => corrigir(e, dia, aberto.uid, g, medida)); fechar(); }}>
      <button class="botao texto" onClick=${() => { mudar((e) => apagar(e, dia, aberto.uid)); fechar(); }}>Tirar da lista</button><//>`}
  </main>`;
}

/** Os valores vêm do registro, que não muda. A tabela só empresta as medidas caseiras. */
function paraCorrigir(item, produtos) {
  const por100 = (v) => (v / item.gramas) * 100;
  const { medidas } = [...ALIMENTOS, ...produtos].find((a) => a.id === item.alimento) ?? {};
  return { nome: item.nome, medidas, kcal: por100(item.kcal), p: por100(item.p), c: por100(item.c), g: por100(item.g) };
}
