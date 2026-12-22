// Em que celular e navegador o app está aberto. Serve para ensinar a instalar.

const DENTRO_DE_OUTRO_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|BytedanceWebview|Snapchat|LinkedInApp|; wv\)/i;

export function reconhecer({ userAgent = '', maxTouchPoints = 0, standalone = false }, emJanelaPropria = false) {
  const noApk = /GymlingAndroid\//.test(userAgent); // o nosso APK, que também usa um navegador embutido
  return {
    // O iPad se apresenta como Mac, mas tem tela de toque.
    iphone: /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1),
    dentroDeOutroApp: !noApk && DENTRO_DE_OUTRO_APP.test(userAgent),
    instalado: noApk || standalone === true || emJanelaPropria,
  };
}

export const esteAparelho = () => reconhecer(navigator, matchMedia('(display-mode: standalone)').matches);

let convite = null;
/** No Android, o navegador avisa quando dá para instalar com um toque. */
export function guardarConvite() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; });
  addEventListener('appinstalled', () => { convite = null; });
}
export const temConvite = () => convite !== null;
export async function instalar() {
  const c = convite;
  convite = null;
  await c?.prompt();
}
