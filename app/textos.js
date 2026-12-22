import { FOCOS, NOME_GRUPO } from './regras/catalogo.js';
import { diasEntre, paraDate } from './regras/datas.js';
import { segundosDeDescanso } from './regras/sessao.js';

const SEGUNDOS_POR_SERIE = 40;
const AQUECIMENTO_MIN = 5;

export function tempoEstimado(itens) {
  const seg = itens.reduce((t, i) => t + i.previstas * (SEGUNDOS_POR_SERIE + segundosDeDescanso(i.grupo)), 0);
  return Math.round((AQUECIMENTO_MIN + seg / 60) / 5) * 5;
}

export const numero = (n) => String(n).replace('.', ',');
export const inteiro = (n) => Math.round(n).toLocaleString('pt-BR');

export const dataPorExtenso = (data) => paraDate(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** "Hoje", "Ontem" ou a data. */
export const nomeDoDia = (data, hoje) => ({ 0: 'Hoje', 1: 'Ontem' })[diasEntre(data, hoje)] ?? paraDate(data).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });

export const mesPorExtenso = (mes) => paraDate(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const POUCOS_EXERCICIOS = 4;
/** Aviso para quando as restrições deixam o treino pequeno demais. null quando está tudo bem. */
export function avisoDePoucos(n) {
  if (n >= POUCOS_EXERCICIOS) return null;
  const sobra = n === 0 ? 'não sobrou nenhum exercício' : n === 1 ? 'sobrou só 1 exercício' : `sobraram só ${n} exercícios`;
  return `Com o que você marcou, ${sobra}. É restrição demais para um treino genérico. Procure um professor de educação física ou fisioterapeuta para montar o seu.`;
}

export const SERIE_E_REPETICAO = 'Repetição é fazer o movimento uma vez, ida e volta. Série é um grupo de repetições seguidas. Entre uma série e outra, você descansa.';

/** Gráviton: o peso escolhido ajuda a pessoa. Evoluir é diminuir a ajuda. */
function dicaComAjuda(dica, kg, retorno) {
  if (!kg) return 'Comece com bastante ajuda, um número alto no pino. Se sobrar muito, diminua na próxima série.';
  if (retorno) return `Faz um tempo que você não treina. Hoje use mais ajuda que os ${kg} da última vez.`;
  if (dica === 'subir') return `Você completou tudo da última vez. Diminua a ajuda: use o peso logo abaixo de ${kg}.`;
  if (dica === 'descer') return `Ficou pesado da última vez. Aumente a ajuda: use o próximo peso acima de ${kg}.`;
  return `Use ${kg} de ajuda, como da última vez.`;
}

/** Uma frase que diz como fazer hoje, a partir do que aconteceu da última vez. */
export function dicaDoDia(item, progresso, retorno) {
  const dica = progresso?.dica ?? 'inicio';
  const kg = progresso?.peso != null ? `${numero(progresso.peso)} kg` : null;
  if (item.ajuda) return dicaComAjuda(dica, kg, retorno);
  if (item.tipo === 'peso') {
    if (retorno && kg) return `Faz um tempo que você não treina. Hoje use menos peso que os ${kg} da última vez.`;
    if (dica === 'subir') return kg ? `Você completou tudo da última vez. Tente o próximo peso acima de ${kg}.` : 'Você completou tudo da última vez. Tente um peso um pouco maior.';
    if (dica === 'descer') return kg ? `Ficou pesado da última vez. Use o peso logo abaixo de ${kg}.` : 'Ficou pesado da última vez. Use um peso menor.';
    if (kg) return `Use ${kg}, como da última vez.`;
    return 'Comece com o menor peso. Se terminar podendo fazer mais 2 ou 3, está certo. Se sobrar muito, aumente na próxima série.';
  }
  if (dica === 'devagar') return item.tipo === 'tempo' ? 'Você já domina este. Capriche na posição e respire devagar.' : 'Você já domina este. Agora desça contando até 3.';
  if (item.tipo === 'tempo') return 'Fique parado na posição e continue respirando.';
  return dica === 'inicio' ? 'Faça sem pressa. Se não chegar ao número, tudo bem: anote quantas fez.' : 'Sem pressa: suba e desça com controle.';
}

/** Quanto fazer, em uma linha: "2 séries de 10". */
export const resumoDoItem = ({ previstas, meta, tipo }) => `${plural(previstas, 'série', 'séries')} de ${meta}${tipo === 'tempo' ? ' segundos' : ''}`;

/** O que foi feito em um exercício: "3 séries, até 40 kg". Na máquina com ajuda, evoluir é usar menos peso. */
export function resumoFeito({ tipo, ajuda, series }) {
  const quantas = plural(series.length, 'série', 'séries');
  const pesos = series.map((s) => s.peso).filter((p) => p != null);
  if (ajuda && pesos.length) return `${quantas}, ${numero(Math.min(...pesos))} kg de ajuda`;
  const valores = pesos.length ? pesos : series.map((s) => s.reps);
  const maior = Math.max(...valores);
  const unidade = pesos.length ? `${numero(maior)} kg` : tipo === 'tempo' ? plural(maior, 'segundo', 'segundos') : plural(maior, 'repetição', 'repetições');
  return `${quantas}, ${maior > Math.min(...valores) ? 'até ' : ''}${unidade}`;
}

const NOME_INCOMODO = { joelho: 'do joelho', lombar: 'da lombar', ombro: 'do ombro' };
/** "do joelho e da lombar" */
export const listaDeIncomodos = (incomodos) => new Intl.ListFormat('pt-BR').format(incomodos.map((i) => NOME_INCOMODO[i]));

/** "Glúteo, coxas e costas": só o primeiro com letra maiúscula. */
const listar = (nomes) => new Intl.ListFormat('pt-BR').format(nomes.map((n, i) => (i ? n.toLowerCase() : n)));

export function nomeDoFoco(focos) {
  if (!focos.length) return 'Corpo todo por igual';
  return focos.includes('seios') ? 'Perder gordura, com o corpo todo' : listar(focos.map((f) => FOCOS[f].nome));
}

const NOME_CURTO = { ...NOME_GRUPO, quad: 'Coxa', post: 'Coxa', adutor: 'Coxa', triceps: 'Tríceps', biceps: 'Bíceps' };
const EM_CIMA = ['peito', 'costas', 'ombro'];
const EMBAIXO = ['quad', 'post', 'gluteo'];
/** Os músculos de um treino, em poucas palavras. */
export function musculosDoDia(itens) {
  const grupos = itens.map((i) => i.grupo);
  if (EM_CIMA.some((g) => grupos.includes(g)) && EMBAIXO.some((g) => grupos.includes(g))) return 'Corpo todo';
  return listar([...new Set(grupos.map((g) => NOME_CURTO[g]))].slice(0, 4));
}
