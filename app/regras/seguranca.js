// Limites da seção 7 do projeto.

export const SAUDE = [
  { id: 'coracao', nome: 'Problema no coração ou pressão alta' },
  { id: 'dorPeito', nome: 'Dor no peito' },
  { id: 'tontura', nome: 'Tontura ou desmaio' },
  { id: 'gravidez', nome: 'Gravidez ou parto recente' },
  { id: 'amamentacao', nome: 'Amamentação' },
  { id: 'diabetes', nome: 'Diabetes' },
  { id: 'rim', nome: 'Doença nos rins' },
  { id: 'cirurgia', nome: 'Cirurgia ou lesão recente' },
  { id: 'transtorno', nome: 'Transtorno alimentar, hoje ou no passado' },
];

const IDADE_MINIMA = 14;
const PEDE_LIBERACAO = ['coracao', 'dorPeito', 'tontura', 'gravidez', 'diabetes', 'cirurgia'];
const SEM_META_DE_COMIDA = ['gravidez', 'amamentacao', 'diabetes', 'rim', 'transtorno'];

export function avaliarSeguranca({ idade, saude, liberado }) {
  const motivoDieta = idade < 18 ? 'menor' : (SEM_META_DE_COMIDA.find((s) => saude.includes(s)) ?? null);
  const montaTreino = idade >= IDADE_MINIMA;
  const precisaLiberacao = !liberado && PEDE_LIBERACAO.some((s) => saude.includes(s));
  return {
    montaTreino,
    podeTreinar: montaTreino && !precisaLiberacao,
    avisoMenor: montaTreino && idade < 18,
    precisaLiberacao,
    calculaDieta: motivoDieta === null,
    motivoDieta,
  };
}
