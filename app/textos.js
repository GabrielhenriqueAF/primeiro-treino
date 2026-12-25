import { diaDaSemana } from './regras/agenda.js';
import { FOCOS, NOME_GRUPO } from './regras/catalogo.js';
import { diasEntre, paraDate } from './regras/datas.js';
import { PARTES, VISTAS, apareceEm, vistasDoFoco } from './regras/fotos.js';
import { formatarCodigo } from './regras/grupo.js';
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

export const AVISO_MENOR = 'Você tem menos de 18 anos. Combine com o seu responsável e treine com um professor, ou outro adulto que conheça os exercícios, acompanhando.';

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
  if (dica === 'inicio') return 'Faça sem pressa. Se não chegar ao número, tudo bem: anote quantas fez.';
  if (retorno) return 'Faz um tempo que você não treina. Hoje faça com calma e pare quando começar a pesar.';
  // Com carga leve, o músculo só cresce bem quando a série chega perto do cansaço (docs/estudos.md, calistenia).
  return 'Chegou ao número e ainda sobra? Continue até faltarem 1 ou 2 para o seu limite e anote quantas fez.';
}

const FOLGA = {
  peso: ['Dava para fazer várias a mais', 'Dava para fazer mais 2 ou 3'],
  corpo: ['Dava para fazer várias a mais', 'Dava para fazer mais 1, 2 ou 3'],
  tempo: ['Dava para segurar muito mais', 'Dava para segurar mais um pouco'],
};
/** As respostas de "Como foi?". Sem peso, a dica pede para chegar mais perto do limite, e a resposta do meio acompanha. */
export const sensacoes = (tipo) => [['facil', 'Fácil', FOLGA[tipo][0]], ['medida', 'Na medida', FOLGA[tipo][1]], ['dificil', 'Difícil', 'Quase não terminei']];

export const aquecimentoEm = (local) => `${local === 'A' ? 'Esteira, bicicleta ou caminhada no lugar' : 'Caminhe pela casa ou sem sair do lugar, mexendo os braços'}, num ritmo em que ainda dá para conversar.`;

const CONTA = { musculo: 'somamos 10%, para ganhar músculo', saude: 'não tiramos nem somamos nada' };
/** O que a meta de comida fez com as calorias, em palavras. Usa o corte de verdade: o piso e o teto podem mudar os 15%. */
export function contaDoObjetivo({ objetivoUsado, semSobra, corte }) {
  if (semSobra) return 'não somamos nada: quem está acima do peso consegue ganhar músculo sem comer a mais';
  if (objetivoUsado !== 'gordura') return CONTA[objetivoUsado];
  return corte ? `tiramos ${corte}%, para perder gordura aos poucos` : 'não tiramos nada: menos do que isso seria pouco para o seu corpo';
}

/** O que fazer se a balança não acompanhar a meta. Quem não deve comer menos por conta própria procura ajuda. */
export const ajusteDaMeta = (semCorte) => (semCorte ? 'Se o peso mudar sem você querer, fale com um médico ou nutricionista.' : 'Se o peso não mudou como você queria, coma um pouco menos ou um pouco mais.');

/** O que a meta de comida vai fazer por quem escolhe "Diminuir os seios". */
export function comidaParaSeios({ idade, objetivo }) {
  if (idade >= 65) return 'A meta de comida é de manter o peso. A partir dos 65 anos, emagrecer pede acompanhamento de nutricionista ou médico.';
  if (objetivo === 'gordura') return 'A meta de comida corta algumas calorias, porque você escolheu perder gordura. Se o seu peso já está baixo, ela não corta.';
  return 'Se você está acima do peso, a meta de comida corta algumas calorias. Se o seu peso é normal, ela não corta.';
}

