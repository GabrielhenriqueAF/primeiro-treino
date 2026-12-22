import { AJUDAM, ESCADAS, FOCOS, GRUPOS, PLANOS, VETOS } from './catalogo.js';

/** A divisão da semana. Sem foco e com até 3 dias, corpo todo; com foco, o dia dele se repete na semana. */
export function nomesDosTreinos(local, dias, focos = []) {
  if (local === 'N' || dias < 3) return ['A', 'B'];
  const partes = focos.filter((f) => FOCOS[f] && f !== 'abdomen');
  const embaixo = (f) => FOCOS[f].entra.includes('I1');
  const comecaEmbaixo = partes.length > 0 && embaixo(partes[0]);
  if (dias === 3) return !partes.length ? ['A', 'B'] : comecaEmbaixo ? ['I1', 'S1', 'B'] : ['S1', 'I1', 'A'];
  if (dias === 4) return comecaEmbaixo ? ['I1', 'S1', 'I2', 'S2'] : ['S1', 'I1', 'S2', 'I2'];
  if (partes.length && partes.every(embaixo)) return ['I1', 'S1', 'I2', 'S2', 'G1'];
  return partes[0] === 'costas' ? ['P1', 'E1', 'I1', 'S2', 'I2'] : ['E1', 'P1', 'I1', 'S2', 'I2'];
}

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

export const LIMITE_POR_DIA = (dias) => (dias >= 4 ? 7 : 8);
/** Exercícios por semana para cada foco: com 1 foco, 6; com 2, 5; com 3, 4 (em 3 séries, 12 a 18). Com 2 dias, um a menos: cabe menos por dia. */
const metaDoFoco = (focos, dias) => 7 - Math.min(focos, 3) - (dias === 2 ? 1 : 0);
/** Movimentos de uma articulação só vêm depois dos que usam o corpo todo. */
const ISOLADOS = ['estender', 'dobrar', 'abracar', 'lateral', 'atras', 'coice', 'encolher'];
const GRANDES = [['quad'], ['post', 'gluteo'], ['peito'], ['costas']];

/** Põe os exercícios do foco na semana, sem deixar nenhum músculo de fora. */
function reforcar({ nomes, treinos }, { local, dias, focos, fora }) {
  const doFoco = new Set(focos.flatMap((f) => FOCOS[f].grupos));
  const porSemana = dias / nomes.length;
  const usos = {};
  for (const v of nomes.flatMap((n) => treinos[n])) usos[v.id] = (usos[v.id] ?? 0) + 1;
  const grupoDe = (f, id) => FOCOS[f].grupos.find((g) => GRUPOS[g].some((x) => x.id === id));
  const quantos = (itens, grupos) => itens.filter((v) => grupos.includes(v.grupo)).length;

  /** Um exercício que pode sair: não é do foco e o músculo dele continua bem treinado sem ele. */
  const sobrando = (nome) => {
    const itens = treinos[nome];
    const podeSair = (v, i) => {
      if (doFoco.has(v.grupo)) return false;
      const familia = GRANDES.find((g) => g.includes(v.grupo)) ?? [v.grupo];
      const semEle = (n) => (n === nome ? itens.filter((_, k) => k !== i) : treinos[n]);
      return nomes.filter((n) => quantos(semEle(n), familia)).length >= (GRANDES.includes(familia) ? 2 : 1);
    };
    const candidatos = itens.map((v, i) => ({ i, repetidos: quantos(itens, [v.grupo]), sai: podeSair(v, i) })).filter((c) => c.sai);
    return candidatos.sort((a, b) => b.repetidos - a.repetidos || b.i - a.i)[0]?.i ?? -1;
  };
  const colocar = (f) => {
    const { grupos, entra, extras } = FOCOS[f];
    const dias = nomes.filter((n) => entra.includes(n)).sort((a, b) => quantos(treinos[a], grupos) - quantos(treinos[b], grupos));
    for (const n of dias) {
      const tem = (id) => treinos[n].some((v) => v.id === id || ESCADAS[v.escada]?.includes(id));
      const movimentos = treinos[n].map((v) => focoDe(v.grupo, v.id ?? ESCADAS[v.escada][0]));
      const repete = (x) => movimentos.includes(focoDe(grupoDe(f, x), x));
      const id = extras[local].filter((x) => !fora.has(x) && !tem(x)).sort((a, b) => repete(a) - repete(b) || (usos[a] ?? 0) - (usos[b] ?? 0))[0];
      if (!id) continue;
      if (treinos[n].length >= LIMITE) {
        const i = sobrando(n);
        if (i < 0) continue;
        treinos[n] = treinos[n].filter((_, k) => k !== i);
      }
      treinos[n] = [...treinos[n], { grupo: grupoDe(f, id), id }];
      usos[id] = (usos[id] ?? 0) + 1;
      return true;
    }
    return false;
  };
  const LIMITE = LIMITE_POR_DIA(dias);
  const meta = metaDoFoco(focos.length, dias);
  const falta = (f) => nomes.reduce((t, n) => t + quantos(treinos[n], FOCOS[f].grupos), 0) * porSemana < meta;
  let abertos = focos;
  while (abertos.length) abertos = abertos.filter((f) => falta(f) && colocar(f));

  // Primeiro o que a pessoa quer desenvolver: ela chega descansada. Abdômen fica no fim, porque firma o tronco nos outros.
  // Entre eles, os movimentos que juntam vários músculos vêm antes dos isolados, mesmo quando o foco só ajuda.
  const ordem = (v) => {
    const tipo = v.id && focoDe(v.grupo, v.id);
    if (v.grupo === 'abdomen') return 4;
    if (doFoco.has(v.grupo)) return ISOLADOS.includes(tipo) ? 2 : 0;
    return AJUDAM[v.grupo]?.[tipo]?.some((g) => doFoco.has(g)) ? 1 : 3;
  };
  for (const n of nomes) treinos[n] = treinos[n].map((v, i) => ({ v, i })).sort((a, b) => ordem(a.v) - ordem(b.v) || a.i - b.i).map((x) => x.v);
}

