// O prazo que a pessoa escolheu para um foco, em semanas. Ele organiza o plano, não acelera o corpo.

import { diasEntre, somarDias } from './datas.js';

export const PRAZOS = [8, 12, 24];

/** Em que semana a pessoa está. null quando ela não escolheu prazo. */
export function ciclo({ prazo, inicioCiclo }, hoje) {
  if (!prazo || !inicioCiclo) return null;
  const semana = Math.floor(Math.max(0, diasEntre(inicioCiclo, hoje)) / 7) + 1;
  return { semana: Math.min(semana, prazo), total: prazo, acabou: semana > prazo };
}

/** O último dia do prazo. null quando ela não escolheu prazo. */
export const fimDoPrazo = ({ prazo, inicioCiclo }) => (prazo && inicioCiclo ? somarDias(inicioCiclo, prazo * 7 - 1) : null);

export const renovarCiclo = (perfil, hoje) => ({ ...perfil, inicioCiclo: hoje });
