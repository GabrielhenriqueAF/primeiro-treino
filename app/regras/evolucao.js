// Quanto fazer hoje e o que muda no próximo treino (seção 5.3 do projeto).

const FAIXA = {
  peso: { inicio: 10, passo: 1, teto: 12 },
  corpo: { inicio: 8, passo: 1, teto: 15, passoFacil: 3 },
  tempo: { inicio: 20, passo: 5, teto: 45, passoFacil: 10 },
};
/** Exercícios muito difíceis têm a própria faixa, na ficha. */
const faixaDe = (ficha) => ({ ...FAIXA[ficha.tipo], ...ficha.faixa });
const MINIMO_COM_PESO = 8;
const MAXIMO_DE_SERIES = 4;

/** '12,5' vira 12.5. O que não for um peso possível vira null. */
export function lerPeso(texto, maximo = 1000) {
  const limpo = String(texto ?? '').trim().replace(/\s*kg$/i, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
  const n = Number(limpo);
  return n <= maximo ? n : null;
}

export const prescrever = (ficha, progresso, seriesBase) => ({
  series: Math.min(MAXIMO_DE_SERIES, seriesBase + (progresso?.seriesExtras ?? 0)),
  meta: progresso?.meta ?? faixaDe(ficha).inicio,
  tipo: ficha.tipo,
  peso: progresso?.peso ?? null,
  dica: progresso?.dica ?? 'inicio',
  ...(ficha.ajuda && { ajuda: true }),
});

/** Ao passar para uma carga mais difícil que a última, a meta do dia volta para 8. No gráviton, mais difícil é menos peso. */
export function metaParaPeso(ficha, { meta, peso }, pesoAgora) {
  if (ficha.tipo !== 'peso' || peso == null || pesoAgora == null) return meta;
  const ficouMaisDificil = ficha.ajuda ? pesoAgora < peso : pesoAgora > peso;
  return ficouMaisDificil ? MINIMO_COM_PESO : meta;
}

/** Peso que já vem escrito no campo. Fica em branco quando a dica pede um peso diferente do último. */
export function pesoSugerido({ series }, progresso, retorno) {
  if (series.length) return series.at(-1).peso;
  return retorno || ['subir', 'descer'].includes(progresso?.dica) ? null : (progresso?.peso ?? null);
}

/** Repetições para mostrar agora. Se a dica é subir o peso, já aparece a meta menor. */
export function metaDeHoje(ficha, { meta }, progresso, pesoAgora, retorno) {
  if (ficha.tipo === 'peso' && pesoAgora === null && progresso?.dica === 'subir' && !retorno) return MINIMO_COM_PESO;
  return metaParaPeso(ficha, { meta, peso: progresso?.peso ?? null }, pesoAgora);
}

export function evoluir(ficha, progresso, item, temProximoDegrau) {
  const { passo, teto, passoFacil } = faixaDe(ficha);
  const pesoAnterior = progresso?.peso ?? null;
  const pesoUsado = item.series.findLast((s) => s.peso != null)?.peso ?? pesoAnterior;
  const meta = metaParaPeso(ficha, { meta: item.meta, peso: pesoAnterior }, pesoUsado);
  const novo = { meta, peso: pesoUsado, seriesExtras: progresso?.seriesExtras ?? 0, dica: 'manter' };
  const dificil = item.sensacao === 'dificil';
  const cumpriu = item.series.length >= item.previstas && item.series.every((s) => s.reps >= meta);

  if (ficha.tipo === 'peso' && dificil && item.series.some((s) => s.reps < MINIMO_COM_PESO)) return { progresso: { ...novo, dica: 'descer' }, oferecerDegrau: false };
  if (dificil || !cumpriu) return { progresso: novo, oferecerDegrau: false };
  if (ficha.tipo === 'peso') {
    return { progresso: meta < teto ? { ...novo, meta: Math.min(teto, meta + passo) } : { ...novo, dica: 'subir' }, oferecerDegrau: false };
  }
  // Sem peso para aumentar, o treino só continua puxado se a meta acompanhar o que a pessoa já consegue (docs/estudos.md, calistenia).
  const consegue = Math.min(...item.series.map((s) => s.reps));
  if (Math.max(meta, consegue) < teto) {
    const proxima = Math.max(meta + (item.sensacao === 'facil' ? passoFacil : passo), consegue);
    return { progresso: { ...novo, meta: Math.min(teto, proxima) }, oferecerDegrau: false };
  }
  const noTeto = { ...novo, meta: Math.max(meta, teto) };
  if (temProximoDegrau) return { progresso: noTeto, oferecerDegrau: true };
  return { progresso: maisTrabalho(noTeto, item.previstas), oferecerDegrau: false };
}

/** Quando não há versão mais difícil: uma série a mais e, no limite, mais devagar. */
export const maisTrabalho = (progresso, seriesDeHoje) =>
  seriesDeHoje < MAXIMO_DE_SERIES ? { ...progresso, seriesExtras: progresso.seriesExtras + 1 } : { ...progresso, dica: 'devagar' };
