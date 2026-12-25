// Liga o grupo ao app. Só o apelido e os dias de treino desta semana e deste mês saem do aparelho, e só para quem entra em um grupo.
import { FIREBASE, SITE } from './dados/firebase.js';
import { noApk } from './android.js';
import { EXEMPLO, estadoAtual, mudar, ouvir } from './loja.js';
import { criarNuvem, enderecosDaNuvem } from './nuvem.js';
import { criarParticipacao } from './participar.js';
import { hojeLocal } from './regras/datas.js';

const enderecos = EXEMPLO ? null : enderecosDaNuvem(location, FIREBASE);
/** null enquanto não há servidor: a aba Grupo nem aparece. */
export const participacao = enderecos && criarParticipacao({ nuvem: criarNuvem(enderecos), ler: estadoAtual, mudar, hoje: hojeLocal });

export const linkDoConvite = (codigo) => `${noApk() ? SITE : location.origin + location.pathname}#grupo/${codigo}`;

/** Toda vez que uma presença muda, ela vai para o grupo. Se faltou internet, vai quando a conexão ou a pessoa voltar. */
export function ligarGrupo() {
  if (!participacao) return;
  ouvir(() => participacao.enviar());
  addEventListener('online', () => participacao.enviar(true));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && participacao.enviar(true));
  participacao.enviar(true);
}
