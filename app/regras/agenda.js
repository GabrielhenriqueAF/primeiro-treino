// Os dias e a hora que a pessoa escolheu, e o lembrete que ela pode criar no calendário do celular.
// O site não tem servidor: sozinho, ele não consegue avisar quando está fechado. Quem avisa é o calendário.
// Dias da semana: 1 = segunda ... 7 = domingo.

import { paraDate, somarDias } from './datas.js';
import { nomesDosTreinos, pedeDescanso, proximoTreino } from './plano.js';
import { avaliarSeguranca } from './seguranca.js';

export const DIAS_DA_SEMANA = [
  { n: 1, curto: 'Seg', nome: 'segunda', ics: 'MO' }, { n: 2, curto: 'Ter', nome: 'terça', ics: 'TU' }, { n: 3, curto: 'Qua', nome: 'quarta', ics: 'WE' },
  { n: 4, curto: 'Qui', nome: 'quinta', ics: 'TH' }, { n: 5, curto: 'Sex', nome: 'sexta', ics: 'FR' }, { n: 6, curto: 'Sáb', nome: 'sábado', ics: 'SA' }, { n: 7, curto: 'Dom', nome: 'domingo', ics: 'SU' },
];
const SUGESTOES = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6] };
const DURACAO_MIN = 60;

export const sugestaoDeDias = (quantos) => SUGESTOES[quantos];
export const diaDaSemana = (data) => ((paraDate(data).getDay() + 6) % 7) + 1;

const juntar = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes.join(''));
const marcados = (dias) => DIAS_DA_SEMANA.filter((d) => dias.includes(d.n));
export const nomesDosDias = (dias) => juntar(marcados(dias).map((d) => d.nome));

export const agendaServe = (a) => typeof a === 'object' && a !== null && Array.isArray(a.dias) && a.dias.length > 0 && a.dias.every((d) => Number.isInteger(d) && d >= 1 && d <= 7)
  && new Set(a.dias).size === a.dias.length && typeof a.hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.hora);

/** Os próximos dias marcados, um por um, com o treino de cada um. Não tem fim: quem chama decide onde parar. */
function* planejados({ perfil, sessoes }, hoje) {
  if (!perfil.agenda) return;
  const nomes = nomesDosTreinos(perfil.local, perfil.dias, perfil.focos);
  let i = nomes.indexOf(proximoTreino(perfil, sessoes));
  let anterior = sessoes.findLast((s) => s.status === 'concluida');
  for (let data = anterior?.data === hoje ? somarDias(hoje, 1) : hoje; ; data = somarDias(data, 1)) {
    if (!perfil.agenda.dias.includes(diaDaSemana(data))) continue;
    const treino = nomes[i % nomes.length];
    // Dias seguidos que pedem descanso no meio: o segundo vira descanso, como na tela de hoje.
    if (anterior && somarDias(anterior.data, 1) === data && pedeDescanso(perfil, anterior, treino)) continue;
    anterior = { data, treino };
    yield anterior;
    i++;
  }
}

/** Os próximos `quantos` treinos. */
export const proximosTreinos = (estado, hoje, quantos) => {
  const lista = [];
  for (const t of planejados(estado, hoje)) if (lista.push(t) === quantos) break;
  return lista;
};

/** Os treinos de hoje até o dia `ate`. */
export const treinosAte = (estado, hoje, ate) => {
  const lista = [];
  for (const t of planejados(estado, hoje)) {
    if (t.data > ate) break;
    lista.push(t);
  }
  return lista;
};

