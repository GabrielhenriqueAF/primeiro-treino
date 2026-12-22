import { corDasBarras } from './android.js';

export const TEMAS = [['auto', 'Igual ao celular'], ['claro', 'Claro'], ['escuro', 'Escuro']];
const CHAVE = 'primeiro-treino-tema';
const validar = (valor) => TEMAS.some(([tema]) => tema === valor) ? valor : 'auto';

export function temaAtual() {
  try {
    return validar(localStorage.getItem(CHAVE));
  } catch {
    return 'auto';
  }
}

function atualizarCor() {
  const estilo = getComputedStyle(document.documentElement);
  const cor = estilo.getPropertyValue('--fundo').trim();
  document.querySelector('meta[name="theme-color"]').content = cor;
  corDasBarras(cor, estilo.colorScheme === 'dark');
}

function aplicar(tema) {
  document.documentElement.dataset.tema = tema;
  atualizarCor();
  return tema;
}

export function mudarTema(valor) {
  const tema = validar(valor);
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    return aplicar('auto');
  }
  return aplicar(tema);
}

export function iniciarTema() {
  aplicar(temaAtual());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (document.documentElement.dataset.tema === 'auto') atualizarCor();
  });
}
