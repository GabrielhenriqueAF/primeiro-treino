import { noApk, salvarNoAndroid } from '../android.js';
import { esteAparelho } from '../aparelho.js';

/** Entrega um arquivo à pessoa: pela tela de compartilhar do celular ou como download. */
export async function entregarArquivo(texto, nome, tipo = 'application/json') {
  if (noApk()) return salvarNoAndroid(texto, nome, tipo);
  const arquivo = new File([texto], nome, { type: tipo });
  if (esteAparelho().iphone && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
      return true;
    } catch {
      return false; // a pessoa desistiu
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return true;
}
