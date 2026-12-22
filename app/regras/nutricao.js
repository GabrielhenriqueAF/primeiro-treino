// Metas do dia (seção 6.1 do projeto). É uma estimativa, não uma dieta. Os motivos de cada número estão em docs/estudos.md.

import { avaliarSeguranca } from './seguranca.js';

const SEXO = { M: 5, F: -161, X: (5 - 161) / 2 };
const ROTINA = { sentado: 1.4, pe: 1.55, pesado: 1.7 };
const PROTEINA_POR_KG = { gordura: 1.6, musculo: 1.6, saude: 1.2 };
const PISO = { M: 1500, F: 1200, X: 1200 };
const CORTE = 0.15;
const CORTE_MAXIMO = 500;
const SOBRA = 0.1;
const IMC_ABAIXO = 18.5;

const multiplo = (n, de) => Math.round(n / de) * de;

/** Por que esta pessoa não deve comer menos por conta própria. null quando pode. */
function porQueNaoCortar({ idade, focos = [], objetivoEscolhido }, imc, precisaLiberacao) {
  if (idade >= 65) return 'idade';
  if (imc < 20 || (idade >= 60 && imc <= 22)) return 'pesoBaixo';
  if (precisaLiberacao) return 'esperaMedico';
  // "Diminuir os seios" muda o objetivo sozinho. Com peso normal, só corta quem também pediu para emagrecer.
  return focos.includes('seios') && objetivoEscolhido !== 'gordura' && imc < 25 ? 'pesoNormal' : null;
}

export function calcularMetas(perfil) {
  const { idade, altura, peso, sexo, rotina, objetivo } = perfil;
  const { calculaDieta, motivoDieta, precisaLiberacao, saudeAntiga } = avaliarSeguranca(perfil);
  if (!calculaDieta) return { ok: false, motivo: motivoDieta };
  if (saudeAntiga) return { ok: false, motivo: 'saudeAntiga' };
  if (!altura || !peso || !sexo || !rotina) return { ok: false, motivo: 'faltamDados' };

  const metros = altura / 100;
  const imc = peso / metros ** 2;
  const semCorte = objetivo === 'gordura' ? porQueNaoCortar(perfil, imc, precisaLiberacao) : null;
  const objetivoUsado = semCorte ? 'saude' : objetivo;
  const semSobra = objetivo === 'musculo' && imc >= 25;
  const repouso = 10 * peso + 6.25 * altura - 5 * idade + SEXO[sexo];
  const manter = repouso * ROTINA[rotina];
  let alvo = manter;
  if (objetivoUsado === 'gordura') {
    const cortado = manter - Math.min(manter * CORTE, CORTE_MAXIMO);
    alvo = Math.min(manter, Math.max(cortado, repouso, PISO[sexo]));
  } else if (objetivoUsado === 'musculo' && !semSobra) alvo = manter * (1 + SOBRA);

  const corte = Math.max(0, Math.round((1 - alvo / manter) * 100));
  const kcal = multiplo(alvo, 50);
  const pesoReferencia = Math.min(peso, 25 * metros ** 2);
  const proteina = multiplo(PROTEINA_POR_KG[objetivoUsado] * pesoReferencia, 5);
  const gordura = multiplo((kcal * 0.3) / 9, 5);
  const carbo = multiplo((kcal - proteina * 4 - gordura * 9) / 4, 5);
  return { ok: true, kcal, proteina, gordura, carbo, objetivoUsado, semCorte, semSobra, corte, pesoAbaixo: imc < IMC_ABAIXO, repouso: Math.round(repouso) };
}
