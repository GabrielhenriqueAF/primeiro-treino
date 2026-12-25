// O estado do app em um lugar só. Toda mudança passa por mudar(), que salva e avisa as telas.
import { useEffect, useState } from './lib/preact-htm.js';
import { estadoDeExemplo } from './exemplo.js';
import { CHAVE, abrirGuarda, criarCofre } from './regras/armazenamento.js';
import { encerrarSeParada } from './regras/sessao.js';

export const EXEMPLO = new URLSearchParams(location.search).has('exemplo');

const cofre = criarCofre(EXEMPLO ? null : abrirGuarda(window));
const inicio = EXEMPLO ? { estado: estadoDeExemplo(), problema: null } : cofre.abrir();
let estado = encerrarSeParada(inicio.estado, new Date());
let salvando = inicio.problema?.tipo !== 'indisponivel';
const ouvintes = new Set();

export const problemaAoAbrir = inicio.problema;
export const estadoAtual = () => estado;

const avisarTelas = () => ouvintes.forEach((avisar) => avisar({}));
/** Se outra janela do app salvou depois desta, o que vale é o dela. */
const sincronizar = () => { estado = cofre.novidade() ?? estado; };

export function mudar(fn) {
  const antes = estado;
  sincronizar();
  const novo = fn(estado);
  if (novo !== estado) {
    estado = novo;
    salvando = EXEMPLO || cofre.guardar(estado);
  }
  if (estado !== antes) avisarTelas();
  return estado;
}

const passoDo = ({ emAndamento: s }) => (s ? `${s.inicio}/${s.passo}` : '');
/** Para o treino em andamento: se ele mudou em outra janela, o toque só atualiza a tela. */
export function mudarTreino(fn) {
  const passo = passoDo(estado);
  return mudar((e) => (passoDo(e) === passo ? fn(e) : e));
}

/** O celular reabre o app sem recarregar. Confere o relógio, a data e as outras janelas. */
function conferirAgora() {
  mudar((e) => encerrarSeParada(e, new Date()));
  avisarTelas();
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && conferirAgora());
addEventListener('pageshow', (e) => e.persisted && conferirAgora());
addEventListener('storage', (e) => (e.key === CHAVE || e.key === null) && conferirAgora());

/** Para quem precisa saber das mudanças sem ser uma tela. */
export const ouvir = (fn) => { ouvintes.add(fn); };

export function usarLoja() {
  const [, avisar] = useState({});
  useEffect(() => {
    ouvintes.add(avisar);
    return () => ouvintes.delete(avisar);
  }, []);
  return { estado, salvando };
}
