// Metas do dia (seção 6.1 do projeto). É uma estimativa, não uma dieta.

import { avaliarSeguranca } from './seguranca.js';

const SEXO = { M: 5, F: -161, X: (5 - 161) / 2 };
const ROTINA = { sentado: 1.4, pe: 1.55, pesado: 1.7 };
const AJUSTE = { gordura: 0.85, musculo: 1.1, saude: 1 };
const PROTEINA_POR_KG = { gordura: 1.8, musculo: 1.6, saude: 1.2 };
const PISO = { M: 1500, F: 1200, X: 1200 };

const multiplo = (n, de) => Math.round(n / de) * de;

export function calcularMetas(perfil) {
  const { idade, altura, peso, sexo, rotina, objetivo } = perfil;
  const { calculaDieta, motivoDieta } = avaliarSeguranca(perfil);
  if (!calculaDieta) return { ok: false, motivo: motivoDieta };
  if (!altura || !peso || !sexo || !rotina) return { ok: false, motivo: 'faltamDados' };

  const metros = altura / 100;
  const objetivoUsado = objetivo === 'gordura' && peso / metros ** 2 < 18.5 ? 'saude' : objetivo;
  const repouso = 10 * peso + 6.25 * altura - 5 * idade + SEXO[sexo];
  const alvo = repouso * ROTINA[rotina] * AJUSTE[objetivoUsado];
  const kcal = multiplo(Math.max(alvo, repouso, PISO[sexo]), 10);
  const pesoReferencia = Math.min(peso, 25 * metros ** 2);
  const proteina = multiplo(PROTEINA_POR_KG[objetivoUsado] * pesoReferencia, 5);
  const gordura = multiplo((kcal * 0.3) / 9, 5);
  const carbo = multiplo((kcal - proteina * 4 - gordura * 9) / 4, 5);
  return { ok: true, kcal, proteina, gordura, carbo, objetivoUsado, repouso: Math.round(repouso) };
}
