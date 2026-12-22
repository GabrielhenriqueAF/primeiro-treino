import { ESCADAS, GRUPOS, PLANOS, VETOS } from './catalogo.js';

export const nomesDosTreinos = (local, dias) => (local === 'A' && dias === 4 ? ['S1', 'I1', 'S2', 'I2'] : ['A', 'B']);

const LOCAIS_DE = {};
for (const { id, locais } of Object.values(GRUPOS).flat()) LOCAIS_DE[id] = (LOCAIS_DE[id] ?? '') + locais;
/** Trocas feitas para outro lugar não valem aqui: o aparelho da academia não existe em casa. */
const trocasDaqui = (preferidos, local) => Object.fromEntries(Object.entries(preferidos).filter(([, id]) => LOCAIS_DE[id]?.includes(local)));

const proibidos = ({ incomodos, bloqueados }) => new Set([...incomodos.flatMap((i) => VETOS[i] ?? []), ...bloqueados]);

const FOCO = Object.fromEntries(Object.entries(GRUPOS).map(([g, itens]) => [g, Object.fromEntries(itens.map((x) => [x.id, x.foco]))]));
/** Degraus mais altos da escada não estão na lista do grupo: usam o foco do primeiro. */
const focoDe = (grupo, id) => FOCO[grupo][id] ?? FOCO[grupo][Object.values(ESCADAS).find((e) => e.includes(id))?.[0]];

/** O que a pessoa pode usar no lugar: primeiro o mesmo movimento, depois outros do mesmo músculo. */
export function alternativas(contexto, grupo, idsNoTreino, idAtual) {
  const fora = proibidos(contexto);
  const foco = focoDe(grupo, idAtual);
  const servem = GRUPOS[grupo].filter((x) => x.locais.includes(contexto.local) && !fora.has(x.id) && !idsNoTreino.includes(x.id));
  return { parecidos: servem.filter((x) => x.foco === foco).map((x) => x.id), outros: servem.filter((x) => x.foco !== foco).map((x) => x.id) };
}

/** A melhor alternativa, escolhida pelo app. null quando não há nenhuma. */
export function substituto(contexto, grupo, idsNoTreino, idAtual) {
  const { parecidos, outros } = alternativas(contexto, grupo, idsNoTreino, idAtual);
  return parecidos[0] ?? outros[0] ?? null;
}

/** Degrau atual da escada; se ele não pode, desce até o mais alto permitido. */
function degrauPermitido(nome, degrau, fora) {
  for (let i = Math.min(degrau, ESCADAS[nome].length - 1); i >= 0; i--) if (!fora.has(ESCADAS[nome][i])) return ESCADAS[nome][i];
  return null;
}

/**
 * Monta o treino do dia. `preferidos` guarda as trocas fixas da pessoa: { vaga do plano: exercício escolhido }.
 * A vaga é o id original ou o nome da escada.
 */
export function montarTreino({ local, dias, treino, incomodos, bloqueados, degraus, preferidos: todas = {} }) {
  const preferidos = trocasDaqui(todas, local);
  const contexto = { local, incomodos, bloqueados };
  const fora = proibidos(contexto);
  const nome = PLANOS[local][treino] ? treino : nomesDosTreinos(local, dias)[0];
  const vagas = PLANOS[local][nome].map((v) => {
    const original = v.id ?? ESCADAS[v.escada][Math.min(degraus[v.escada] ?? 0, ESCADAS[v.escada].length - 1)];
    const padrao = v.escada ? degrauPermitido(v.escada, degraus[v.escada] ?? 0, fora) : fora.has(v.id) ? null : v.id;
    return { ...v, vaga: v.escada ?? v.id, original, padrao };
  });
  const noTreino = vagas.filter((v) => v.padrao && !preferidos[v.vaga]).map((v) => v.padrao);
  const semEstes = { ...contexto, bloqueados: [...bloqueados, ...Object.keys(preferidos)] };
  const escolher = ({ grupo, vaga, original, padrao }) => {
    const querido = preferidos[vaga];
    if (!querido && padrao) return padrao;
    const livre = (c, id) => { const { parecidos, outros } = alternativas(c, grupo, noTreino, original); return parecidos.includes(id) || outros.includes(id); };
    if (querido && livre(contexto, querido)) return querido;
    return substituto(semEstes, grupo, noTreino, original) ?? (padrao && !noTreino.includes(padrao) ? padrao : substituto(contexto, grupo, noTreino, original));
  };
  const itens = [];
  const trocas = [];
  for (const v of vagas) {
    const id = escolher(v);
    if (id !== v.original) trocas.push({ de: v.original, para: id });
    if (!id) continue;
    if (!noTreino.includes(id)) noTreino.push(id);
    const item = { grupo: v.grupo, id, vaga: v.vaga };
    itens.push(v.escada && id === v.padrao ? { ...item, escada: v.escada } : item);
  }
  return { itens, trocas };
}

/** O treino seguinte ao último concluído. Faltar ou parar no meio não pula treino. */
export function proximoTreino({ local, dias }, sessoes) {
  const nomes = nomesDosTreinos(local, dias);
  const ultima = sessoes.findLast((s) => s.status === 'concluida');
  return nomes[(nomes.indexOf(ultima?.treino) + 1) % nomes.length];
}