/** Os treinos da semana e as vagas de cada um: { nomes, treinos }. */
export function planoDaSemana({ local, dias, focos = [], incomodos = [] }) {
  const nomes = nomesDosTreinos(local, dias, focos);
  const semana = { nomes, treinos: Object.fromEntries(nomes.map((n) => [n, PLANOS[local][n]])) };
  const validos = focos.filter((f) => FOCOS[f]?.extras[local]);
  if (validos.length) reforcar(semana, { local, dias, focos: validos, fora: proibidos({ incomodos, bloqueados: [] }) });
  return semana;
}

/** Séries por semana em cada músculo. Quem só ajuda no movimento conta metade. */
export function seriesPorMusculo({ dias }, semana, series) {
  const total = Object.fromEntries(Object.keys(GRUPOS).map((g) => [g, { diretas: 0, total: 0 }]));
  const vezes = dias / semana.length;
  for (const { grupo, id, previstas } of semana.flatMap((t) => t.itens)) {
    const n = (previstas ?? series) * vezes;
    total[grupo].diretas += n;
    total[grupo].total += n;
    for (const g of AJUDAM[grupo]?.[focoDe(grupo, id)] ?? []) total[g].total += n / 2;
  }
  return total;
}

/** Os dois treinos usam o mesmo músculo grande? Se sim, eles pedem um dia de descanso no meio. */
export function repeteMusculo(perfil, um, outro) {
  const { treinos } = planoDaSemana(perfil);
  if (!treinos[um] || !treinos[outro]) return true;
  const grandes = (n) => new Set(treinos[n].map((v) => v.grupo).filter((g) => GRANDES.flat().includes(g)));
  const a = grandes(um);
  return [...grandes(outro)].some((g) => a.has(g));
}

/**
 * Monta o treino do dia. `preferidos` guarda as trocas fixas da pessoa: { vaga do plano: exercício escolhido }.
 * A vaga é o id original ou o nome da escada.
 */
export function montarTreino({ local, dias, treino, incomodos, bloqueados, degraus, focos = [], preferidos: todas = {} }) {
  const preferidos = trocasDaqui(todas, local);
  const contexto = { local, incomodos, bloqueados };
  const fora = proibidos(contexto);
  const { nomes, treinos } = planoDaSemana({ local, dias, focos, incomodos });
  const vagas = (treinos[treino] ?? treinos[nomes[0]]).map((v) => {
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
export function proximoTreino({ local, dias, focos }, sessoes) {
  const nomes = nomesDosTreinos(local, dias, focos);
  const ultima = sessoes.findLast((s) => s.status === 'concluida');
  return nomes[(nomes.indexOf(ultima?.treino) + 1) % nomes.length];
}
