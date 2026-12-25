// Guarda tudo no próprio aparelho. A única coisa que sai é o que a pessoa mostra no grupo, se entrar em um: veja app/grupo.js.

import { agendaServe } from './agenda.js';
import { ESCADAS, FOCOS, GRUPOS, NOME_TREINO, PLANOS, VETOS } from './catalogo.js';
import { PRAZOS } from './ciclo.js';
import { diasEntre } from './datas.js';
import { fotosDaCopia } from './fotos.js';
import { grupoServe } from './grupo.js';
import { maxDias } from './respostas.js';
import { encerrar } from './sessao.js';

/** O primeiro nome do app. Não mude: é onde estão os treinos de quem já usa, e o que identifica as cópias salvas. */
export const CHAVE = 'primeiro-treino';
export const CHAVE_CORROMPIDO = 'primeiro-treino-corrompido';
const VERSAO = 1;

export const estadoInicial = () => ({
  versao: VERSAO,
  perfil: null,
  degraus: Object.fromEntries(Object.keys(ESCADAS).map((e) => [e, 0])),
  progresso: {},
  bloqueados: [],
  preferidos: {},
  checkins: [],
  sessoes: [],
  emAndamento: null,
  diario: {},
  produtos: [],
  grupo: null,
  ultimoBackup: null,
});

const ehObjeto = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const ehData = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
const EXISTE = new Set([...Object.values(GRUPOS).flat().map((x) => x.id), ...Object.values(ESCADAS).flat()]);

const temItens = (s) => ehObjeto(s) && ehData(s.data) && Array.isArray(s.itens) && s.itens.every((i) => ehObjeto(i) && typeof i.id === 'string' && Array.isArray(i.series) && i.series.every(ehObjeto));
const OBJETIVOS = ['gordura', 'musculo', 'saude'];
/** Sem estas respostas não dá para montar treino com segurança: o app pergunta de novo. */
const perfilServe = (p) => ehObjeto(p) && Object.hasOwn(PLANOS, p.local) && [2, 3, 4, 5].includes(p.dias) && Number.isFinite(p.idade)
  && OBJETIVOS.includes(p.objetivo) && Array.isArray(p.saude) && Array.isArray(p.incomodos) && p.incomodos.every((i) => Object.hasOwn(VETOS, i));
/** Perfis da primeira versão não tinham foco, agenda nem prazo. */
const completarPerfil = (p) => ({
  ...p,
  dias: Math.min(p.dias, maxDias(p)),
  focos: Array.isArray(p.focos) ? p.focos.filter((f) => f === 'seios' || Object.hasOwn(FOCOS, f)) : [],
  agenda: agendaServe(p.agenda) && p.dias <= maxDias(p) ? p.agenda : null,
  prazo: PRAZOS.includes(p.prazo) ? p.prazo : null,
  objetivoEscolhido: OBJETIVOS.includes(p.objetivoEscolhido) ? p.objetivoEscolhido : null,
  inicioCiclo: ehData(p.inicioCiclo) ? p.inicioCiclo : null,
  agendaDesde: ehData(p.agendaDesde) ? p.agendaDesde : null,
  versaoSaude: Number.isInteger(p.versaoSaude) ? p.versaoSaude : 1,
});
/** O glúteo já foi parte do grupo "atrás da coxa". */
const DE_GLUTEO = new Set([...GRUPOS.gluteo.map((x) => x.id), ...ESCADAS.quadril]);
const acertarGrupo = (i) => (i.grupo === 'post' && DE_GLUTEO.has(i.id) && !GRUPOS.post.some((x) => x.id === i.id) ? { ...i, grupo: 'gluteo' } : i);
/** Uma troca só vale entre exercícios do mesmo músculo. As antigas entre glúteo e coxa ficaram sem efeito. */
const doMesmoMusculo = (escolhido, vaga) => Object.values(GRUPOS).some((grupo) => {
  const ids = grupo.map((x) => x.id);
  return ids.includes(escolhido) && (ESCADAS[vaga] ?? [vaga]).some((x) => ids.includes(x));
});
const treinoServe = (s) => temItens(s) && Number.isInteger(s.passo) && Number.isFinite(s.inicio) && Number.isFinite(s.ultimoToque)
  && Array.isArray(s.incomodos) && Object.hasOwn(NOME_TREINO, s.treino) && s.itens.every((i) => Number.isInteger(i.previstas) && Object.hasOwn(GRUPOS, i.grupo));

const filtrar = (objeto, serve) => Object.fromEntries(Object.entries(objeto).filter(([k, v]) => serve(v, k)));

