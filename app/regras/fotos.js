// As fotos de antes e depois: que posições pedir, como comparar e o que aceitar de uma cópia.
// Guardar e apagar fica em app/fotos.js.

import { FOCOS } from './catalogo.js';
import { hojeLocal, paraDate } from './datas.js';

/** As três posições que mostram o corpo todo. */
export const VISTAS = { frente: 'De frente', lado: 'De lado', tras: 'De costas' };
/** As costas não entram aqui: a posição de costas já mostra. */
export const OUTRAS_PARTES = Object.keys(FOCOS).filter((f) => f !== 'costas');
export const PARTES = { ...VISTAS, ...Object.fromEntries(OUTRAS_PARTES.map((f) => [f, FOCOS[f].nome])) };

const MOSTRAM = {
  gluteo: ['lado', 'tras'], coxa: ['frente', 'lado'], costas: ['tras'], peito: ['frente', 'lado'],
  ombro: ['frente', 'tras'], braco: ['frente', 'lado'], abdomen: ['frente', 'lado'], seios: ['frente', 'lado'],
};
export const apareceEm = (foco, vista) => !!MOSTRAM[foco]?.includes(vista);
/** As posições em que o destaque da pessoa aparece melhor. Sem destaque, as três. */
export const vistasDoFoco = (focos) => Object.keys(VISTAS).filter((v) => !focos.length || focos.some((f) => apareceEm(f, v)));

/** Foto do corpo é coisa de adulto: para menores, o app nem oferece. Sem idade ainda, o quiz conta com a pergunta. */
export const podeTirarFotos = (idade) => (idade ?? 18) >= 18;

/** Uma foto de cada parte por dia: tirar de novo no mesmo dia troca a anterior. */
export const idDaFoto = (parte, data) => `${parte}-${data}`;

const ordem = Object.keys(PARTES);
const antiga = (a, b) => a.data.localeCompare(b.data);
export const daParte = (fotos, parte) => fotos.filter((f) => f.parte === parte).sort(antiga);
export const partesParaComparar = (fotos) => ordem.filter((p) => daParte(fotos, p).length > 1);
export const porData = (fotos) => [...new Set(fotos.map((f) => f.data))].sort().reverse()
  .map((data) => [data, fotos.filter((f) => f.data === data).sort((a, b) => ordem.indexOf(a.parte) - ordem.indexOf(b.parte))]);

/** O tamanho em que a foto é guardada, para não encher o celular. */
export function medidas(largura, altura, limite) {
  const escala = Math.min(1, limite / Math.max(largura, altura));
  return [largura, altura].map((n) => Math.max(1, Math.round(n * escala)));
}

const ehDia = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && hojeLocal(paraDate(d)) === d;
/** Todo JPEG em base64 começa com /9j/. */
const ehJpeg = (t) => typeof t === 'string' && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(t);
/** As fotos de uma cópia que dá para usar. O que veio com defeito fica de fora. */
export const fotosDaCopia = (lista) => (Array.isArray(lista) ? lista : [])
  .filter((f) => typeof f?.parte === 'string' && Object.hasOwn(PARTES, f.parte) && ehDia(f.data) && ehJpeg(f.jpeg))
  .map(({ parte, data, jpeg }) => ({ parte, data, jpeg }));