/** Uma segunda-feira qualquer: serve para simular as semanas do plano. */
const SEGUNDA = '2026-01-05';
/** O que vale a pena avisar sobre os dias escolhidos. */
export function avisosDaAgenda(perfil) {
  const semanas = 12;
  const feitos = new Set(treinosAte({ perfil, sessoes: [] }, SEGUNDA, somarDias(SEGUNDA, semanas * 7 - 1)).map((t) => t.data));
  const pulados = Array.from({ length: semanas }, (_, s) => perfil.agenda.dias.map((d) => somarDias(SEGUNDA, s * 7 + d - 1)).filter((data) => !feitos.has(data)));
  const primeiro = pulados.flat().sort()[0];
  if (!primeiro) return [];
  const [de, para] = [somarDias(primeiro, -1), primeiro].map((data) => nomesDosDias([diaDaSemana(data)]));
  const dias = `${de.replace(/^./, (l) => l.toUpperCase())} e ${para} são dias seguidos`;
  if (perfil.idade < 18) return [`${dias}. Antes dos 18 anos, o app deixa um dia de descanso entre os treinos e vai pular o segundo. Se puder, escolha dias separados.`];
  const seguidos = `${dias} e`;
  return [pulados.slice(1).every((p) => p.length)
    ? `${seguidos} repetem os mesmos músculos. O app vai pedir para descansar no segundo dia, toda semana. Se puder, deixe um dia de folga no meio.`
    : `${seguidos}, em algumas semanas, vão repetir os mesmos músculos. Nessas semanas, o app vai pedir para descansar no segundo dia.`];
}

const compacta = (data, hora) => `${data.replaceAll('-', '')}T${hora.replace(':', '')}00`;

function primeiroEvento({ dias, hora }, hoje) {
  let data = hoje;
  while (!dias.includes(diaDaSemana(data))) data = somarDias(data, 1);
  const [h, m] = hora.split(':').map(Number);
  const fim = h * 60 + m + DURACAO_MIN;
  const dois = (n) => String(n).padStart(2, '0');
  return {
    inicio: compacta(data, hora),
    fim: compacta(fim >= 1440 ? somarDias(data, 1) : data, `${dois(Math.floor(fim / 60) % 24)}:${dois(fim % 60)}`),
    regra: `RRULE:FREQ=WEEKLY;BYDAY=${marcados(dias).map((d) => d.ics).join(',')}`,
  };
}

/** O mesmo evento no formato que o calendário do Android entende: horários em milissegundos e a regra de repetição. */
export function eventoNoCalendario(agenda, hoje) {
  const { inicio, fim, regra } = primeiroEvento(agenda, hoje);
  const emMs = (t) => new Date(+t.slice(0, 4), t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(9, 11), +t.slice(11, 13)).getTime();
  return { inicio: emMs(inicio), fim: emMs(fim), regra: regra.replace('RRULE:', '') };
}

/** Abre o Google Agenda com o evento preenchido. Só vão o título, os dias e a hora. */
export function linkGoogle(agenda, hoje, fuso) {
  const { inicio, fim, regra } = primeiroEvento(agenda, hoje);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: 'Treino', dates: `${inicio}/${fim}`, recur: regra, details: 'Lembrete criado pelo Gymling.' });
  if (fuso) p.set('ctz', fuso);
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Arquivo de calendário (.ics) com alarme, para iPhone e outros calendários. */
export function arquivoIcs(agenda, hoje, { minutosAntes = 30, agora = new Date() } = {}) {
  const { inicio, fim, regra } = primeiroEvento(agenda, hoje);
  const carimbo = agora.toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gymling//PT-BR', 'BEGIN:VEVENT', `UID:${carimbo}@primeiro-treino`, `DTSTAMP:${carimbo}`,
    `DTSTART:${inicio}`, `DTEND:${fim}`, regra, 'SUMMARY:Treino', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora do treino', `TRIGGER:-PT${minutosAntes}M`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

/** O estado como a tela deve mostrar: quem ainda não pode treinar pelo app não vê treino com data. */
export const agendaVisivel = (estado) => (avaliarSeguranca(estado.perfil).podeTreinar ? estado : { ...estado, perfil: { ...estado.perfil, agenda: null } });

/** Uma semana de treinos a partir de hoje, na ordem em que serão feitos. Sem dias marcados, `data` é null. */
export function semanaDoPlano({ perfil, sessoes }, hoje) {
  if (perfil.agenda) return proximosTreinos({ perfil, sessoes }, hoje, perfil.dias);
  const nomes = nomesDosTreinos(perfil.local, perfil.dias, perfil.focos);
  const primeiro = nomes.indexOf(proximoTreino(perfil, sessoes));
  return Array.from({ length: perfil.dias }, (_, i) => ({ data: null, treino: nomes[(primeiro + i) % nomes.length] }));
}
