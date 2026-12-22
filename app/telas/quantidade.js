import { html, useState } from '../lib/preact-htm.js';
import { MAXIMO_G, cabeMais, comoMedida, nutrientes, textoDaMedida } from '../regras/alimentos.js';
import { lerPeso as lerNumero } from '../regras/evolucao.js';
import { numero } from '../textos.js';
import { Campo, Folha } from './comum.js';

/** Escolher quanto comeu, em medida caseira ou em gramas. Serve para adicionar e para corrigir. */
export function Quantidade({ alimento, gramas: iniciais, botao, aoConfirmar, aoFechar, children }) {
  const medidas = alimento.medidas ?? [];
  const conhecida = iniciais ? comoMedida(alimento, iniciais) : medidas.length ? { medida: 0, n: 1 } : null;
  const [qual, setQual] = useState(conhecida?.medida ?? -1);
  const [n, setN] = useState(conhecida?.n ?? 1);
  const [texto, setTexto] = useState(numero(iniciais ?? 100));
  const [erro, setErro] = useState(null);

  const medida = medidas[qual];
  const gramas = medida ? n * medida[2] : lerNumero(texto, MAXIMO_G);
  const valores = nutrientes(alimento, gramas ?? 0);
  const confirmar = () => {
    if (!gramas) return setErro('Escreva a quantidade em gramas, como 150. O máximo é 3.000.');
    aoConfirmar(gramas, medida ? textoDaMedida(medida, n) : null);
  };
  return html`<${Folha} titulo=${alimento.nome} aoFechar=${aoFechar}>
    ${medidas.length > 0 && html`<div class="fichas" role="group" aria-label="Como medir">${[...medidas.map((m) => m[0]), 'gramas'].map((nome, i) => {
      const indice = i < medidas.length ? i : -1;
      return html`<button key=${nome} aria-pressed=${qual === indice} onClick=${() => setQual(indice)}>${nome}</button>`;
    })}</div>`}
    ${medida ? html`<div class="meta"><button class="redondo" aria-label="Menos" disabled=${n <= 0.5} onClick=${() => setN(n - 0.5)}>−</button>
        <div aria-live="polite"><strong>${textoDaMedida(medida, n).split(' ')[0]}</strong><span>${n < 2 ? medida[0] : medida[1]}, uns ${Math.round(gramas)} g</span></div>
        <button class="redondo" aria-label="Mais" disabled=${!cabeMais(medida, n)} onClick=${() => setN(n + 0.5)}>+</button></div>`
      : html`<${Campo} rotulo="Quantidade" unidade="g" valor=${texto} erro=${erro} aoMudar=${(t) => { setTexto(t); setErro(null); }} />`}
    <ul class="numeros quatro"><li><b>${Math.round(valores.p)} g</b> proteína</li><li><b>${Math.round(valores.c)} g</b> carboidrato</li><li><b>${Math.round(valores.g)} g</b> gordura</li><li><b>${Math.round(valores.kcal)}</b> calorias</li></ul>
    <div class="escolhas"><button class="botao" onClick=${confirmar}>${botao}</button>${children}</div><//>`;
}
