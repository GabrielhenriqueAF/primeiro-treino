// Perfil fictício para mostrar as telas: abra o app com ?exemplo no endereço.
// Nada daqui é salvo no aparelho.
import { hojeLocal, segundaDaSemana, somarDias } from './regras/datas.js';
import { estadoInicial } from './regras/armazenamento.js';

export function estadoDeExemplo(hoje = hojeLocal()) {
  const segunda = segundaDaSemana(hoje);
  const semanasAnteriores = [-21, -19, -17, -14, -12, -10, -7, -5, -3].map((n) => somarDias(segunda, n));
  const nestaSemana = [somarDias(hoje, -2)].filter((d) => d >= segunda);
  const datas = [...semanasAnteriores, ...nestaSemana];
  return {
    ...estadoInicial(),
    perfil: { objetivo: 'saude', idade: 30, local: 'A', dias: 3, saude: [], liberado: false, incomodos: [], altura: 170, peso: 72, sexo: 'X', rotina: 'sentado', criadoEm: datas[0] },
    checkins: datas,
    sessoes: datas.map((data, i) => ({ data, inicio: 0, fim: 0, treino: i % 2 ? 'B' : 'A', status: 'concluida', itens: [] })).slice(datas.length % 2 ? 1 : 0),
    progresso: { 'leg-press': { meta: 12, peso: 40, seriesExtras: 0, dica: 'subir' }, 'machine-chest-press': { meta: 11, peso: 15, seriesExtras: 0, dica: 'manter' } },
    diario: { [hoje]: [{ uid: 'ex', alimento: 'exemplo', nome: 'Exemplo', refeicao: 'almoco', gramas: 100, kcal: 620, p: 42, c: 70, g: 14 }] },
  };
}
