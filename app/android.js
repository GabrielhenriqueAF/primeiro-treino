// Dentro do APK o app roda num navegador embutido. O Android empresta o que esse navegador não faz sozinho:
// salvar arquivo, manter a tela acesa, pintar as barras do celular e abrir o calendário.
// O outro lado desta conversa está em android/java/.../Principal.java.
const ponte = () => globalThis.GymlingAndroid;

export const noApk = () => !!ponte();
export const telaAcesa = (sim) => { ponte()?.telaAcesa(sim); };
export const corDasBarras = (cor, escuro) => { ponte()?.cor(cor, escuro); };
export const abrirCalendario = ({ inicio, fim, regra }) => { ponte().calendario(String(inicio), String(fim), regra); };

/** A foto tirada já está guardada no app: o Android pode apagar a dele. */
export const fotoGuardada = () => { ponte()?.fotoGuardada(); };

let aoSalvar = null;
/** Abre a tela "salvar em..." do celular. Responde true só depois que o arquivo foi gravado. */
export function salvarNoAndroid(texto, nome, tipo) {
  aoSalvar?.(false); // só dá para salvar um por vez: o pedido anterior foi abandonado
  return new Promise((ok) => {
    aoSalvar = ok;
    ponte().salvar(nome, tipo, texto);
  });
}

/** O que o Android chama deste lado. */
export function ligarAndroid() {
  globalThis.gymlingSalvou = (deuCerto) => { aoSalvar?.(deuCerto); aoSalvar = null; };
  /** Botão Voltar do celular: fecha a janela aberta, se houver. Sem janela, o Android volta de tela. */
  globalThis.gymlingVoltar = () => {
    const janela = [...document.querySelectorAll('dialog[open]')].at(-1);
    janela?.dispatchEvent(new Event('cancel', { cancelable: true }));
    return !!janela;
  };
}
