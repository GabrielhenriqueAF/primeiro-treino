// As perguntas do começo: quais aparecem, como ler o que foi digitado e o que fica guardado.

import { agendaServe } from './agenda.js';
import { FOCOS, focosDoLocal } from './catalogo.js';
import { PRAZOS, ciclo } from './ciclo.js';
import { podeTirarFotos } from './fotos.js';
import { VERSAO_SAUDE, avaliarSeguranca } from './seguranca.js';

const lerNumero = (texto) => {
  const limpo = String(texto ?? '').trim().replace(/\s*(kg|cm|m)$/i, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(limpo) ? Number(limpo) : null;
};
const entre = (n, min, max) => (n !== null && n >= min && n <= max ? n : null);

export function lerIdade(texto) {
  const n = entre(lerNumero(texto), 1, 120);
  return Number.isInteger(n) ? n : null;
}

/** Aceita 170 ou 1,70. Guarda em centímetros. */
export function lerAltura(texto) {
  const n = lerNumero(texto);
  return entre(n !== null && n < 3 ? Math.round(n * 100) : n, 100, 230);
}

export const lerPesoDoCorpo = (texto) => entre(lerNumero(texto), 25, 350);

const podeTerMeta = (r) => avaliarSeguranca({ idade: r.idade ?? 18, saude: r.saude ?? [], liberado: false }).calculaDieta;

/** Altura, peso e rotina só servem para a meta de comida. Sem meta, não faz sentido perguntar. */
export function perguntas(r) {
  const lista = ['objetivo', 'idade', 'sexo', 'saude', 'incomodos', 'local', 'foco', 'dias', 'quando', 'prazo'];
  if (podeTirarFotos(r.idade)) lista.push('fotos');
  if (podeTerMeta(r)) lista.push('corpo', ...(r.pulouCorpo ? [] : ['rotina']));
  return lista;
}

// Divisões prontas. Todas servem para qualquer pessoa: o sexo só muda a ordem em que aparecem,
// porque homens e mulheres respondem de forma parecida ao treino (docs/estudos.md).
export const DIVISOES = [
  { id: 'tudo', nome: 'Corpo todo por igual', texto: 'O mais indicado para quem nunca treinou', focos: [] },
  { id: 'gluteo', nome: 'Crescer o glúteo', texto: 'O glúteo ganha mais exercícios na semana', focos: ['gluteo'] },
  { id: 'pernas', nome: 'Glúteo e coxas', texto: 'A parte de baixo ganha mais dias e exercícios', focos: ['gluteo', 'coxa'] },
  { id: 'costas', nome: 'Costas largas', texto: 'Costas e ombros, para abrir a parte de cima', focos: ['costas', 'ombro'] },
  { id: 'barra', nome: 'Costas fortes', texto: 'Mais exercícios para puxar, até você subir na barra', focos: ['costas'], so: 'B' },
  { id: 'peito', nome: 'Peito e braços', texto: 'Peito, bíceps e tríceps ganham destaque', focos: ['peito', 'braco'] },
  { id: 'cima', nome: 'Peito e costas', texto: 'Os dois músculos maiores da parte de cima', focos: ['peito', 'costas'] },
  { id: 'coxas', nome: 'Pernas fortes', texto: 'Frente e parte de trás das coxas', focos: ['coxa'] },
  { id: 'seios', nome: 'Diminuir os seios', texto: 'Veja antes o que o treino consegue fazer', focos: ['seios'] },
];
const ORDEM = {
  F: ['gluteo', 'pernas', 'tudo', 'seios', 'costas', 'barra', 'coxas', 'peito', 'cima'],
  M: ['costas', 'barra', 'peito', 'cima', 'tudo', 'coxas', 'pernas', 'gluteo'],
  X: ['tudo', 'gluteo', 'costas', 'barra', 'pernas', 'peito', 'cima', 'coxas', 'seios'],
};
const MAX_FOCOS = 3;

/** Depende de emagrecer, então segue a mesma trava da meta de comida. */
const podeSeios = (r) => r.sexo !== 'M' && podeTerMeta(r);
const cabe = (r, focos) => focos.every((f) => (f === 'seios' ? podeSeios(r) : focosDoLocal(r.local).includes(f)));
export const divisoesPara = (r) => ORDEM[r.sexo ?? 'X'].map((id) => DIVISOES.find((d) => d.id === id)).filter((d) => cabe(r, d.focos) && (!d.so || d.so === r.local));

/** Sem nada em casa, um quinto dia só repetiria exercício; antes dos 18, as recomendações falam em até 3 (docs/estudos.md). */
export const maxDias = ({ local, idade }) => (idade < 18 ? 3 : local === 'N' ? 4 : 5);

function focosValidos(r) {
  const validos = [...new Set(r.focos ?? [])].filter((f) => (FOCOS[f] || f === 'seios') && cabe(r, [f]));
  const semSeios = validos.filter((f) => f !== 'seios');
  return semSeios.length ? semSeios.slice(0, MAX_FOCOS) : validos;
}

const mesmaLista = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** A divisão pronta que a pessoa já usa, se ela ainda existe no lugar escolhido. */
export const divisaoAtual = (r) => (r.focos ? divisoesPara(r).find((d) => mesmaLista(d.focos, r.focos)) : undefined);
/** A pessoa montou o destaque músculo por músculo, e tudo o que marcou ainda cabe no lugar escolhido. */
export const focoMontadoAMao = (r) => !!r.focos?.length && !divisaoAtual(r) && cabe(r, r.focos);

/** As respostas de quem volta a mexer no plano. O objetivo é o que a pessoa escolheu, não o que "diminuir os seios" pôs no lugar. */
export const respostasDe = (perfil) => ({ ...perfil, objetivo: perfil.objetivoEscolhido ?? perfil.objetivo });

/** Transforma as respostas no perfil guardado. `anterior` existe quando a pessoa refaz as perguntas. */
export function fecharPerfil(r, hoje, anterior = null) {
  const comCorpo = podeTerMeta(r) && !r.pulouCorpo;
  const doCorpo = (campo) => (comCorpo ? (r[campo] ?? null) : null);
  const dias = Math.min(r.dias, maxDias(r));
  const focos = focosValidos(r);
  const prazo = PRAZOS.includes(r.prazo) ? r.prazo : null;
  const mesmoCiclo = !!anterior?.inicioCiclo && anterior.prazo === prazo && mesmaLista(anterior.focos ?? [], focos) && !ciclo(anterior, hoje)?.acabou;
  const agenda = agendaServe(r.agenda) && r.agenda.dias.length === dias ? r.agenda : null;
  const mesmosDias = !!agenda && !!anterior?.agenda && mesmaLista(anterior.agenda.dias, agenda.dias);
  // O seio só diminui junto com o peso do corpo. O objetivo da pessoa fica guardado para quando ela trocar de foco.
  const paraEmagrecer = focos.includes('seios');
  return {
    objetivo: paraEmagrecer ? 'gordura' : r.objetivo,
    objetivoEscolhido: paraEmagrecer ? r.objetivo : null,
    idade: r.idade,
    local: r.local,
    dias,
    focos,
    agenda,
    agendaDesde: mesmosDias ? anterior.agendaDesde : agenda && hoje,
    prazo,
    inicioCiclo: prazo ? (mesmoCiclo ? anterior.inicioCiclo : hoje) : null,
    saude: r.saude,
    versaoSaude: r.versaoSaude ?? VERSAO_SAUDE,
    liberado: !!anterior?.liberado && mesmaLista(anterior.saude, r.saude) && anterior.versaoSaude === r.versaoSaude,
    incomodos: r.incomodos,
    altura: doCorpo('altura'),
    peso: doCorpo('peso'),
    sexo: r.sexo ?? null,
    rotina: doCorpo('rotina'),
    criadoEm: anterior?.criadoEm ?? hoje,
  };
}
