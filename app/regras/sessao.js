// O treino em andamento. Toda função recebe o estado e devolve um novo, sem mexer no recebido.
// passo -1 = aquecimento; 0 em diante = exercício; igual ao total de itens = fim.

import { ESCADAS, VETOS } from './catalogo.js';
import { diasEntre, hojeLocal } from './datas.js';
import { evoluir, maisTrabalho, prescrever } from './evolucao.js';
import { marcarPresenca } from './frequencia.js';
import { avaliarSeguranca } from './seguranca.js';
import { alternativas, montarTreino, nomesDosTreinos, proximoTreino } from './plano.js';

const TOQUE_DUPLO_MS = 700;
const LIMITE_PARADO_MS = 6 * 3600 * 1000;
/** Pelo menos 6 treinos, ou duas semanas inteiras de quem treina mais dias. */
export const sessoesDeAdaptacao = (dias) => Math.max(6, dias * 2);
/** A primeira versão não guardava as séries de base. Nela, a adaptação acabava no sexto treino. */
const ADAPTACAO_ANTIGA = 6;
const PAUSA_LONGA_DIAS = 14;

const concluidas = (sessoes) => sessoes.filter((s) => s.status === 'concluida');

export function voltandoDePausa(sessoes, hoje) {
  const ultima = concluidas(sessoes).at(-1);
  return !!ultima && diasEntre(ultima.data, hoje) > PAUSA_LONGA_DIAS;
}

/** Já passou dos treinos de adaptação? Quem passou não volta a eles por escolher mais dias. */
export function adaptado(sessoes, dias) {
  const feitas = concluidas(sessoes);
  return feitas.length >= sessoesDeAdaptacao(dias) || feitas.some((s) => s.base >= 3) || feitas.filter((s) => !s.base).length >= ADAPTACAO_ANTIGA;
}

export const seriesBase = (sessoes, hoje, dias = 3) => (!adaptado(sessoes, dias) || voltandoDePausa(sessoes, hoje) ? 2 : 3);

const comSessao = (estado, mudancas) => ({ ...estado, emAndamento: { ...estado.emAndamento, ...mudancas } });
const trocarItem = (itens, i, ...novos) => [...itens.slice(0, i), ...novos, ...itens.slice(i + 1)];

function novoItem(estado, fichas, vaga, base) {
  const p = prescrever(fichas[vaga.id], estado.progresso[vaga.id], base);
  return { ...vaga, previstas: p.series, meta: p.meta, tipo: p.tipo, ...(p.ajuda && { ajuda: true }), series: [], sensacao: null };
}

function itensDoTreino(estado, fichas, treino, base) {
  const { perfil, bloqueados, degraus, preferidos } = estado;
  const { local, dias, focos, incomodos } = perfil;
  return montarTreino({ local, dias, focos, treino, incomodos, bloqueados, degraus, preferidos }).itens.map((v) => novoItem(estado, fichas, v, base));
}

/** O treino que seria feito hoje, sem começar nada. */
export function preverTreino(estado, fichas, hoje) {
  const { perfil, sessoes } = estado;
  const treino = proximoTreino(perfil, sessoes);
  const base = seriesBase(sessoes, hoje, perfil.dias);
  return { treino, base, retorno: voltandoDePausa(sessoes, hoje), itens: itensDoTreino(estado, fichas, treino, base) };
}

/** Todos os treinos da semana, para a aba Treino. */
export function planoCompleto(estado, fichas, hoje) {
  const { perfil, sessoes } = estado;
  const base = seriesBase(sessoes, hoje, perfil.dias);
  return nomesDosTreinos(perfil.local, perfil.dias, perfil.focos).map((treino) => ({ treino, itens: itensDoTreino(estado, fichas, treino, base) }));
}

const contextoDoPlano = ({ perfil, bloqueados }) => ({ local: perfil.local, incomodos: perfil.incomodos, bloqueados });

/** O que pode entrar no lugar de um exercício do plano. */
export const opcoesNoPlano = (estado, itens, item) => alternativas(contextoDoPlano(estado), item.grupo, itens.map((i) => i.id), item.id);

/** Os exercícios do plano que podem dar lugar a este. */
export function vagasQueAceitam(estado, fichas, hoje, id) {
  const achadas = planoCompleto(estado, fichas, hoje).flatMap(({ itens }) =>
    itens.filter((item) => {
      const { parecidos, outros } = opcoesNoPlano(estado, itens, item);
      return parecidos.includes(id) || outros.includes(id);
    }));
  return achadas.filter((x, i) => achadas.findIndex((y) => y.vaga === x.vaga) === i);
}

const foraDoPlano = ({ perfil, bloqueados }, id) => bloqueados.includes(id) || perfil.incomodos.some((i) => VETOS[i].includes(id));

