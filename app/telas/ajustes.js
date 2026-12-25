import { html, useRef, useState } from '../lib/preact-htm.js';
import { esteAparelho, instalar, temConvite } from '../aparelho.js';
import { FICHAS } from '../dados/exercicios.js';
import { apagarFotos, trazerFotos, useFotos } from '../fotos.js';
import { participacao } from '../grupo.js';
import { EXEMPLO, mudar, usarLoja } from '../loja.js';
import { CHAVE_CORROMPIDO, estadoInicial, lerBackup } from '../regras/armazenamento.js';
import { ESCADAS } from '../regras/catalogo.js';
import { avaliarSeguranca } from '../regras/seguranca.js';
import { encerrarSeParada, preferir } from '../regras/sessao.js';
import { TOTAL_ANIMACOES, guardarTodas, useSemInternet } from '../sem-internet.js';
import { TEMAS, mudarTema, temaAtual } from '../tema.js';
import { plural } from '../textos.js';
import { PassosDoIphone } from './boas-vindas.js';
import { ComAcao, Folha, Icone, Linha, Titulo, ir } from './comum.js';
import { useCopia } from './copia.js';
import { FolhaLembrete, textoDaAgenda } from './lembrete.js';


const Saude = () => html`<div class="texto-longo"><p>Este app traz orientação geral para quem está começando. Ele não substitui médico, nutricionista, fisioterapeuta nem professor de educação física.</p>
  <h3>Pare o exercício se sentir</h3><ul><li>Dor aguda ou dor na articulação</li><li>Tontura ou enjoo</li></ul>
  <h3>Pare tudo e ligue <a href="tel:192">192 (SAMU)</a> se sentir</h3><ul><li>Dor no peito</li><li>Falta de ar forte</li><li>Desmaio</li></ul>
  <h3>Converse antes com um médico se</h3><ul><li>Tem 70 anos ou mais</li><li>Tem problema no coração, pressão alta, diabetes ou doença nos rins</li><li>Teve AVC, ou tem epilepsia, câncer em tratamento, doença no fígado ou no pulmão</li><li>Emagreceu sem querer nos últimos meses</li><li>Está grávida ou teve parto recente</li><li>Fez cirurgia ou se machucou há pouco tempo</li></ul>
  <p>Sua academia pode pedir um questionário ou atestado. As regras mudam conforme o estado.</p></div>`;

