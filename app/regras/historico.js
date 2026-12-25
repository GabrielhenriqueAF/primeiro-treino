// O que a pessoa já fez em cada exercício, do primeiro treino até hoje, e onde cada treino cai no gráfico.

import { diasEntre } from './datas.js';

const ehNumero = (n) => Number.isFinite(n) && n >= 0;

/** As séries de um exercício, juntas por dia. Dois treinos no mesmo dia contam como um. */
function porDia(sessoes, id) {
  const dias = new Map();
  for (const { data, itens } of sessoes) {
    for (const item of itens.filter((i) => i.id === id)) {
      const series = item.series.filter((s) => ehNumero(s.reps));
      if (series.length) dias.set(data, { tipo: item.tipo, ajuda: item.ajuda, series: [...(dias.get(data)?.series ?? []), ...series] });
    }
  }
  return [...dias].sort(([a], [b]) => (a < b ? -1 : 1));
}

const comPeso = (series) => series.filter((s) => ehNumero(s.peso));

/** A melhor série do dia. Com peso, a mais pesada; na máquina que ajuda, a de menos ajuda. */
function melhorSerie(series, medida) {
  if (medida === 'reps' || medida === 'tempo') {
    const reps = Math.max(...series.map((s) => s.reps));
    return { valor: reps, reps };
  }
  const maisReps = (lista) => Math.max(...lista.map((s) => s.reps));
  const pesadas = comPeso(series);
  if (!pesadas.length) return { valor: null, reps: maisReps(series) };
  const valor = Math[medida === 'ajuda' ? 'min' : 'max'](...pesadas.map((s) => s.peso));
  return { valor, reps: maisReps(pesadas.filter((s) => s.peso === valor)) };
}

/**
 * O histórico de um exercício, ou null se a pessoa nunca fez.
 * `medida` diz o que os números são: 'peso', 'ajuda', 'reps' ou 'tempo'. `pontos` vai para o gráfico; `dias` tem todos os treinos.
 */
export function historico(sessoes, id) {
  const feitos = porDia(sessoes, id);
  if (!feitos.length) return null;
  const { tipo, ajuda } = feitos.at(-1)[1];
  const anotados = feitos.filter(([, d]) => comPeso(d.series).length).length;
  // Um peso solto no meio de treinos sem peso não faz um gráfico. Aí as repetições contam mais.
  const mostraPeso = tipo === 'peso' && (anotados >= 2 || anotados === feitos.length);
  const medida = mostraPeso ? (ajuda ? 'ajuda' : 'peso') : tipo === 'tempo' ? 'tempo' : 'reps';
  const dias = feitos.map(([data, d]) => ({ data, ...melhorSerie(d.series, medida), series: d.series.length }));
  return { medida, faltaPeso: tipo === 'peso' && !mostraPeso, dias, pontos: dias.filter((d) => d.valor !== null) };
}

/** Os exercícios que a pessoa já fez, do mais recente para o mais antigo. */
export function feitos(sessoes) {
  const recentes = [...sessoes].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  return [...new Set(recentes.flatMap((s) => s.itens.filter((i) => i.series.length).map((i) => i.id)))];
}

/** Já dá para comparar algum exercício com ele mesmo? */
export const temEvolucao = (sessoes) => feitos(sessoes).some((id) => historico(sessoes, id)?.pontos.length > 1);

const PASSOS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];
const MAXIMO_DE_FAIXAS = 4;
/** Sem isto, 1 kg a mais encheria o gráfico de cima a baixo. */
const ALTURA_MINIMA = 0.25;

/** Os números ao lado do gráfico, de baixo para cima. */
export function escala(valores) {
  const menor = Math.min(...valores);
  const maior = Math.max(...valores);
  const folga = Math.max(0, Math.max(2, maior * ALTURA_MINIMA) - (maior - menor)) / 2;
  const de = Math.max(0, menor - folga);
  const ate = maior + folga;
  const passo = PASSOS.find((p) => Math.ceil(ate / p) - Math.floor(de / p) <= MAXIMO_DE_FAIXAS) ?? 10 ** Math.floor(Math.log10(ate)) * 5;
  const primeira = Math.floor(de / passo);
  return Array.from({ length: Math.ceil(ate / passo) - primeira + 1 }, (_, i) => (primeira + i) * passo);
}

/** Onde fica cada ponto, em % da largura e da altura. A distância entre eles é a dos dias. */
export function lugares(pontos, marcas) {
  const inicio = pontos[0].data;
  const duracao = diasEntre(inicio, pontos.at(-1).data);
  const [de, ate] = [marcas[0], marcas.at(-1)];
  return pontos.map((p) => ({ x: (diasEntre(inicio, p.data) / duracao) * 100, y: 100 - ((p.valor - de) / (ate - de)) * 100 }));
}

/** O ponto mais perto do dedo, na horizontal. */
export const maisPerto = (pontos, x) => pontos.reduce((perto, p, i) => (Math.abs(p.x - x) < Math.abs(pontos[perto].x - x) ? i : perto), 0);