/** Completa campos que faltam e tira registros quebrados. Devolve null se o formato não for o esperado. */
function conferir(bruto) {
  if (!ehObjeto(bruto) || bruto.versao !== VERSAO) return null;
  const inicial = estadoInicial();
  const e = { ...inicial, ...bruto };
  const listas = ['bloqueados', 'checkins', 'sessoes', 'produtos'];
  const objetos = ['degraus', 'progresso', 'diario', 'preferidos'];
  if (!listas.every((c) => Array.isArray(e[c])) || !objetos.every((c) => ehObjeto(e[c]))) return null;
  const estado = {
    ...e,
    perfil: perfilServe(e.perfil) ? completarPerfil(e.perfil) : null,
    degraus: { ...inicial.degraus, ...filtrar(e.degraus, (v) => Number.isInteger(v) && v >= 0) },
    progresso: filtrar(e.progresso, ehObjeto),
    preferidos: filtrar(e.preferidos, doMesmoMusculo),
    bloqueados: e.bloqueados.filter((x) => typeof x === 'string'),
    checkins: e.checkins.filter(ehData),
    sessoes: e.sessoes.filter(temItens),
    produtos: e.produtos.filter((p) => ehObjeto(p) && typeof p.id === 'string' && typeof p.nome === 'string'),
    diario: Object.fromEntries(Object.entries(e.diario).filter(([d, v]) => ehData(d) && Array.isArray(v)).map(([d, v]) => [d, v.filter((i) => ehObjeto(i) && i.gramas > 0)])),
    emAndamento: treinoServe(e.emAndamento) ? { ...e.emAndamento, itens: e.emAndamento.itens.map(acertarGrupo) } : null,
    grupo: grupoServe(e.grupo),
    ultimoBackup: ehData(e.ultimoBackup) ? e.ultimoBackup : null,
  };
  const sumiu = estado.emAndamento?.itens.some((i) => !EXISTE.has(i.id));
  return sumiu ? encerrar(estado, new Date(estado.emAndamento.ultimoToque)) : estado;
}

const lerJson = (texto) => {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
};

export function carregar(storage) {
  let bruto;
  try {
    bruto = storage.getItem(CHAVE);
  } catch {
    return { estado: estadoInicial(), problema: { tipo: 'indisponivel' } };
  }
  if (bruto == null) return { estado: estadoInicial(), problema: null };
  const estado = conferir(lerJson(bruto));
  if (estado) return { estado, problema: null };
  salvarTexto(storage, CHAVE_CORROMPIDO, bruto);
  return { estado: estadoInicial(), problema: { tipo: 'corrompido', bruto } };
}

function salvarTexto(storage, chave, texto) {
  try {
    storage.setItem(chave, texto);
    return true;
  } catch {
    return false;
  }
}

export const salvar = (storage, estado) => salvarTexto(storage, CHAVE, JSON.stringify(estado));

/** Só de tocar em localStorage, alguns navegadores com bloqueio dão erro. */
export function abrirGuarda(janela) {
  try {
    return janela.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Guarda o estado e percebe quando outra janela do app salvou depois desta.
 * No Android, a aba do navegador e o app da tela inicial dividem os mesmos dados.
 */
export function criarCofre(storage) {
  let visto = null;
  const ler = () => { try { return storage.getItem(CHAVE); } catch { return null; } };
  return {
    abrir() {
      visto = ler();
      return carregar(storage);
    },
    guardar(estado) {
      const texto = JSON.stringify(estado);
      if (!salvarTexto(storage, CHAVE, texto)) return false;
      visto = texto;
      return true;
    },
    /** O que outra janela salvou desde a última leitura, ou null. */
    novidade() {
      const texto = ler();
      if (texto === null || texto === visto) return null;
      visto = texto;
      return conferir(lerJson(texto));
    },
  };
}

/** As fotos só entram quando a pessoa pede: a cópia pode acabar em outro lugar, como o e-mail. */
export const gerarBackup = (estado, agora = new Date(), fotos = []) => JSON.stringify({ app: CHAVE, geradoEm: agora.toISOString(), estado, ...(fotos.length && { fotos }) }, null, 1);

const DIAS_SEM_COPIA = 30;
export function lembrarCopia({ sessoes, ultimoBackup, perfil }, hoje) {
  const desde = ultimoBackup ?? perfil.criadoEm;
  return sessoes.length > 0 && (!desde || diasEntre(desde, hoje) >= DIAS_SEM_COPIA);
}

export function lerBackup(texto) {
  const arquivo = lerJson(texto);
  if (!ehObjeto(arquivo) || arquivo.app !== CHAVE) return { ok: false, erro: 'Este arquivo não é uma cópia deste app.' };
  const estado = conferir(arquivo.estado);
  if (!estado) return { ok: false, erro: 'A cópia está incompleta ou foi feita em outra versão do app.' };
  const diasDeComida = Object.values(estado.diario).filter((d) => d.length).length;
  return { ok: true, estado, fotos: fotosDaCopia(arquivo.fotos), resumo: { treinos: estado.sessoes.length, presencas: estado.checkins.length, diasDeComida } };
}