const fora = (href, texto) => html`<a href=${href} target="_blank" rel="noopener">${texto}</a>`;
const Fontes = () => html`<div class="texto-longo"><h3>Treino</h3><ul>
    <li>Frequência, séries e esforço: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/', 'Colégio Americano de Medicina do Esporte, 2026')}</li>
    <li>Trocar aparelho por peso livre: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC10426227/', 'Haugen e colegas, 2023')}</li>
    <li>Tempo de descanso: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC11349676/', 'Singer e colegas, 2024')}</li>
    <li>Dividir o treino ou fazer o corpo todo: ${fora('https://pubmed.ncbi.nlm.nih.gov/38595233/', 'Ramos-Campo e colegas, 2024')}</li>
    <li>Dois ou quatro dias, em mulheres que nunca treinaram: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC9107721/', 'Pedersen e colegas, 2022')}</li>
    <li>Quantas séries por semana: ${fora('https://doi.org/10.1007/s40279-025-02344-w', 'Pelland e colegas, 2026')} e ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772/', 'Iversen e colegas, 2021')}</li>
    <li>Treinar 5 dias por semana, em quem está começando: ${fora('https://pubmed.ncbi.nlm.nih.gov/31009427/', 'Franco e colegas, 2021')}</li>
    <li>Quanto fazer do mesmo músculo em um dia: ${fora('https://doi.org/10.1007/s40279-026-02590-6', 'Remmert e colegas, 2026')}</li>
    <li>Homens e mulheres ganham músculo de forma parecida: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC11869894/', 'Refalo e colegas, 2025')}</li>
    <li>Exercícios para o glúteo: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/', 'Plotkin e colegas, 2023')} e ${fora('https://pubmed.ncbi.nlm.nih.gov/42842490/', 'Attarieh e colegas, 2026')}</li>
    <li>Exercícios para a coxa: ${fora('https://pubmed.ncbi.nlm.nih.gov/41379528/', 'Kassiano e colegas, 2026')}</li>
    <li>Elevação lateral para o ombro: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC12277279/', 'Larsen e colegas, 2025')}</li>
    <li>O que vem primeiro no treino: ${fora('https://pubmed.ncbi.nlm.nih.gov/32077380/', 'Nunes e colegas, 2021')}</li>
    <li>Como fisiculturistas dividem a semana: ${fora('https://pubmed.ncbi.nlm.nih.gov/33651737/', 'Hackett e colegas, 2022')} e ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC12345604/', 'da Silveira e colegas, 2025')}. Muitos usam substâncias para melhorar o desempenho, então o app aproveita a lógica da divisão, não a quantidade.</li>
    <li>Calistenia, o treino com o peso do corpo: flexão e supino, ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC5812864/', 'Kikuchi e Nakazato, 2017')}; agachamento até uma perna só, ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC10439966/', 'Wei e colegas, 2023')}; barra fixa, ${fora('https://pubmed.ncbi.nlm.nih.gov/21068680/', 'Youdas e colegas, 2010')}</li>
    <li>Com carga leve, chegar perto do limite: ${fora('https://pubmed.ncbi.nlm.nih.gov/31895290/', 'Lasevicius e colegas, 2022')} e ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC8126497/', 'Lopez e colegas, 2021')}</li>
    <li>Lesões na calistenia: ${fora('https://pubmed.ncbi.nlm.nih.gov/39652047/', 'Mohammad e colegas, 2025')}. São atletas que fazem manobras, que o app não ensina.</li>
    <li>Em quanto tempo aparece resultado: ${fora('https://pubmed.ncbi.nlm.nih.gov/10638374/', 'Abe e colegas, 2000')}</li>
    <li>Exercício não tira gordura de um lugar só: ${fora('https://doi.org/10.5114/HM.2022.110373', 'Ramirez-Campillo e colegas, 2022')}</li>
    <li>Caminhada e perda de peso: ${fora('https://pubmed.ncbi.nlm.nih.gov/39277776/', 'Colégio Americano de Medicina do Esporte, 2024')}</li>
    <li>Marcar dia e hora, com lembrete depois: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC6235272/', 'Silva e colegas, 2018')}</li></ul>
  <p class="apoio pequeno">O jeito de juntar tudo isso em treinos A, B e C é do app. Cada regra tem estudo por trás, mas o conjunto ainda não foi testado em pesquisa.</p>
  <h3>Incômodos</h3><ul>
    <li>Joelho: ${fora('https://www.aafp.org/pubs/afp/issues/2020/1001/p442.html', 'associação americana de fisioterapia')}</li>
    <li>Lombar: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC10508241/', 'diretriz de 2021')}</li>
    <li>Ombro: ${fora('https://www.jospt.org/doi/10.2519/jospt.2025.13182', 'diretriz de 2025')}</li></ul>
  <p class="apoio pequeno">As listas do que tirar são cautela do app para quem treina sozinho. Elas não foram copiadas das diretrizes.</p>
  <h3>Comida</h3><ul>
    <li>Alimentos: ${fora('https://nepa.unicamp.br/publicacoes/tabela-taco-excel/', 'tabela TACO, NEPA/UNICAMP')}, pelo projeto ${fora('https://github.com/raulfdm/taco-api', 'taco-api')} (licença MIT)</li>
    <li>Alimentos que faltavam: ${fora('https://fdc.nal.usda.gov/', 'FoodData Central, USDA')}</li>
    <li>Proteína por dia: ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/', 'Morton e colegas, 2018')}</li>
    <li>Quem não deve cortar calorias sozinho: ${fora('https://pubmed.ncbi.nlm.nih.gov/35306388/', 'diretriz europeia para pessoas mais velhas, 2022')} e ${fora('https://pmc.ncbi.nlm.nih.gov/articles/PMC6438340/', 'critérios de peso baixo, 2019')}</li>
    <li>Medidas caseiras são aproximadas.</li></ul>
  <h3>Animações</h3><p>${fora('https://github.com/laurentwu/open-exercises-dataset', 'Open Exercises Dataset')}, de Laurent Wu, licença ${fora('https://creativecommons.org/licenses/by/4.0/deed.pt-br', 'CC BY 4.0')}. Foram feitas por inteligência artificial. Para este app, elas foram conferidas uma por uma, recortadas e reduzidas, e as que tinham defeito foram redesenhadas, também por inteligência artificial. Os textos em português são do app.</p>
  <h3>Programação</h3><p>Preact e htm, de Jason Miller e colaboradores.</p></div>`;

function Instalar() {
  const { iphone } = esteAparelho();
  if (iphone) return html`<div><p class="aviso">O app da tela inicial começa vazio. Salve uma cópia dos seus dados antes e traga para lá depois.</p><${PassosDoIphone} /></div>`;
  return html`<p>Abra o menu do navegador (os três pontinhos) e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>`;
}

