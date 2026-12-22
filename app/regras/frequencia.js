import { diasEntre, paraDate, segundaDaSemana, somarDias } from './datas.js';

export const marcarPresenca = (checkins, data) => (checkins.includes(data) ? checkins : [...checkins, data].sort());

export const podeAlterar = (data, hoje) => diasEntre(data, hoje) >= 0 && diasEntre(data, hoje) <= 6;

export function alternarPresenca(checkins, data, hoje) {
  if (!podeAlterar(data, hoje)) return checkins;
  return checkins.includes(data) ? checkins.filter((d) => d !== data) : marcarPresenca(checkins, data);
}

const contarSemana = (checkins, segunda) => checkins.filter((d) => segundaDaSemana(d) === segunda).length;

export function resumoSemana(checkins, hoje, meta) {
  const segunda = segundaDaSemana(hoje);
  const dias = Array.from({ length: 7 }, (_, i) => {
    const data = somarDias(segunda, i);
    return { data, marcado: checkins.includes(data), futuro: data > hoje };
  });
  return { feitos: contarSemana(checkins, segunda), meta, dias };
}

/** '2026-12' mais 1 vira '2027-01'. */
export function mudarMes(mes, n) {
  const [ano, m] = mes.split('-').map(Number);
  const total = ano * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** Os dias de um mês para o calendário. `vazios` são os espaços antes do dia 1, com a semana começando na segunda. */
export function diasDoMes(mes, checkins, hoje) {
  const primeiro = `${mes}-01`;
  const total = diasEntre(primeiro, `${mudarMes(mes, 1)}-01`);
  const dias = Array.from({ length: total }, (_, i) => {
    const data = somarDias(primeiro, i);
    return { data, dia: i + 1, marcado: checkins.includes(data), podeMudar: podeAlterar(data, hoje), futuro: data > hoje };
  });
  return { vazios: (paraDate(primeiro).getDay() + 6) % 7, dias };
}

/** Semanas com a meta cumprida, de trás para frente. A atual só soma, nunca quebra. */
export function semanasSeguidas(checkins, hoje, meta) {
  let segunda = segundaDaSemana(hoje);
  let total = contarSemana(checkins, segunda) >= meta ? 1 : 0;
  while (contarSemana(checkins, (segunda = somarDias(segunda, -7))) >= meta) total++;
  return total;
}

const corpoInteiro = (perfil) => !(perfil.local === 'A' && perfil.dias === 4);

export function situacaoHoje({ perfil, sessoes, emAndamento }, hoje) {
  if (emAndamento) return 'continuar';
  const ultima = sessoes.findLast((s) => s.status === 'concluida');
  if (ultima?.data === hoje) return 'concluido';
  if (ultima && corpoInteiro(perfil) && diasEntre(ultima.data, hoje) === 1) return 'descanso';
  return 'treinar';
}

/** Quando treinar de novo depois de um treino em `data`. */
export const proximaData = (perfil, data) => somarDias(data, corpoInteiro(perfil) ? 2 : 1);