/** O treino apareceu num dia que a pessoa não marcou: diz por quê. null quando o dia é dela. */
export function avisoForaDoDia({ perfil: { agenda }, sessoes }, hoje) {
  if (!agenda || agenda.dias.includes(diaDaSemana(hoje))) return null;
  return sessoes.some((s) => s.status === 'concluida') ? 'Hoje não é um dia marcado. Este treino repõe o que faltou, se você quiser.' : 'Hoje não é um dia marcado, mas você já pode começar.';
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

/** O que a linha do gráfico mostra. */
export const NOME_DA_MEDIDA = { peso: 'Maior peso em cada treino', ajuda: 'Menor ajuda em cada treino', reps: 'Mais repetições em uma série', tempo: 'Maior tempo em uma série' };
const UNIDADE = { peso: ['kg', 'kg'], ajuda: ['kg de ajuda', 'kg de ajuda'], reps: ['repetição', 'repetições'], tempo: ['segundo', 'segundos'] };
export const valorDaMedida = (n, medida) => `${numero(n)} ${UNIDADE[medida][n === 1 ? 0 : 1]}`;

/** A linha embaixo do número: "12 repetições" ou "melhor de 3 séries". */
export function detalheDoDia({ reps, series }, medida) {
  if (medida === 'peso' || medida === 'ajuda') return valorDaMedida(reps, 'reps');
  return series > 1 ? `melhor de ${series} séries` : '1 série';
}

const JA_FAZ = { peso: 'já usa', ajuda: 'já usa', reps: 'já faz', tempo: 'já segura' };
const melhorQue = (medida, a, b) => (medida === 'ajuda' ? a < b : a > b);
const comecoEAgora = ({ pontos }) => [pontos[0], pontos.at(-1)];

/** O que mudou desde o primeiro treino. Número que cai não é cobrança: o corpo varia de um dia para o outro. */
export function fraseDaEvolucao(h) {
  const { medida, pontos } = h;
  if (pontos.length < 2) return 'É o primeiro registro deste exercício. No próximo treino com ele, o gráfico aparece aqui.';
  const [antes, agora] = comecoEAgora(h);
  const melhor = pontos.reduce((a, b) => (melhorQue(medida, b.valor, a.valor) ? b : a));
  const lembrete = melhorQue(medida, melhor.valor, agora.valor) && melhorQue(medida, melhor.valor, antes.valor) ? ` Seu melhor até aqui: ${valorDaMedida(melhor.valor, medida)}, em ${dataCurta(melhor.data)}.` : '';
  return mudanca(medida, antes, agora) + lembrete;
}

function mudanca(medida, antes, agora) {
  const comPeso = medida === 'peso' || medida === 'ajuda';
  const kg = comPeso ? ' kg' : '';
  if (melhorQue(medida, agora.valor, antes.valor)) {
    const diferenca = Math.round(Math.abs(agora.valor - antes.valor) * 100) / 100; // 12,5 − 10,2 no computador dá 2,3000000000000007
    return `Você começou com ${valorDaMedida(antes.valor, medida)} e ${JA_FAZ[medida]} ${numero(agora.valor)}${kg}: ${numero(diferenca)}${kg} a ${medida === 'ajuda' ? 'menos. Nesta máquina, menos ajuda é mais força' : 'mais'}.`;
  }
  if (agora.valor !== antes.valor) return `No último treino, ${valorDaMedida(agora.valor, medida)}. No primeiro, ${valorDaMedida(antes.valor, medida)}. Variar de um dia para o outro é normal, ainda mais depois de uma pausa.`;
  if (!comPeso) return 'O número é o mesmo do primeiro treino.';
  const igual = medida === 'ajuda' ? 'A ajuda é a mesma do começo' : 'O peso é o mesmo do começo';
  if (agora.reps > antes.reps) return `${igual}, mas você passou de ${antes.reps} para ${agora.reps} repetições. Isso também é evoluir.`;
  return `${igual}. O app avisa quando for hora de ${medida === 'ajuda' ? 'diminuir' : 'aumentar'}.`;
}

/** A evolução em uma linha, para a lista: "De 20 para 35 kg". */
export function evolucaoCurta(h) {
  const { medida, pontos } = h;
  const [antes, agora] = comecoEAgora(h);
  const valor = valorDaMedida(agora.valor, medida);
  if (pontos.length < 2) return `1 treino, com ${valor}`;
  if (antes.valor !== agora.valor) return `De ${numero(antes.valor)} para ${valor}`;
  const subiuReps = (medida === 'peso' || medida === 'ajuda') && agora.reps > antes.reps;
  return subiuReps ? `${valor}, de ${antes.reps} para ${agora.reps} repetições` : `${valor}, como no começo`;
}

const NOME_INCOMODO = { joelho: 'do joelho', lombar: 'da lombar', ombro: 'do ombro' };
/** "do joelho e da lombar" */
export const listaDeIncomodos = (incomodos) => new Intl.ListFormat('pt-BR').format(incomodos.map((i) => NOME_INCOMODO[i]));

/** "Glúteo, coxas e costas": só o primeiro com letra maiúscula. */
const listar = (nomes) => new Intl.ListFormat('pt-BR').format(nomes.map((n, i) => (i ? n.toLowerCase() : n)));

export function nomeDoFoco(focos) {
  if (!focos.length) return 'Corpo todo por igual';
  return focos.includes('seios') ? 'Corpo todo e caminhada' : listar(focos.map((f) => FOCOS[f].nome));
}

const minusculas = (vistas) => new Intl.ListFormat('pt-BR').format(vistas.map((v) => VISTAS[v].toLowerCase()));
/** Que fotos ajudam a ver o destaque que a pessoa escolheu. */
export function textoDasVistas(focos) {
  const vistas = vistasDoFoco(focos);
  if (focos.includes('seios')) return `Como o plano é do corpo todo, as fotos que mais mostram são ${minusculas(vistas)}.`;
  if (!focos.length) return 'Tire nas três posições. Cada uma mostra uma parte do corpo.';
  const partes = nomeDoFoco(focos).toLowerCase();
  if (vistas.length === 3) return `Para acompanhar ${partes}, tire nas três posições.`;
  return vistas.length === 1 ? `Para acompanhar ${partes}, a foto que mais mostra é ${minusculas(vistas)}.` : `Para acompanhar ${partes}, as fotos que mais mostram são ${minusculas(vistas)}.`;
}
/** Das partes que a pessoa escolheu, quais aparecem nesta posição: "Glúteo e coxas". */
export const partesNaVista = (vista, focos) => listar(focos.filter((f) => FOCOS[f] && apareceEm(f, vista)).map((f) => FOCOS[f].nome));
export const nomeDaFoto = (parte) => (VISTAS[parte] ? `Foto ${VISTAS[parte].toLowerCase()}` : `Foto: ${PARTES[parte].toLowerCase()}`);

/** Quanto tempo passou entre duas fotos: "5 dias" ou "12 semanas". */
export function tempoEntre(antes, depois) {
  const dias = diasEntre(antes, depois);
  return dias < 14 ? plural(dias, 'dia', 'dias') : `${Math.floor(dias / 7)} semanas`;
}
export const dataCurta = (data) => data.split('-').reverse().join('/');

/** "Hoje: você, Ana e Caio." */
export function quemFoiHoje(lista) {
  const nomes = lista.filter((p) => p.foiHoje).sort((a, b) => b.eu - a.eu).map((p) => (p.eu ? 'você' : p.apelido));
  return nomes.length ? `Hoje: ${new Intl.ListFormat('pt-BR').format(nomes)}.` : 'Ninguém foi hoje ainda.';
}
export const conviteParaMandar = ({ nome, codigo }, link) => `Entra no meu grupo "${nome}" no Gymling, para a gente ver quem vai mais à academia: ${link}\nJá tem o app? Abra a aba Grupo e use o código ${formatarCodigo(codigo)}`;
const ERROS_DO_GRUPO = {
  semInternet: 'Sem internet agora. Suas presenças continuam guardadas aqui e vão para o grupo quando a conexão voltar.',
  limite: 'O servidor dos grupos chegou ao limite de uso de hoje. Tente de novo amanhã. Suas presenças continuam guardadas aqui.',
  naoExiste: 'Não achei esse grupo. Confira o convite com quem mandou.',
  cheio: 'Este grupo já está com o máximo de pessoas.',
  fora: 'Você não está mais neste grupo. Seus treinos continuam aqui.',
};
export const textoDoErro = (tipo) => (Object.hasOwn(ERROS_DO_GRUPO, tipo) ? ERROS_DO_GRUPO[tipo] : 'O grupo não respondeu direito. Tente de novo daqui a pouco.');

const NOME_CURTO = { ...NOME_GRUPO, quad: 'Coxa', post: 'Coxa', adutor: 'Coxa', triceps: 'Tríceps', biceps: 'Bíceps' };
/** Os músculos de um treino, na ordem em que aparecem. No máximo 4. */
export const musculosDoDia = (itens) => listar([...new Set(itens.map((i) => NOME_CURTO[i.grupo]))].slice(0, 4));

const minuscula = (texto) => texto[0].toLowerCase() + texto.slice(1);
/** A linha embaixo do nome do treino. No corpo todo, o que diferencia um dia do outro é por onde ele começa. */
export const resumoDoDia = (nome, itens, fichas) => (!itens.length ? '' : nome.includes('corpo todo') ? `Começa com ${minuscula(fichas[itens[0].id].nome)}` : musculosDoDia(itens));
