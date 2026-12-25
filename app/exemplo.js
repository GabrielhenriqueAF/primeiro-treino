// Perfil fictício para mostrar as telas: abra o app com ?exemplo no endereço. A aba Grupo não aparece nele.
// Nada daqui é salvo no aparelho.
import { hojeLocal, segundaDaSemana, somarDias } from './regras/datas.js';
import { estadoInicial } from './regras/armazenamento.js';
import { nomesDosTreinos } from './regras/plano.js';

const DURACAO = 42 * 60_000;
const feitoNoDia = (treino, i) => {
  const fez = (id, peso) => ({ id, tipo: 'peso', series: [10, 12].map((reps) => ({ reps, peso, em: 0 })) });
  return treino.startsWith('S')
    ? [fez('machine-chest-press', 10 + i), fez('lat-pulldown', 20 + i), fez('machine-seated-row', 20 + i), fez('machine-shoulder-press', 5 + i)]
    : [fez('machine-hip-thrust', 20 + i * 2), fez('leg-press', 40 + i * 5), fez('lying-leg-curl', 15 + i), fez('seated-calf-raise', 20 + i)];
};

export function estadoDeExemplo(hoje = hojeLocal()) {
  const segunda = segundaDaSemana(hoje);
  const semanasAnteriores = [-21, -19, -17, -14, -12, -10, -7, -5, -3].map((n) => somarDias(segunda, n));
  const nestaSemana = [somarDias(hoje, -2)].filter((d) => d >= segunda);
  const datas = [...semanasAnteriores, ...nestaSemana];
  const focos = ['gluteo', 'coxa'];
  const nomes = nomesDosTreinos('A', 4, focos);
  return {
    ...estadoInicial(),
    perfil: { objetivo: 'saude', idade: 30, local: 'A', dias: 4, focos, agenda: { dias: [1, 2, 4, 5], hora: '19:00' }, prazo: 12, inicioCiclo: datas[0], saude: [], liberado: false, incomodos: [], altura: 170, peso: 72, sexo: 'X', rotina: 'sentado', criadoEm: datas[0] },
    checkins: datas,
    sessoes: datas.map((data, i) => ({ data, inicio: 0, fim: DURACAO, treino: nomes[i % nomes.length], status: 'concluida', itens: feitoNoDia(nomes[i % nomes.length], i) })),
    progresso: { 'leg-press': { meta: 12, peso: 40, seriesExtras: 0, dica: 'subir' }, 'machine-chest-press': { meta: 11, peso: 15, seriesExtras: 0, dica: 'manter' } },
    diario: { [hoje]: [{ uid: 'ex', alimento: 'exemplo', nome: 'Exemplo', refeicao: 'almoco', gramas: 100, kcal: 620, p: 42, c: 70, g: 14 }] },
  };
}