/** A escada do plano que tem este exercício, para quem já consegue uma versão mais difícil começar por ela. null quando não há. */
export function escadaNoPlano(estado, fichas, hoje, id) {
  if (foraDoPlano(estado, id)) return null;
  const vagas = planoCompleto(estado, fichas, hoje).flatMap(({ itens }) => itens.map((i) => i.vaga));
  return vagas.find((v) => ESCADAS[v]?.includes(id)) ?? null;
}

/** As escadas em uso, na ordem em que são treinadas: [{ escada, atual, ids }]. Só com os degraus que a pessoa pode fazer. */
export function escadasDoPlano(estado, fichas, hoje) {
  const itens = planoCompleto(estado, fichas, hoje).flatMap((t) => t.itens).filter((i) => i.escada);
  return itens.filter((i, n) => itens.findIndex((x) => x.escada === i.escada) === n)
    .map((i) => ({ escada: i.escada, atual: i.id, ids: ESCADAS[i.escada].filter((id) => !foraDoPlano(estado, id)) }));
}

const podeTreinar = ({ perfil }) => avaliarSeguranca(perfil).podeTreinar;

export function iniciarSessao(estado, fichas, agora) {
  if (estado.emAndamento || !podeTreinar(estado)) return estado;
  const data = hojeLocal(agora);
  const { local, incomodos } = estado.perfil;
  const em = agora.getTime();
  const previsto = preverTreino(estado, fichas, data);
  return {
    ...estado,
    checkins: marcarPresenca(estado.checkins, data),
    emAndamento: { ...previsto, planejadas: seriesDe(previsto.itens), data, local, incomodos, inicio: em, ultimoToque: em, passo: -1 },
  };
}

const seriesDe = (itens) => itens.reduce((t, i) => t + i.previstas, 0);

export const comecarExercicios = (estado) => comSessao(estado, { passo: 0 });

export function registrarSerie(estado, { reps, peso }, agora) {
  if (!estado.emAndamento || !podeTreinar(estado)) return estado;
  const { itens, passo } = estado.emAndamento;
  const item = itens[passo];
  const em = agora.getTime();
  const ultima = item?.series.at(-1);
  if (!item || item.series.length >= item.previstas || (ultima && em - ultima.em < TOQUE_DUPLO_MS)) return estado;
  const novo = { ...item, series: [...item.series, { reps, peso: peso ?? null, em }] };
  return comSessao(estado, { ultimoToque: em, itens: trocarItem(itens, passo, novo) });
}

/** Os incômodos do começo do treino e os que a pessoa marcou depois. */
export const incomodosDeAgora = ({ perfil, emAndamento }) => [...new Set([...emAndamento.incomodos, ...perfil.incomodos])];

/** Próximo degrau que a pessoa pode tentar, ou null. */
function proximoDegrau(estado, item) {
  if (!item.escada) return null;
  const degraus = ESCADAS[item.escada];
  const atual = estado.degraus[item.escada];
  const para = degraus[atual + 1];
  const vetado = incomodosDeAgora(estado).some((i) => VETOS[i]?.includes(para));
  if (degraus[atual] !== item.id || !para || vetado || estado.bloqueados.includes(para)) return null;
  return { escada: item.escada, para };
}

export function avaliar(estado, sensacao, fichas) {
  const { itens, passo } = estado.emAndamento;
  const item = { ...itens[passo], sensacao };
  const degrau = proximoDegrau(estado, item);
  const { progresso, oferecerDegrau } = evoluir(fichas[item.id], estado.progresso[item.id], item, !!degrau);
  const novo = comSessao(estado, { itens: trocarItem(itens, passo, item), passo: passo + 1 });
  return { estado: { ...novo, progresso: { ...estado.progresso, [item.id]: progresso } }, oferecerDegrau: oferecerDegrau ? degrau : null };
}

export function mudarDegrau(estado, escada, passo) {
  const novo = Math.min(ESCADAS[escada].length - 1, Math.max(0, estado.degraus[escada] + passo));
  return { ...estado, degraus: { ...estado.degraus, [escada]: novo } };
}

/** A pessoa preferiu ficar na versão atual: aumenta o trabalho dela em vez de repetir a oferta à toa. */
export function recusarDegrau(estado, id, seriesDeHoje) {
  return { ...estado, progresso: { ...estado.progresso, [id]: maisTrabalho(estado.progresso[id], seriesDeHoje) } };
}

/** O que pode entrar no lugar do exercício atual. */
export function opcoesDeTroca(estado) {
  const { itens, passo, local } = estado.emAndamento;
  const item = itens[passo];
  return alternativas({ local, incomodos: incomodosDeAgora(estado), bloqueados: estado.bloqueados }, item.grupo, itens.map((i) => i.id), item.id);
}

/**
 * Guarda a troca fixa de uma vaga do plano. Escolher o original, ou null, desfaz.
 * Se a vaga é uma escada e o escolhido é outra versão dela, o que muda é o degrau.
 */
