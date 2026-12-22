import { diaDaSemana } from './agenda.js';
import { diasEntre, segundaDaSemana, somarDias } from './datas.js';
import { nomesDosTreinos, proximoTreino, repeteMusculo } from './plano.js';

export const marcarPresenca = (checkins, data) => (checkins.includes(data) ? checkins : [...checkins, data].sort());

export const podeAlterar = (data, hoje) => diasEntre(data, hoje) >= 0 && diasEntre(data, hoje) <= 6;

export function alternarPresenca(checkins, data, hoje) {
  if (!podeAlterar(data, hoje)) return checkins;
  return checkins.includes(data) ? checkins.filter((d) => d !== data) : marcarPresenca(checkins, data);
}

const contarSemana = (checkins, segunda) => checkins.filter((d) => segundaDaSemana(d) === segunda).length;

export const resumoSemana = (checkins, hoje, meta) => ({ feitos: contarSemana(checkins, segundaDaSemana(hoje)), meta });

/** Semanas com a meta cumprida, de trás para frente. A atual só soma, nunca quebra. */
export function semanasSeguidas(checkins, hoje, meta) {
  let segunda = segundaDaSemana(hoje);
  let total = contarSemana(checkins, segunda) >= meta ? 1 : 0;
  while (contarSemana(checkins, (segunda = somarDias(segunda, -7))) >= meta) total++;
  return total;
}

const diasTreinados = (sessoes) => new Set(sessoes.filter((s) => s.status === 'concluida').map((s) => s.data));

/** Faltou em algum dia marcado desta semana? Os dias antes do primeiro treino da vida não contam. */
function devendo({ agenda }, sessoes, hoje) {
  const treinados = [...diasTreinados(sessoes)].sort();
  const segunda = segundaDaSemana(hoje);
  const desde = treinados[0] > segunda ? treinados[0] : segunda;
  const marcados = agenda.dias.filter((d) => d >= diaDaSemana(desde) && d < diaDaSemana(hoje)).length;
  return marcados > treinados.filter((d) => d >= desde).length;
}

const treinouOntemEAnteontem = (sessoes, hoje) => [1, 2].every((n) => diasTreinados(sessoes).has(somarDias(hoje, -n)));

export function situacaoHoje({ perfil, sessoes, emAndamento }, hoje) {
  if (emAndamento) return 'continuar';
  const ultima = sessoes.findLast((s) => s.status === 'concluida');
  if (ultima?.data === hoje) return 'concluido';
  if (!ultima) return 'treinar';
  if (diasEntre(ultima.data, hoje) === 1 && repeteMusculo(perfil, ultima.treino, proximoTreino(perfil, sessoes))) return 'descanso';
  if (perfil.agenda && !perfil.agenda.dias.includes(diaDaSemana(hoje)) && (!devendo(perfil, sessoes, hoje) || treinouOntemEAnteontem(sessoes, hoje))) return 'folga';
  return 'treinar';
}

/** Quando treinar de novo depois de fazer `treino` em `data`. */
export function proximaData(perfil, data, treino) {
  const nomes = nomesDosTreinos(perfil.local, perfil.dias, perfil.focos);
  const seguinte = nomes[(nomes.indexOf(treino) + 1) % nomes.length];
  let dia = somarDias(data, repeteMusculo(perfil, treino, seguinte) ? 2 : 1);
  while (perfil.agenda && !perfil.agenda.dias.includes(diaDaSemana(dia))) dia = somarDias(dia, 1);
  return dia;
}
