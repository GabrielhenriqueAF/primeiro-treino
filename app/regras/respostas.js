// As perguntas do começo: quais aparecem, como ler o que foi digitado e o que fica guardado.

import { avaliarSeguranca } from './seguranca.js';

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
  const lista = ['objetivo', 'idade', 'local', 'dias', 'saude', 'incomodos'];
  if (podeTerMeta(r)) lista.push('corpo', ...(r.pulouCorpo ? [] : ['rotina']));
  return lista;
}

const mesmaLista = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** Transforma as respostas no perfil guardado. `anterior` existe quando a pessoa refaz as perguntas. */
export function fecharPerfil(r, hoje, anterior = null) {
  const comCorpo = podeTerMeta(r) && !r.pulouCorpo;
  const doCorpo = (campo) => (comCorpo ? (r[campo] ?? null) : null);
  return {
    objetivo: r.objetivo,
    idade: r.idade,
    local: r.local,
    dias: r.local === 'A' ? r.dias : Math.min(r.dias, 3),
    saude: r.saude,
    liberado: !!anterior?.liberado && mesmaLista(anterior.saude, r.saude),
    incomodos: r.incomodos,
    altura: doCorpo('altura'),
    peso: doCorpo('peso'),
    sexo: doCorpo('sexo'),
    rotina: doCorpo('rotina'),
    criadoEm: anterior?.criadoEm ?? hoje,
  };
}
