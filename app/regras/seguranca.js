// Limites da seção 7 do projeto. As fontes estão em docs/estudos.md.

export const SAUDE = [
  { id: 'coracao', nome: 'Problema no coração ou pressão alta' },
  { id: 'dorPeito', nome: 'Dor no peito' },
  { id: 'tontura', nome: 'Tontura ou desmaio' },
  { id: 'diabetes', nome: 'Diabetes' },
  { id: 'rim', nome: 'Doença nos rins' },
  { id: 'outraDoenca', nome: 'AVC, epilepsia, câncer em tratamento, ou doença no fígado ou no pulmão' },
  { id: 'cirurgia', nome: 'Cirurgia ou lesão recente' },
  { id: 'supervisao', nome: 'Um médico já disse para eu só treinar acompanhado' },
  { id: 'gravidez', nome: 'Gravidez ou parto recente' },
  { id: 'amamentacao', nome: 'Amamentação' },
  { id: 'transtorno', nome: 'Transtorno alimentar, hoje ou no passado' },
  { id: 'emagrecimento', nome: 'Cirurgia bariátrica, remédio para emagrecer ou dieta passada por profissional' },
  { id: 'semQuerer', nome: 'Emagreci sem querer nos últimos 6 meses' },
];

/** Sobe quando a lista ganha perguntas. Quem respondeu a lista antiga responde de novo antes do próximo treino. */
export const VERSAO_SAUDE = 2;
const IDADE_MINIMA = 14;
const IDADE_DA_AVALIACAO = 70;
const PEDE_LIBERACAO = ['coracao', 'dorPeito', 'tontura', 'gravidez', 'diabetes', 'cirurgia', 'rim', 'outraDoenca', 'semQuerer', 'supervisao'];
const SEM_META_DE_COMIDA = ['gravidez', 'amamentacao', 'diabetes', 'rim', 'transtorno', 'outraDoenca', 'emagrecimento', 'semQuerer'];

export function avaliarSeguranca({ idade, saude, liberado, versaoSaude = VERSAO_SAUDE }) {
  const motivoDieta = idade < 18 ? 'menor' : (SEM_META_DE_COMIDA.find((s) => saude.includes(s)) ?? null);
  const montaTreino = idade >= IDADE_MINIMA;
  const motivoLiberacao = PEDE_LIBERACAO.some((s) => saude.includes(s)) ? 'saude' : idade >= IDADE_DA_AVALIACAO ? 'idade' : null;
  const precisaLiberacao = !liberado && motivoLiberacao !== null;
  const saudeAntiga = versaoSaude < VERSAO_SAUDE;
  return {
    montaTreino,
    podeTreinar: montaTreino && !precisaLiberacao && !saudeAntiga,
    saudeAntiga,
    avisoMenor: montaTreino && idade < 18,
    precisaLiberacao,
    motivoLiberacao,
    calculaDieta: motivoDieta === null,
    motivoDieta,
  };
}
