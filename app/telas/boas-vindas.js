import { html, useState } from '../lib/preact-htm.js';
import { esteAparelho } from '../aparelho.js';
import { participacao } from '../grupo.js';
import { usarLoja } from '../loja.js';
import { formatarCodigo, lerCodigo } from '../regras/grupo.js';
import { Animacao, Titulo, ir } from './comum.js';
import { Perguntas } from './perguntas.js';

export const PassosDoIphone = () => html`<ol class="lista-passos"><li><span>Toque em <b>Compartilhar</b>, o quadrado com uma seta para cima.</span></li>
  <li><span>Escolha <b>Adicionar à Tela de Início</b>.</span></li><li><span>Toque em <b>Adicionar</b>. Depois, abra o app pelo ícone novo.</span></li></ol>`;

export function BoasVindas() {
  const { estado } = usarLoja();
  const [etapa, setEtapa] = useState('inicio');
  const { iphone, instalado, dentroDeOutroApp } = esteAparelho();
  // Quem chegou por um convite responde às perguntas primeiro e cai no grupo depois.
  const [convite] = useState(() => participacao && location.hash.startsWith('#grupo/') && lerCodigo(location.hash));

  if (etapa === 'perguntas') return html`<${Perguntas} estado=${estado} aoSair=${() => setEtapa('inicio')} aoTerminar=${() => ir(convite ? `grupo/${convite}` : 'hoje')} />`;
  if (etapa === 'navegador')
    return html`<main class="pergunta"><${Titulo}>Abra no navegador do celular<//>
      <p class="apoio">Você está dentro de outro app, e aqui seus treinos podem se perder.</p>
      <ol class="lista-passos"><li><span>Toque nos três pontinhos, no canto da tela.</span></li><li><span>Escolha <b>Abrir no navegador</b>.</span></li></ol>
      <button class="botao texto" onClick=${() => setEtapa('perguntas')}>Continuar aqui mesmo</button></main>`;
  if (etapa === 'instalar')
    return html`<main class="pergunta"><${Titulo}>Primeiro, coloque o app na tela inicial<//>
      <p class="apoio">No iPhone, faça isso antes de responder. O app da tela inicial guarda os dados separado do Safari.</p>
      <${PassosDoIphone} />
      ${convite && html`<p class="aviso">Guarde o código do seu convite: <b>${formatarCodigo(convite)}</b>. No app instalado, use ele na aba Grupo.</p>`}
      <button class="botao texto" onClick=${() => setEtapa('perguntas')}>Continuar sem instalar</button>
      <p class="apoio pequeno">Sem instalar, o Safari pode apagar seus treinos depois de alguns dias sem uso.</p></main>`;

  const comecar = () => setEtapa(dentroDeOutroApp ? 'navegador' : iphone && !instalado ? 'instalar' : 'perguntas');
  return html`<main class="boas-vindas"><p class="nome-do-app"><img src="./icones/icone.svg" alt="" width="40" height="40" />Gymling</p><${Animacao} id="leg-press" nome="Leg press" />
    <div>${convite && html`<p class="aviso">Chamaram você para um grupo. Monte seu treino e o convite aparece no final.</p>`}<h1>Nunca treinou? Comece por aqui.</h1>
      <p class="apoio">Na academia ou em casa, o app diz o que fazer, mostra o movimento e conta as séries com você.</p>
      <button class="botao" onClick=${comecar}>Montar meu treino</button>
      <p class="apoio pequeno">Sem cadastro. Seus dados ficam neste aparelho.</p></div></main>`;
}
