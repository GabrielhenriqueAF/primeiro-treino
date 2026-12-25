import { ACEITA, AJUDAM, ESCADAS, EXTRAS, FOCOS, GRUPOS, NOME_TREINO, PLANOS, SO_ESCOLHENDO, TITULOS, VETOS } from './catalogo.js';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];
const DE_BAIXO = ['gluteo', 'coxa'];
/** O foco que decide a divisão. Abdômen não decide: ele cabe em qualquer dia. */
const focoPrincipal = (focos) => focos.find((f) => FOCOS[f] && f !== 'abdomen');

/** A divisão da semana: um treino para cada dia. O primeiro foco escolhido decide por onde ela começa. */
export function nomesDosTreinos(local, dias, focos = []) {
  if (dias < 3) return ['A', 'B'];
  const primeiro = focoPrincipal(focos);
  const embaixo = DE_BAIXO.includes(primeiro);
  if (dias === 3 && (local === 'N' || !primeiro)) return ['T1', 'T2', 'T3'];
  if (dias === 3) return embaixo ? ['I1', 'S1', 'M'] : ['E3', 'P3', 'L3'];
  if (dias === 4) return embaixo ? ['I1', 'S1', 'I2', 'S2'] : ['S1', 'I1', 'S2', 'I2'];
  if (embaixo) return ['I1', 'S1', 'I2', 'S2', 'G1'];
  return primeiro === 'costas' || local === 'B' ? ['S1', 'I1', 'P1', 'I2', 'S2'] : ['S1', 'I1', 'E1', 'P1', 'I2'];
}

/** A letra que a pessoa vê: a posição do treino na semana. */
export const letraDoTreino = ({ local, dias, focos }, nome) => LETRAS[nomesDosTreinos(local, dias, focos).indexOf(nome)] ?? null;

/** O que o treino trabalha, com o destaque da pessoa quando ele muda a cara do dia. */
function tituloDoTreino({ local, dias, focos = [], incomodos }, nome) {
  const primeiro = focoPrincipal(focos);
  // Com três destaques nem sempre sobra lugar para o primeiro no dia de pernas.
  if (nome === 'L3' && primeiro && planoDaSemana({ local, dias, focos, incomodos }).treinos.L3.some((v) => FOCOS[primeiro].grupos.includes(v.grupo))) return `pernas e ${FOCOS[primeiro].nome.toLowerCase()}`;
  return primeiro === 'gluteo' && TITULOS[nome] === TITULOS.I1 ? 'glúteo e pernas' : TITULOS[nome];
}

/** "Treino A: corpo todo". Sem letra quando o treino não é do plano de agora. */
export function nomeDoTreino(perfil, nome) {
  const letra = letraDoTreino(perfil, nome);
  return letra ? `Treino ${letra}: ${tituloDoTreino(perfil, nome)}` : NOME_TREINO[nome];
}

/** Os treinos da semana, um por linha. A tela respeita as quebras. */
export function resumoDaDivisao(perfil) {
  const { local, dias, focos } = perfil;
  const treinos = nomesDosTreinos(local, dias, focos).map((n, i) => ({ letra: LETRAS[i], titulo: tituloDoTreino(perfil, n) }));
  if (treinos.every((t) => t.titulo === 'corpo todo')) return `Treinos ${new Intl.ListFormat('pt-BR').format(treinos.map((t) => t.letra))}, do corpo todo`;
  return treinos.map((t) => `${t.letra}: ${t.titulo}`).join('\n');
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
  return [...parecidos, ...outros].find((id) => !SO_ESCOLHENDO.includes(id)) ?? null;
}

/** Degrau atual da escada; se ele não pode, desce até o mais alto permitido. */
function degrauPermitido(nome, degrau, fora) {
  for (let i = Math.min(degrau, ESCADAS[nome].length - 1); i >= 0; i--) if (!fora.has(ESCADAS[nome][i])) return ESCADAS[nome][i];
  return null;
}

/** Com 4 dias ou mais, cada treino fica menor. */
export const LIMITE_POR_DIA = (dias) => (dias >= 4 ? 7 : 8);
/** Mais que 2 exercícios (6 séries) do mesmo músculo no mesmo dia rende pouco (docs/estudos.md, volume). */
const MAXIMO_NO_DIA = 2;
/** Séries por semana que o foco deve alcançar, contando 3 por exercício. Quanto mais focos, menos para cada um. */
const metaDoFoco = (focos, dias) => (dias === 2 ? 10 : [14, 12, 10][Math.min(focos, 3) - 1]);
const COMPOSTOS = ['agachar', 'passada', 'inclinar', 'ponte', 'empurrar', 'remar', 'puxar'];
/** Movimentos que juntam vários músculos: vêm antes dos que usam um só. */
export const ehComposto = (grupo, id) => COMPOSTOS.includes(focoDe(grupo, id));
const GRANDES = [['quad'], ['post', 'gluteo'], ['peito'], ['costas']];
const familiaDe = (grupo) => GRANDES.find((g) => g.includes(grupo));
const idDe = (v) => v.id ?? ESCADAS[v.escada][0];
const quantos = (itens, grupos) => itens.filter((v) => grupos.includes(v.grupo)).length;

