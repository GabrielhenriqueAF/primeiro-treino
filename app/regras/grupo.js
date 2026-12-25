// O grupo de amigos: código de convite, ranking e o que pode sair do celular.
// A conversa com o servidor fica em app/nuvem.js, e quem coordena é app/grupo.js.

import { hojeLocal, paraDate, segundaDaSemana, somarDias } from './datas.js';

export const LIMITES = { nome: 30, apelido: 20, pessoas: 50 };
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789'; // sem i, l, o, 0 e 1, que se confundem
const CODIGO = /^[a-hjkmnp-z2-9]{10}$/;

/** Dados de menor de idade na internet pedem regras bem mais rígidas. Por cautela, o grupo é só para adultos. */
export const podeGrupo = (idade) => idade >= 18;

/** O código é a chave do grupo: quem tem, entra. Por isso é sorteado, e não escolhido. */
export function novoCodigo() {
  let codigo = '';
  while (codigo.length < 10) {
    for (const n of crypto.getRandomValues(new Uint8Array(16))) if (n < LETRAS.length * 8 && codigo.length < 10) codigo += LETRAS[n % LETRAS.length];
  }
  return codigo;
}
export const formatarCodigo = (c) => `${c.slice(0, 5)}-${c.slice(5)}`;
/** Aceita o link inteiro, o código ou o código digitado com espaço e traço. */
export function lerCodigo(texto) {
  const t = String(texto ?? '').toLowerCase();
  const limpo = (t.match(/#grupo\/([a-z0-9-]+)/)?.[1] ?? t).replace(/[\s-]/g, '');
  return CODIGO.test(limpo) ? limpo : null;
}

export function lerNome(texto, limite) {
  const limpo = String(texto ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
  return limpo && limpo.length <= limite ? limpo : null;
}

const ehDia = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && hojeLocal(paraDate(d)) === d;
const inicioDo = { semana: segundaDaSemana, mes: (hoje) => `${hoje.slice(0, 7)}-01` };

/** O grupo só precisa da semana e do mês. O resto do histórico não sai do celular. */
export function diasParaEnviar(checkins, hoje) {
  const desde = [inicioDo.semana(hoje), inicioDo.mes(hoje)].sort()[0];
  return checkins.filter((d) => d >= desde && d <= hoje);
}

/** Confere o que veio do servidor. O que estiver com defeito fica de fora. */
export function lerGrupo(g) {
  if (typeof g?.nome !== 'string' || typeof g.dono !== 'string' || typeof g.pessoas !== 'object' || !g.pessoas) return null;
  const pessoas = Object.entries(g.pessoas).filter(([, p]) => typeof p?.apelido === 'string' && Array.isArray(p.dias))
    .map(([uid, p]) => ({ uid, apelido: p.apelido, dias: p.dias.filter(ehDia), desde: ehDia(p.desde) ? p.desde : '9999-12-31' }));
  return { nome: g.nome, dono: g.dono, pessoas };
}

/** Quem mais foi vem primeiro. Quem foi igual divide o lugar. */
export function ranking(pessoas, periodo, hoje, eu) {
  const desde = inicioDo[periodo](hoje);
  const segunda = segundaDaSemana(hoje);
  const lista = pessoas.map(({ uid, apelido, dias }) => {
    const foi = new Set(dias.filter((d) => ehDia(d) && d >= desde && d <= hoje));
    return { uid, apelido, eu: uid === eu, total: foi.size, foiHoje: foi.has(hoje), marcas: Array.from({ length: 7 }, (_, i) => foi.has(somarDias(segunda, i))) };
  }).sort((a, b) => b.total - a.total || a.apelido.localeCompare(b.apelido, 'pt-BR'));
  return lista.map((p) => ({ lugar: 1 + lista.filter((x) => x.total > p.total).length, ...p }));
}

/** Quem assume o grupo quando o dono sai. null quando não sobra ninguém. */
export const proximoDono = ({ pessoas }, saindo) => pessoas.filter((p) => p.uid !== saindo).sort((a, b) => a.desde.localeCompare(b.desde) || a.uid.localeCompare(b.uid))[0]?.uid ?? null;

const ehTexto = (t, max) => typeof t === 'string' && t.length > 0 && t.length <= max;
/** O que fica guardado neste aparelho para voltar ao grupo. null quando não dá para usar. */
export const grupoServe = (g) => (typeof g?.codigo === 'string' && CODIGO.test(g.codigo) && ehTexto(g.nome, LIMITES.nome) && ehTexto(g.apelido, LIMITES.apelido)
  && ehTexto(g.conta?.uid, 128) && ehTexto(g.conta.renovar, 4096) ? g : null);
