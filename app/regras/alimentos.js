// Busca de alimentos e diário do dia. Os valores da tabela são sempre por 100 g.

import { lerPeso as lerNumero } from './evolucao.js';

const NUTRIENTES = ['kcal', 'p', 'c', 'g'];
const arredondar = (n) => Math.round(n * 100) / 100;

/** Soma os nutrientes do que foi registrado num dia. */
export const somarDia = (itens = []) =>
  itens.reduce((t, i) => ({ kcal: t.kcal + i.kcal, p: t.p + i.p, c: t.c + i.c, g: t.g + i.g }), { kcal: 0, p: 0, c: 0, g: 0 });

export const nutrientes = (alimento, gramas) => Object.fromEntries(NUTRIENTES.map((n) => [n, arredondar((alimento[n] * gramas) / 100)]));

const palavras = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Acha pelo começo das palavras, em qualquer ordem. Primeiro o que a pessoa usa, depois os comuns. */
export function buscar(texto, alimentos, { usados = [], limite = 30 } = {}) {
  const procuradas = palavras(texto);
  if (!procuradas.length) return [];
  const nota = (a) => {
    const doNome = palavras(a.nome);
    const todas = a.tambem ? [...doNome, ...palavras(a.tambem)] : doNome;
    if (!procuradas.every((p) => todas.some((t) => t.startsWith(p)))) return null;
    return (usados.includes(a.id) ? 8 : 0) + (a.medidas ? 4 : 0) + (procuradas.every((p) => doNome.some((t) => t.startsWith(p))) ? 2 : 0) + (doNome[0].startsWith(procuradas[0]) ? 1 : 0);
  };
  // A ordenação mantém a ordem da tabela em caso de empate, e ela já começa pelos mais comuns.
  return alimentos.map((a) => ({ a, n: nota(a) })).filter((x) => x.n !== null).sort((x, y) => y.n - x.n).slice(0, limite).map((x) => x.a);
}

/** Códigos dos alimentos registrados, do mais para o menos frequente. */
export function maisUsados(diario) {
  const vezes = new Map();
  for (const itens of Object.values(diario)) for (const { alimento } of itens) vezes.set(alimento, (vezes.get(alimento) ?? 0) + 1);
  return [...vezes].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

const comMeio = (n) => (n % 1 === 0.5 ? `${Math.floor(n) || ''}½` : String(n).replace('.', ','));
/** [singular, plural, gramas] e a quantidade viram "2 colheres de servir". */
export const textoDaMedida = ([um, varios], n) => `${comMeio(n)} ${n < 2 ? um : varios}`;

export const MAXIMO_G = 3000;
/** Se ainda dá para somar meia medida sem passar do limite. */
export const cabeMais = ([, , gramas], n) => (n + 0.5) * gramas <= MAXIMO_G;

const metades = (gramas, medida) => (gramas / medida) * 2;
/** Tolera a sobra do arredondamento dos gramas. */
const ehInteiro = (x) => Math.round(x) > 0 && Math.abs(x - Math.round(x)) < 0.001;

/** Acha a medida caseira que dá esta quantidade em inteiros ou metades. */
export function comoMedida(alimento, gramas) {
  const medidas = alimento?.medidas ?? [];
  const medida = medidas.findIndex(([, , g]) => ehInteiro(metades(gramas, g)));
  return medida < 0 ? null : { medida, n: Math.round(metades(gramas, medidas[medida][2])) / 2 };
}

const comDia = (estado, dia, itens) => ({ ...estado, diario: { ...estado.diario, [dia]: itens } });

export function registrar(estado, { dia, refeicao, alimento, gramas, medida, uid }) {
  const item = { uid, alimento: alimento.id, nome: alimento.nome, refeicao, gramas: arredondar(gramas), medida, ...nutrientes(alimento, gramas) };
  return comDia(estado, dia, [...(estado.diario[dia] ?? []), item]);
}

/** Muda a quantidade. Usa os valores guardados, então vale mesmo que o alimento saia da tabela. */
export function corrigir(estado, dia, uid, gramas, medida = null) {
  const refazer = (i) => ({ ...i, gramas: arredondar(gramas), medida, ...Object.fromEntries(NUTRIENTES.map((n) => [n, arredondar((i[n] / i.gramas) * gramas)])) });
  return comDia(estado, dia, estado.diario[dia].map((i) => (i.uid === uid ? refazer(i) : i)));
}

export const apagar = (estado, dia, uid) => comDia(estado, dia, estado.diario[dia].filter((i) => i.uid !== uid));

/** Produto do rótulo: a embalagem fala por porção; o app guarda por 100 g. */
export function novoProduto({ nome, porcao, ...valores }, uid) {
  return { id: `p${uid}`, nome, ...Object.fromEntries(NUTRIENTES.map((n) => [n, arredondar((valores[n] / porcao) * 100)])), medidas: [['porção', 'porções', porcao]] };
}

const MAXIMO_KCAL = 30_000; // 3 kg de gordura pura dão 27 mil
/** Confere o que foi digitado do rótulo. */
export function lerRotulo(campos) {
  const valores = { nome: campos.nome.trim() };
  const erros = {};
  if (!valores.nome) erros.nome = 'Dê um nome ao produto.';
  for (const c of ['porcao', ...NUTRIENTES]) {
    valores[c] = lerNumero(campos[c], Infinity);
    if (valores[c] === null) erros[c] = 'Escreva só o número.';
    else if (valores[c] > (c === 'kcal' ? MAXIMO_KCAL : MAXIMO_G)) erros[c] = 'Confira o número: está alto demais.';
  }
  if (valores.porcao === 0) erros.porcao = 'A porção precisa ser maior que zero.';
  for (const c of ['p', 'c', 'g']) if (!erros[c] && valores.porcao && valores[c] > valores.porcao) erros[c] = 'Não pode ser maior que a porção.';
  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, valores };
}

const FRANGO_POR_GRAMA = 0.32;
const PROTEINA_DO_OVO = 6.65;
const PROTEINA_DO_COPO_DE_LEITE = 6.5;

/** Traduz a proteína que falta em comida de verdade. */
export function sugerirProteina(falta) {
  if (falta < 3) return null;
  const contar = (cada, um, varios) => { const n = Math.max(1, Math.round(falta / cada)); return `${n} ${n === 1 ? um : varios}`; };
  const ovos = contar(PROTEINA_DO_OVO, 'ovo', 'ovos');
  if (falta >= 25) return `${Math.round(falta / FRANGO_POR_GRAMA / 5) * 5} g de peito de frango grelhado ou ${ovos}`;
  return `${ovos} ou ${contar(PROTEINA_DO_COPO_DE_LEITE, 'copo de leite', 'copos de leite')}`;
}

const FALTA_DEMAIS_PARA_UMA_REFEICAO = 60;
export function dicaDeProteina(falta) {
  const comida = sugerirProteina(falta);
  if (!comida) return null;
  const texto = `Faltam ${Math.round(falta)} g de proteína.`;
  return falta > FALTA_DEMAIS_PARA_UMA_REFEICAO ? `${texto} Divida nas refeições: um filé de frango tem 32 g, e 2 ovos têm 13 g.` : `${texto} É mais ou menos ${comida}.`;
}