/** Exercícios por semana de cada músculo. Quem só ajuda conta metade. */
function contar(itens) {
  const total = Object.fromEntries(Object.keys(GRUPOS).map((g) => [g, 0]));
  for (const v of itens) {
    total[v.grupo]++;
    for (const g of AJUDAM[v.grupo]?.[focoDe(v.grupo, idDe(v))] ?? []) total[g] += 0.5;
  }
  return total;
}

/** Põe os exercícios do foco na semana, sem deixar nenhum músculo de fora. */
function reforcar({ nomes, treinos }, { local, dias, focos, fora }) {
  const doFoco = focos.flatMap((f) => FOCOS[f].grupos);
  const limite = LIMITE_POR_DIA(dias);
  const meta = metaDoFoco(focos.length, dias) / 3;
  const semana = () => nomes.flatMap((n) => treinos[n]);
  // O destaque nunca pode render menos do que a semana sem foco nenhum.
  const semFoco = nomesDosTreinos(local, dias).flatMap((n) => PLANOS[local][n]);
  const comum = { total: contar(semFoco), diretos: quantosDeCada(semFoco) };

  /** O treino continua fazendo sentido sem esta vaga? */
  const podeSair = (nome, v) => {
    if (doFoco.includes(v.grupo)) return false;
    const resto = nomes.map((n) => (n === nome ? treinos[n].filter((x) => x !== v) : treinos[n]));
    const familia = familiaDe(v.grupo);
    if (familia && resto.filter((itens) => quantos(itens, familia)).length < 2) return false;
    const total = contar(resto.flat());
    const diretos = quantosDeCada(resto.flat());
    const minimo = { quad: 2, gluteo: 2, peito: 2, costas: 2, post: 1.5, pant: 0, adutor: 0 }[v.grupo] ?? 1;
    if (total[v.grupo] < (dias === 2 ? Math.min(minimo, 1.5) : minimo)) return false;
    return v.grupo !== 'costas' || doFoco.includes('peito') || diretos.costas >= diretos.peito;
  };
  /** Sai primeiro o que não ajuda o foco; depois, o que mais se repete na semana e o que está mais no fim do treino. */
  const sobrando = (nome) => {
    const deCada = quantosDeCada(semana());
    const ajuda = (v) => (AJUDAM[v.grupo]?.[focoDe(v.grupo, idDe(v))] ?? []).some((g) => doFoco.includes(g));
    return treinos[nome].filter((v) => podeSair(nome, v)).reverse().sort((a, b) => ajuda(a) - ajuda(b) || deCada[b.grupo] - deCada[a.grupo])[0];
  };
  const aceita = (n, g) => (ACEITA[n] ?? doFoco).includes(g);
  const temLateral = (n) => treinos[n].some((v) => v.grupo === 'ombro' && focoDe('ombro', idDe(v)) === 'lateral');
  const colocar = (g) => {
    const candidatos = nomes.filter((n) => aceita(n, g) && quantos(treinos[n], [g]) < MAXIMO_NO_DIA)
      .sort((a, b) => (g === 'abdomen' && (treinos[a].length >= limite) - (treinos[b].length >= limite)) || quantos(treinos[a], [g]) - quantos(treinos[b], [g])
        || (g === 'ombro' && temLateral(a) - temLateral(b)) || treinos[a].length - treinos[b].length);
    for (const n of candidatos) {
      const noDia = treinos[n].map((v) => v.id ?? v.escada);
      const tem = (id) => noDia.includes(id) || treinos[n].some((v) => ESCADAS[v.escada]?.includes(id));
      const tiposNoDia = treinos[n].filter((v) => v.grupo === g).map((v) => focoDe(g, idDe(v)));
      const usado = (id) => semana().filter((v) => idDe(v) === id).length;
      // Remada já ajuda a parte de trás do ombro, e supino a da frente. O lado só trabalha na elevação lateral, então ela tem preferência.
      const jaAjudado = (id) => (g === 'ombro' && focoDe(g, id) !== 'lateral' ? 1 : 0);
      const tipoUsado = (id) => jaAjudado(id) + semana().filter((v) => v.grupo === g && focoDe(g, idDe(v)) === focoDe(g, id)).length;
      const livres = EXTRAS[g][local].filter((id) => !fora.has(id) && !tem(id));
      const id = livres.sort((a, b) => tiposNoDia.includes(focoDe(g, a)) - tiposNoDia.includes(focoDe(g, b)) || usado(a) - usado(b) || tipoUsado(a) - tipoUsado(b))[0];
      if (!id) continue;
      if (treinos[n].length >= limite) {
        const sai = sobrando(n);
        if (!sai) continue;
        treinos[n] = treinos[n].filter((v) => v !== sai);
      }
      treinos[n] = [...treinos[n], { grupo: g, id }];
      return true;
    }
    return false;
  };
  /** Elevação lateral em 2 dias, quando há espaço na semana e ela não está proibida por um incômodo. */
  const pedeLateral = dias > 2 && focos.length < 3 && (EXTRAS.ombro[local] ?? []).some((id) => focoDe('ombro', id) === 'lateral' && !fora.has(id));
  /** O foco ainda está abaixo da meta, aparece em 1 dia só ou, sendo o único, não ganhou nada. */
  const falta = (g) => contar(semana())[g] < Math.max(meta, comum.total[g])
    // Supino e remada somam meia série para o ombro, mas não trabalham o lado. Por isso ele tem conta própria.
    || (g === 'ombro' && (quantosDeCada(semana())[g] < (dias === 2 || focos.length > 2 ? 3 : 4) || pedeLateral && nomes.filter(temLateral).length < 2))
    || nomes.filter((n) => quantos(treinos[n], [g])).length < 2
    || (focos.length === 1 && quantosDeCada(semana())[g] <= comum.diretos[g]);
  // Um exercício por vez, para dividir o espaço entre os focos. Abdômen por último: ele cabe no espaço que sobrar.
  // Repete enquanto alguém ganhar: tirar um exercício pode deixar outro foco em falta. Termina porque nada do foco sai e o dia tem máximo.
  for (const grupos of [doFoco.filter((g) => g !== 'abdomen'), doFoco.filter((g) => g === 'abdomen')])
    while (grupos.filter((g) => falta(g) && colocar(g)).length);
  for (const n of nomes) treinos[n] = emOrdem(treinos[n], focos);
}

