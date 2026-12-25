import { html, render, useEffect, useErrorBoundary, useState } from './lib/preact-htm.js';
import { ligarAndroid } from './android.js';
import { guardarConvite } from './aparelho.js';
import { FICHAS } from './dados/exercicios.js';
import { apagarFotos } from './fotos.js';
import { ligarGrupo, participacao } from './grupo.js';
import { estadoAtual, mudar, problemaAoAbrir, usarLoja } from './loja.js';
import { estadoInicial, gerarBackup } from './regras/armazenamento.js';
import { hojeLocal } from './regras/datas.js';
import { planoCompleto } from './regras/sessao.js';
import { guardarPlano, ligar, useSemInternet } from './sem-internet.js';
import { iniciarTema } from './tema.js';
import { AdicionarAlimento } from './telas/adicionar-alimento.js';
import { Ajustes } from './telas/ajustes.js';
import { entregarArquivo } from './telas/arquivo.js';
import { BoasVindas } from './telas/boas-vindas.js';
import { Comida, voltarParaHoje } from './telas/comida.js';
import { Icone } from './telas/comum.js';
import { Evolucao } from './telas/evolucao.js';
import { Exercicio } from './telas/exercicio.js';
import { Fotos } from './telas/fotos.js';
import { Grupo } from './telas/grupo.js';
import { Hoje } from './telas/hoje.js';
import { Refazer } from './telas/perguntas.js';
import { Plano } from './telas/plano.js';
import { TreinoGuiado, FimDoTreino } from './telas/treino-guiado.js';

const TELAS = {
  hoje: Hoje,
  sessao: TreinoGuiado,
  fim: FimDoTreino,
  treino: Plano,
  exercicio: Exercicio,
  evolucao: Evolucao,
  comida: Comida,
  adicionar: AdicionarAlimento,
  ajustes: Ajustes,
  fotos: Fotos,
  ...(participacao && { grupo: Grupo }),
  perguntas: Refazer,
};
const ABAS = [['hoje', 'Hoje'], ['treino', 'Treino'], ['comida', 'Comida'], ...(participacao ? [['grupo', 'Grupo']] : [])];
const TELA_CHEIA = ['sessao', 'fim', 'exercicio', 'adicionar', 'perguntas'];

/** O endereço depois do #: "treino" ou "exercicio/leg-press". */
function rotaAtual() {
  const [tela, id] = location.hash.slice(1).split('/');
  if (tela === 'exercicio' && !Object.hasOwn(FICHAS, id)) return { tela: 'treino' };
  return Object.hasOwn(TELAS, tela) ? { tela, id } : { tela: 'hoje' };
}

/** Os dados guardados vieram com defeito. Nada é apagado sem a pessoa saber. */
const DadosComDefeito = ({ bruto, aoSeguir }) => html`<main class="pergunta"><h1>Não consegui ler seus treinos salvos</h1>
  <p class="apoio">O arquivo guardado neste aparelho está com defeito. Baixe uma cópia dele antes de seguir, porque alguém com experiência pode conseguir recuperar.</p>
  <button class="botao" onClick=${() => entregarArquivo(bruto, 'gymling-com-defeito.json')}>Baixar o que estava salvo</button>
  <button class="botao texto" onClick=${aoSeguir}>Começar de novo</button>
  <p class="apoio pequeno">Se você tem uma cópia salva, comece de novo e traga ela em Ajustes.</p></main>`;

/** Um erro numa tela não pode deixar a pessoa presa numa página em branco. */
function Protegido() {
  const [erro] = useErrorBoundary();
  const [certeza, setCerteza] = useState(false);
  if (!erro) return html`<${App} />`;
  const recarregar = () => { location.hash = ''; location.reload(); };
  return html`<div class="coluna"><main class="pergunta"><h1>Esta tela deu problema</h1>
    <p class="apoio">Seus dados continuam salvos neste aparelho. Abra de novo. Se repetir, baixe uma cópia e comece do zero.</p>
    <button class="botao" onClick=${recarregar}>Abrir de novo</button>
    <button class="botao claro" onClick=${() => entregarArquivo(gerarBackup(estadoAtual()), 'gymling-copia.json')}>Baixar uma cópia</button>
    ${certeza ? html`<p class="aviso">Isso apaga treinos, presenças, comida e fotos deste aparelho. Não dá para desfazer.</p><button class="botao claro" onClick=${async () => { await participacao?.sair().catch(() => {}); await apagarFotos().catch(() => {}); mudar(estadoInicial); recarregar(); }}>Apagar e começar do zero</button>`
      : html`<button class="botao texto" onClick=${() => setCerteza(true)}>Começar do zero</button>`}</main></div>`;
}

function App() {
  const [rota, setRota] = useState(rotaAtual);
  const { estado, salvando } = usarLoja();
  useEffect(() => {
    let atual = rotaAtual();
    const alturas = {}; // onde cada lista estava quando a pessoa saiu dela
    const mudou = () => {
      const antes = atual;
      atual = rotaAtual();
      if (!antes.id) alturas[antes.tela] = scrollY;
      if (!['comida', 'adicionar'].includes(atual.tela)) voltarParaHoje();
      // Ao voltar de uma explicação ou de um gráfico, a lista continua onde estava.
      const voltou = !atual.id && ((antes.tela === 'exercicio' && atual.tela === 'treino') || (antes.id && antes.tela === 'evolucao' && atual.tela === 'evolucao'));
      const altura = voltou ? alturas[atual.tela] ?? 0 : 0;
      setRota({ ...atual, de: antes.tela, altura });
      setTimeout(() => scrollTo(0, altura));
    };
    addEventListener('hashchange', mudou);
    return () => removeEventListener('hashchange', mudou);
  }, []);
  const [comDefeito, setComDefeito] = useState(problemaAoAbrir?.tipo === 'corrompido');
  const { ligado } = useSemInternet();
  const temPerfil = !!estado.perfil;
  useEffect(() => {
    if (!temPerfil) return;
    navigator.storage?.persist?.(); // pede ao navegador para não apagar os dados
    if (ligado) guardarPlano(['walking', ...planoCompleto(estado, FICHAS, hojeLocal()).flatMap((t) => t.itens.map((i) => i.id))]);
  }, [temPerfil, ligado]);
  if (comDefeito) return html`<div class="coluna"><${DadosComDefeito} bruto=${problemaAoAbrir.bruto} aoSeguir=${() => setComDefeito(false)} /></div>`;
  const semSalvar = !salvando && html`<p class="aviso" role="alert">O celular não está deixando salvar seus dados. O app funciona, mas o que você fizer agora pode se perder.</p>`;
  if (!estado.perfil) return html`<div class="coluna">${semSalvar}<${BoasVindas} /></div>`;
  const { tela, id, de, altura } = rota;
  const Tela = TELAS[tela];
  return html`<div class="coluna">
    ${semSalvar}
    <${Tela} key=${id} id=${id} de=${de} altura=${altura} />
    ${!TELA_CHEIA.includes(tela) && html`<nav class="abas"><ul>${ABAS.map(([r, nome]) => html`<li key=${r}><a class="aba" href=${`#${r}`} aria-current=${r === tela ? 'page' : undefined}><${Icone} nome=${r} />${nome}</a></li>`)}</ul></nav>`}
  </div>`;
}

ligarAndroid();
iniciarTema();
guardarConvite();
ligar();
ligarGrupo();
const raiz = document.getElementById('app');
raiz.replaceChildren();
render(html`<${Protegido} />`, raiz);