export function preferir(estado, vaga, id) {
  const { [vaga]: _, ...resto } = estado.preferidos;
  const degrau = ESCADAS[vaga]?.indexOf(id) ?? -1;
  if (degrau >= 0) return { ...estado, preferidos: resto, degraus: { ...estado.degraus, [vaga]: degrau } };
  return { ...estado, preferidos: !id || id === vaga ? resto : { ...resto, [vaga]: id } };
}

/** Troca o exercício atual. Com `sempre`, vale também para os próximos treinos. */
export function trocarExercicio(estado, fichas, id, sempre = false) {
  const { parecidos, outros } = opcoesDeTroca(estado);
  if (!parecidos.includes(id) && !outros.includes(id)) return estado;
  const { itens, passo, base } = estado.emAndamento;
  const item = itens[passo];
  const novo = novoItem(estado, fichas, { grupo: item.grupo, id, vaga: item.vaga, ...(ESCADAS[item.vaga]?.includes(id) && { escada: item.vaga }) }, base);
  const feitas = item.series.length;
  const mudanca = feitas
    ? { passo: passo + 1, itens: trocarItem(itens, passo, { ...item, previstas: feitas }, { ...novo, previstas: Math.max(1, item.previstas - feitas) }) }
    : { itens: trocarItem(itens, passo, novo) };
  const trocado = comSessao(estado, mudanca);
  return sempre ? preferir(trocado, item.vaga, id) : trocado;
}

/** Tira do treino de hoje. O que já foi feito fica registrado. */
function tirar(estado, n) {
  const { itens, passo } = estado.emAndamento;
  const item = itens[n];
  const feitas = item.series.length;
  return feitas
    ? comSessao(estado, { passo: passo + 1, itens: trocarItem(itens, n, { ...item, previstas: feitas }) })
    : comSessao(estado, { itens: trocarItem(itens, n) });
}

export const pularExercicio = (estado) => tirar(estado, estado.emAndamento.passo);

/** O exercício da última série feita. É dele que a pessoa fala quando sente dor no descanso. */
export function ultimoFeito({ itens }) {
  const hora = (i) => i.series.at(-1)?.em ?? 0;
  return itens.filter((i) => i.series.length).reduce((a, b) => (hora(b) > hora(a) ? b : a), { series: [] });
}

/** Dor: sai do treino aberto, se ainda faltava fazer, e fica bloqueado até a pessoa liberar. */
export function sentiDor(estado, id = estado.emAndamento.itens[estado.emAndamento.passo].id) {
  const s = estado.emAndamento;
  const n = s ? s.itens.findIndex((i, k) => i.id === id && k >= s.passo) : -1;
  return { ...(n < 0 ? estado : tirar(estado, n)), bloqueados: [...new Set([...estado.bloqueados, id])] };
}

const GRUPOS_GRANDES = ['quad', 'post', 'gluteo', 'peito', 'costas'];
export const segundosDeDescanso = (grupo) => (GRUPOS_GRANDES.includes(grupo) ? 90 : 75);

/** Descanso em curso, contado da última série feita. null quando já acabou. */
export function descansoAtual({ itens }, agora) {
  const feitas = itens.flatMap((i) => i.series.map((s) => ({ em: s.em, grupo: i.grupo })));
  if (!feitas.length) return null;
  const { em, grupo } = feitas.reduce((a, b) => (b.em > a.em ? b : a));
  const total = segundosDeDescanso(grupo);
  const restam = Math.ceil(total - (agora.getTime() - em) / 1000);
  return restam > 0 ? { restam, total, em } : null;
}

/** Quem saiu sem dizer como foi não perde o peso que usou. */
function guardarPesos(progresso, itens) {
  const semResposta = itens.filter((i) => !i.sensacao && i.tipo === 'peso' && i.series.some((s) => s.peso != null));
  const novos = semResposta.map((i) => [i.id, evoluir(i, progresso[i.id], { ...i, previstas: i.series.length + 1 }, false).progresso]);
  return novos.length ? { ...progresso, ...Object.fromEntries(novos) } : progresso;
}

export function encerrar(estado, agora) {
  const s = estado.emAndamento;
  if (!s) return estado;
  const feitas = s.itens.reduce((t, i) => t + i.series.length, 0);
  const previstas = s.planejadas ?? seriesDe(s.itens);
  if (!feitas) return { ...estado, emAndamento: null };
  const status = feitas * 2 >= previstas ? 'concluida' : 'parcial';
  const sessao = { data: s.data, inicio: s.inicio, fim: agora.getTime(), treino: s.treino, status, base: s.base, itens: s.itens };
  return { ...estado, emAndamento: null, sessoes: [...estado.sessoes, sessao], progresso: guardarPesos(estado.progresso, s.itens) };
}

export function encerrarSeParada(estado, agora) {
  const s = estado.emAndamento;
  return s && agora.getTime() - s.ultimoToque > LIMITE_PARADO_MS ? encerrar(estado, new Date(s.ultimoToque)) : estado;
}