const quantosDeCada = (itens) => Object.fromEntries(Object.keys(GRUPOS).map((g) => [g, quantos(itens, [g])]));

/** Primeiro o que a pessoa quer desenvolver, ainda descansada. Movimentos grandes antes dos isolados, braços depois deles, abdômen no fim. */
function emOrdem(itens, focos) {
  const ordem = (v) => {
    const foco = focos.findIndex((f) => FOCOS[f].grupos.includes(v.grupo));
    if (v.grupo === 'abdomen') return 9;
    if (ehComposto(v.grupo, idDe(v))) return foco < 0 ? 3 : foco / 10;
    if (foco >= 0) return 4 + foco / 10;
    return ['triceps', 'biceps'].includes(v.grupo) ? 7 : v.grupo === 'pant' ? 6 : 5;
  };
  return itens.map((v, i) => ({ v, i })).sort((a, b) => ordem(a.v) - ordem(b.v) || a.i - b.i).map((x) => x.v);
}

const focosValidos = (focos, local) => focos.filter((f) => FOCOS[f]?.grupos.every((g) => EXTRAS[g][local]));

/** Os treinos da semana e as vagas de cada um: { nomes, treinos }. */
export function planoDaSemana({ local, dias, focos = [], incomodos = [] }) {
  const nomes = nomesDosTreinos(local, dias, focos);
  const semana = { nomes, treinos: Object.fromEntries(nomes.map((n) => [n, PLANOS[local][n]])) };
  const validos = focosValidos(focos, local);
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

/**
 * Os dois treinos usam o mesmo músculo grande? Se sim, eles pedem um dia de descanso no meio.
 * `um` é o código do treino ou uma sessão já feita: nela vale o que foi treinado, mesmo que o plano tenha mudado.
 */
export function repeteMusculo(perfil, um, outro) {
  const { treinos } = planoDaSemana(perfil);
  const feito = um.itens?.some((i) => i.grupo) ? um.itens : treinos[um.treino ?? um];
  if (!feito || !treinos[outro]) return true;
  const grandes = (itens) => new Set(itens.map((v) => v.grupo).filter(familiaDe));
  const a = grandes(feito);
  return [...grandes(treinos[outro])].some((g) => a.has(g));
}

/** Precisa de um dia de descanso entre os dois treinos? Antes dos 18 anos, sempre (docs/estudos.md). */
export const pedeDescanso = (perfil, um, outro) => perfil.idade < 18 || repeteMusculo(perfil, um, outro);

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
  // Uma troca pode pôr um movimento grande no lugar de um isolado: a ordem é refeita.
  return { itens: emOrdem(itens, focosValidos(focos, local)), trocas };
}

/** O treino seguinte ao último concluído. Faltar ou parar no meio não pula treino. */
export function proximoTreino({ local, dias, focos }, sessoes) {
  const nomes = nomesDosTreinos(local, dias, focos);
  const ultima = sessoes.findLast((s) => s.status === 'concluida');
  return nomes[(nomes.indexOf(ultima?.treino) + 1) % nomes.length];
}
