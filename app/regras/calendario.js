// O calendário do mês: o que foi feito, o que vem pela frente e o último dia do prazo.

import { treinosAte } from './agenda.js';
import { fimDoPrazo } from './ciclo.js';
import { diasEntre, paraDate, somarDias } from './datas.js';
import { podeAlterar } from './frequencia.js';

const MESES_A_FRENTE = 3;

/** '2026-12' mais 1 vira '2027-01'. */
export function mudarMes(mes, n) {
  const [ano, m] = mes.split('-').map(Number);
  const total = ano * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** Até que mês dá para olhar. Sem dias marcados, não há nada a mostrar no futuro. */
export function ultimoMes(perfil, hoje) {
  const atual = hoje.slice(0, 7);
  if (!perfil.agenda) return atual;
  const fim = fimDoPrazo(perfil)?.slice(0, 7) ?? atual;
  return [fim, mudarMes(atual, MESES_A_FRENTE)].sort().at(-1);
}

/**
 * Os dias de um mês. `vazios` são os espaços antes do dia 1, com a semana começando na segunda.
 * `treino` é o que está planejado, só de hoje em diante: dia que passou não vira cobrança.
 */
export function diasDoMes(mes, estado, hoje) {
  const primeiro = `${mes}-01`;
  const total = diasEntre(primeiro, `${mudarMes(mes, 1)}-01`);
  const planejados = new Map(treinosAte(estado, hoje, somarDias(primeiro, total - 1)).map((t) => [t.data, t.treino]));
  const fim = fimDoPrazo(estado.perfil);
  const dias = Array.from({ length: total }, (_, i) => {
    const data = somarDias(primeiro, i);
    return {
      data, dia: i + 1, marcado: estado.checkins.includes(data), podeMudar: podeAlterar(data, hoje), futuro: data > hoje,
      treino: planejados.get(data) ?? null, fimDoPrazo: data === fim,
    };
  });
  return { vazios: (paraDate(primeiro).getDay() + 6) % 7, dias };
}

/** Os treinos feitos em um dia, com os exercícios que tiveram pelo menos uma série. */
export const treinosDoDia = ({ sessoes }, data) => sessoes.filter((s) => s.data === data).map((s) => ({
  treino: s.treino,
  completo: s.status === 'concluida',
  minutos: s.fim > s.inicio ? Math.max(1, Math.round((s.fim - s.inicio) / 60_000)) : null,
  feitos: s.itens.filter((i) => i.series.length),
}));