function SemInternet() {
  const { ligado, guardadas, baixando, erro } = useSemInternet();
  if (!ligado) return null;
  const completo = guardadas >= TOTAL_ANIMACOES;
  const texto = completo ? 'Pronto. Tudo está guardado neste aparelho.'
    : baixando ? `Guardando animações: ${guardadas} de ${TOTAL_ANIMACOES}`
    : erro ? 'A internet caiu no meio. Toque para continuar.'
    : `O app já abre sem internet. ${guardadas} de ${TOTAL_ANIMACOES} animações guardadas. Todas ocupam 20 MB.`;
  return html`<${ComAcao} nome="Usar sem internet" texto=${texto} acao=${completo || baixando ? null : 'Guardar todas'} aoTocar=${guardarTodas} />`;
}

export function Ajustes() {
  const { estado } = usarLoja();
  const [aberta, setAberta] = useState(null);
  const [tema, setTema] = useState(temaAtual);
  const [copia, setCopia] = useState(null);
  const arquivo = useRef();
  const { fotos } = useFotos();
  const [pedirCopia, folhaCopia] = useCopia(estado);
  const { bloqueados, preferidos, ultimoBackup, perfil: { agenda } } = estado;
  const trocas = Object.entries(preferidos);
  const { instalado } = esteAparelho();
  const { podeTreinar } = avaliarSeguranca(estado.perfil);
  const fechar = () => { setAberta(null); setCopia(null); };

  const lerArquivo = async (e) => {
    const [f] = e.target.files;
    e.target.value = '';
    if (f) setCopia(lerBackup(await f.text()));
  };
  /** O apelido e os dias também saem do grupo. Depois de apagar aqui, ninguém mais teria como tirar. */
  const apagarTudo = async (mesmoSemSair = false) => {
    try { await participacao?.sair(); } catch { if (!mesmoSemSair) return setAberta('naoSaiu'); }
    if (!EXEMPLO) localStorage.removeItem(CHAVE_CORROMPIDO);
    apagarFotos().catch(() => {}); // sem armário de fotos neste navegador, não há o que apagar
    mudar(estadoInicial);
    ir('hoje');
  };
  const usarCopia = () => {
    // O grupo deste aparelho continua: a cópia pode ser de antes de entrar nele.
    mudar((e) => ({ ...encerrarSeParada(copia.estado, new Date()), grupo: e.grupo ?? copia.estado.grupo }));
    fechar();
    if (copia.fotos.length) trazerFotos(copia.fotos).catch(() => setAberta('semFotos'));
  };
  const juntar = (...partes) => new Intl.ListFormat('pt-BR').format(partes.filter(Boolean));
  const asFotos = ({ length }) => length > 0 && plural(length, 'foto', 'fotos');
  const pronto = html`<div class="escolhas"><button class="botao" onClick=${fechar}>Fechar</button></div>`;

  return html`<main class="tela"><header class="guiado-topo ajustes-topo"><button class="icone-botao" aria-label="Voltar" onClick=${() => ir('hoje')}><${Icone} nome="voltar" /></button></header>
    <${Titulo}>Ajustes<//>
    <section class="cartao linhas-cartao"><ul class="linhas">
      <${Linha} nome="Destaque, dias e prazo" texto="Mudar o que você quer desenvolver e quando treina" aoTocar=${() => ir('perguntas/foco')} />
      ${podeTreinar && html`<${Linha} nome="Lembrete de treino" texto=${agenda ? textoDaAgenda(agenda) : 'Escolha os dias e a hora primeiro'} aoTocar=${() => (agenda ? setAberta('lembrete') : ir('perguntas/dias'))} />`}
      <${Linha} nome="Refazer todas as perguntas" texto="Objetivo, saúde, local e peso também. O histórico continua." aoTocar=${() => ir('perguntas')} />
      ${!instalado && html`<${Linha} nome="Colocar na tela inicial" texto="Abre como um app e funciona sem internet" aoTocar=${() => (temConvite() ? instalar() : setAberta('instalar'))} />`}
      <${SemInternet} /></ul></section>
    <section class="cartao"><fieldset class="campo aparencia"><legend>Aparência</legend>
      <div class="segmentos">${TEMAS.map(([v, nome]) => html`<button type="button" key=${v} aria-pressed=${tema === v} onClick=${() => setTema(mudarTema(v))}>${nome}</button>`)}</div>
    </fieldset></section>
    ${bloqueados.length > 0 && html`<section class="cartao linhas-cartao"><h2 class="titulo-cartao">Fora do treino por dor</h2><ul class="linhas">${bloqueados.map((id) => html`
      <${ComAcao} key=${id} nome=${FICHAS[id]?.nome ?? id} acao="Liberar" aoTocar=${() => mudar((e) => ({ ...e, bloqueados: e.bloqueados.filter((x) => x !== id) }))} />`)}</ul></section>`}
    ${trocas.length > 0 && html`<section class="cartao linhas-cartao"><h2 class="titulo-cartao">Aparelhos que você trocou</h2><ul class="linhas">${trocas.map(([vaga, id]) => html`
      <${ComAcao} key=${vaga} nome=${FICHAS[id]?.nome ?? id} texto=${`No lugar de ${FICHAS[ESCADAS[vaga]?.[0] ?? vaga]?.nome ?? vaga}`} acao="Desfazer" aoTocar=${() => mudar((e) => preferir(e, vaga, null))} />`)}</ul></section>`}
    <section class="cartao linhas-cartao"><h2 class="titulo-cartao">Seus dados</h2><p class="apoio">${estado.grupo ? 'Ficam neste aparelho. O grupo vê só seu apelido e os dias em que você foi.' : 'Ficam só neste aparelho.'} Se ele quebrar ou for trocado, só a cópia traz tudo de volta.</p><ul class="linhas">
      <${Linha} nome="Salvar uma cópia" texto=${ultimoBackup ? `Última em ${ultimoBackup.split('-').reverse().join('/')}` : 'Você ainda não salvou nenhuma'} aoTocar=${pedirCopia} />
      <${Linha} nome="Trazer uma cópia" texto="Usar um arquivo que você salvou antes" aoTocar=${() => arquivo.current.click()} />
      <${Linha} nome="Apagar tudo" aoTocar=${() => setAberta('apagar')} /></ul>
      <input ref=${arquivo} type="file" accept=".json,application/json" hidden onChange=${lerArquivo} /></section>
    <section class="cartao linhas-cartao"><ul class="linhas"><${Linha} nome="Avisos de saúde" aoTocar=${() => setAberta('saude')} /><${Linha} nome="De onde vêm as informações" aoTocar=${() => setAberta('fontes')} /></ul></section>

    ${folhaCopia}
    ${aberta === 'semFotos' && html`<${Folha} titulo="As fotos não vieram" aoFechar=${fechar}><p>Os treinos já estão aqui, mas este aparelho não deixou guardar as fotos. Veja se há espaço livre e traga a cópia de novo.</p>${pronto}<//>`}
    ${aberta === 'lembrete' && html`<${FolhaLembrete} agenda=${agenda} aoFechar=${fechar} />`}
    ${aberta === 'instalar' && html`<${Folha} titulo="Colocar na tela inicial" aoFechar=${fechar}><${Instalar} />${pronto}<//>`}
    ${aberta === 'saude' && html`<${Folha} titulo="Avisos de saúde" aoFechar=${fechar}><${Saude} />${pronto}<//>`}
    ${aberta === 'fontes' && html`<${Folha} titulo="De onde vêm as informações" aoFechar=${fechar}><${Fontes} />${pronto}<//>`}
    ${aberta === 'apagar' && html`<${Folha} titulo="Apagar tudo?" aoFechar=${fechar}><p>Some tudo deste aparelho: ${juntar(plural(estado.sessoes.length, 'treino', 'treinos'), 'presenças', 'pesos', 'comida', asFotos(fotos))}.${estado.grupo && ` Você também sai do grupo ${estado.grupo.nome}.`} Não dá para desfazer.</p>
      <div class="escolhas"><button class="botao" onClick=${fechar}>Não apagar</button><button class="botao claro" onClick=${() => apagarTudo()}>Apagar tudo</button></div><//>`}
    ${aberta === 'naoSaiu' && html`<${Folha} titulo="Você ainda está no grupo" aoFechar=${fechar}><p>Não consegui falar com o servidor para tirar seu apelido e seus dias do grupo. Nada foi apagado ainda. Veja a internet e tente de novo.</p>
      <div class="escolhas"><button class="botao" onClick=${() => apagarTudo()}>Tentar de novo</button><button class="botao claro" onClick=${() => apagarTudo(true)}>Apagar e continuar no grupo</button></div><//>`}
    ${copia && !copia.ok && html`<${Folha} titulo="Não deu para usar o arquivo" aoFechar=${fechar}><p>${copia.erro} Seus dados atuais não mudaram.</p>${pronto}<//>`}
    ${copia?.ok && html`<${Folha} titulo="Usar esta cópia?" aoFechar=${fechar}><p>Ela tem ${juntar(plural(copia.resumo.treinos, 'treino', 'treinos'), plural(copia.resumo.presencas, 'presença', 'presenças'), `${plural(copia.resumo.diasDeComida, 'dia', 'dias')} de comida`, asFotos(copia.fotos))}.</p>
      <p class="aviso">Ela entra no lugar do que está no app agora: ${plural(estado.sessoes.length, 'treino', 'treinos')}.${fotos.length > 0 && ' As fotos que já estão aqui continuam.'}</p>
      <div class="escolhas"><button class="botao" onClick=${usarCopia}>Usar a cópia</button><button class="botao claro" onClick=${fechar}>Cancelar</button></div><//>`}
  </main>`;
}
