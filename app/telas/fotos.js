// As fotos de antes e depois: o passo do quiz, a folha de tirar foto e a tela de comparar.
import { html, useEffect, useState } from '../lib/preact-htm.js';
import { fotoGuardada } from '../android.js';
import { apagarFoto, guardarFotos, prepararFoto, useFotos } from '../fotos.js';
import { usarLoja } from '../loja.js';
import { FOCOS } from '../regras/catalogo.js';
import { ciclo, fimDoPrazo } from '../regras/ciclo.js';
import { hojeLocal } from '../regras/datas.js';
import { OUTRAS_PARTES, PARTES, VISTAS, daParte, idDaFoto, partesParaComparar, podeTirarFotos, porData, vistasDoFoco } from '../regras/fotos.js';
import { dataCurta, dataPorExtenso, nomeDaFoto, partesNaVista, plural, tempoEntre, textoDasVistas } from '../textos.js';
import { Folha, Icone, Titulo, ir } from './comum.js';

const quando = (data) => (data === hojeLocal() ? 'Hoje' : dataCurta(data));
const PRIVACIDADE = 'As fotos ficam só neste aparelho e não vão para a internet. Quem usa este aparelho consegue ver.';

/** Um botão que abre a câmera ou a galeria do celular. */
const Entrada = ({ nome, claro, camera, aoEscolher }) => html`<label class=${`botao entrada ${claro ? 'claro' : ''}`}>${nome}
  <input class="so-leitor" type="file" accept="image/*" ...${camera && { capture: 'environment' }} onChange=${(e) => { const [f] = e.target.files; if (f) aoEscolher(f); e.target.value = ''; }} /></label>`;

/** Apagar não tem volta, então pede dois toques. */
function Apagar({ id, aoApagar }) {
  const [certeza, setCerteza] = useState(false);
  const [erro, setErro] = useState(false);
  const apagar = () => apagarFoto(id).then(aoApagar, () => setErro(true));
  if (!certeza) return html`<button class="botao texto" onClick=${() => setCerteza(true)}>Apagar esta foto</button>`;
  return html`<p class="aviso" role="alert">${erro ? 'Não deu para apagar agora. Tente de novo.' : 'Apagar esta foto? Não dá para desfazer.'}</p>
    <button class="botao claro" onClick=${apagar}>Apagar</button><button class="botao texto" onClick=${() => setCerteza(false)}>Não apagar</button>`;
}

const Dicas = ({ parte }) => html`<ul class="lista-pontos">
  <li>Apoie o celular na altura da cintura e use o temporizador da câmera. Um espelho também serve.</li>
  <li>${VISTAS[parte] ? 'Fique em pé, com o corpo inteiro na foto, braços soltos e sem contrair.' : 'Chegue mais perto, com a parte inteira na foto, e não contraia.'}</li>
  <li>Use roupa de treino. Na próxima vez, repita a roupa, o lugar e a luz.</li>
  <li>Não precisa mostrar o rosto.</li></ul>`;

/** O dia em que o arquivo foi feito, quando dá para acreditar nele. */
function diaDoArquivo({ lastModified }, hoje) {
  const dia = hojeLocal(new Date(lastModified || Date.now()));
  return dia > hoje || dia < '2000' ? hoje : dia;
}

/** Tirar ou escolher uma foto, ver como ficou e guardar. */
function FolhaFoto({ parte, fotos, aoFechar }) {
  const hoje = hojeLocal();
  const temCamera = matchMedia('(pointer: coarse)').matches; // no computador, "tirar foto" só abriria a mesma janela de arquivos
  const [nova, setNova] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => () => nova && URL.revokeObjectURL(nova.url), [nova?.url]);
  const ultima = daParte(fotos, parte).at(-1);
  const deHoje = ultima?.data === hoje;

  const receber = async (arquivo, daCamera) => {
    setOcupado(true);
    setAviso(null);
    try {
      const pronta = await prepararFoto(arquivo);
      setNova({ arquivo: pronta, url: URL.createObjectURL(pronta), data: daCamera ? hoje : diaDoArquivo(arquivo, hoje), daCamera });
    } catch {
      setAviso('Não consegui abrir este arquivo. Escolha uma foto em JPG ou PNG.');
    }
    if (daCamera) fotoGuardada();
    setOcupado(false);
  };
  const guardar = async () => {
    setOcupado(true);
    try {
      await guardarFotos([{ parte, data: nova.data, arquivo: nova.arquivo }]);
      aoFechar();
    } catch {
      setAviso('Este aparelho não deixou guardar a foto. Veja se há espaço livre e tente de novo.');
      setOcupado(false);
    }
  };
  const alerta = aviso && html`<p class="aviso" role="alert">${aviso}</p>`;

  if (nova) {
    const diaServe = !!nova.data && nova.data <= hoje;
    const troca = fotos.some((f) => f.id === idDaFoto(parte, nova.data));
    return html`<${Folha} key="nova" titulo="Ficou boa?" aoFechar=${aoFechar}><img class="foto-grande" src=${nova.url} alt=${nomeDaFoto(parte)} />
      ${!nova.daCamera && html`<label class="campo"><span>Dia da foto</span><span class="caixa dia"><input type="date" max=${hoje} value=${nova.data} onInput=${(e) => setNova({ ...nova, data: e.target.value })} /></span>
        ${!diaServe && html`<span class="erro-campo" role="alert">Escolha um dia que já passou, ou hoje.</span>`}</label>`}
      ${troca && html`<p class="aviso">Você já tem uma foto desta posição neste dia. Esta entra no lugar dela.</p>`}
      ${alerta}
      <div class="escolhas"><button class="botao" disabled=${ocupado || !diaServe} onClick=${guardar}>Guardar foto</button><button class="botao claro" onClick=${() => setNova(null)}>Trocar</button></div><//>`;
  }
  return html`<${Folha} key="tirar" titulo=${nomeDaFoto(parte)} aoFechar=${aoFechar}>
    ${ultima && html`<img class="foto-grande" src=${ultima.url} alt=${`${nomeDaFoto(parte)}, ${quando(ultima.data)}`} />
      <p class="apoio">${deHoje ? 'A foto de hoje.' : `Sua última, de ${dataCurta(ultima.data)}. Fique na mesma posição e na mesma distância.`}</p>`}
    ${!deHoje && html`<${Dicas} parte=${parte} />`}
    ${alerta}
    <div class="escolhas" aria-busy=${ocupado}>${temCamera && html`<${Entrada} nome=${deHoje ? 'Tirar outra' : 'Tirar foto'} camera aoEscolher=${(f) => receber(f, true)} />`}
      <${Entrada} nome=${temCamera ? 'Escolher da galeria' : 'Escolher uma foto'} claro=${temCamera} aoEscolher=${(f) => receber(f, false)} /></div>
    ${deHoje && html`<${Apagar} id=${ultima.id} aoApagar=${aoFechar} />`}<//>`;
}

const FolhaPartes = ({ focos, aoEscolher, aoFechar }) => {
  const partes = [...OUTRAS_PARTES].sort((a, b) => focos.includes(b) - focos.includes(a));
  return html`<${Folha} titulo="Foto de qual parte?" aoFechar=${aoFechar}><p class="apoio">Uma foto mais de perto mostra melhor uma parte só.</p>
    <div class="fichas">${partes.map((p) => html`<button key=${p} onClick=${() => aoEscolher(p)}>${FOCOS[p].nome}</button>`)}</div><//>`;
};

/** As posições para fotografar, com a última foto de cada uma. */
function Posicoes({ fotos, focos }) {
  const [aberta, setAberta] = useState(null);
  const ajudam = vistasDoFoco(focos);
  const mostrar = [...Object.keys(VISTAS), ...OUTRAS_PARTES.filter((p) => daParte(fotos, p).length)];
  const fechar = () => setAberta(null);
  return html`<p class="apoio">${textoDasVistas(focos)}</p>
    <ul class="posicoes">${mostrar.map((p) => {
      const ultima = daParte(fotos, p).at(-1);
      const indicada = ajudam.length < 3 && ajudam.includes(p);
      return html`<li key=${p}><button class=${`posicao ${indicada && !ultima ? 'indicada' : ''}`} onClick=${() => setAberta(p)}>
        <span class="quadro">${ultima ? html`<img src=${ultima.url} alt="" />` : html`<${Icone} nome="camera" />`}</span><b>${PARTES[p]}</b><small>${ultima ? quando(ultima.data) : partesNaVista(p, focos) || 'Tirar foto'}</small></button></li>`;
    })}</ul>
    <button class="botao texto" onClick=${() => setAberta('outra')}>Foto de outra parte</button>
    ${aberta === 'outra' && html`<${FolhaPartes} focos=${focos} aoFechar=${fechar} aoEscolher=${setAberta} />`}
    ${aberta && aberta !== 'outra' && html`<${FolhaFoto} parte=${aberta} fotos=${fotos} aoFechar=${fechar} />`}`;
}

/** O passo do quiz, logo depois do prazo. */
export function PassoFotos({ r, responder }) {
  const { fotos } = useFotos();
  return html`<p class="dica">${r.prazo ? `Daqui a ${r.prazo} semanas, tire de novo` : 'Quando quiser, tire de novo'} e o app põe as duas lado a lado.</p>
    <div class="nota"><${Posicoes} fotos=${fotos} focos=${r.focos ?? []} /></div>
    <button class=${`botao ${fotos.length ? '' : 'claro'}`} onClick=${() => responder({})}>${fotos.length ? 'Continuar' : 'Deixar para depois'}</button>
    <p class="apoio pequeno nota">${PRIVACIDADE} ${!fotos.length && 'Para tirar depois, abra a aba Treino.'}</p>`;
}

const VerFoto = ({ foto, aoFechar }) => html`<${Folha} titulo=${nomeDaFoto(foto.parte)} aoFechar=${aoFechar}><p class="apoio">${dataPorExtenso(foto.data)} de ${foto.data.slice(0, 4)}</p>
  <img class="foto-grande inteira" src=${foto.url} alt=${`${nomeDaFoto(foto.parte)}, ${dataCurta(foto.data)}`} />
  <div class="escolhas"><button class="botao" onClick=${aoFechar}>Fechar</button></div><${Apagar} id=${foto.id} aoApagar=${aoFechar} /><//>`;

function Comparar({ fotos, focos, aoAbrir }) {
  const [escolhida, setEscolhida] = useState(null);
  const [dias, setDias] = useState({});
  const ajudam = vistasDoFoco(focos);
  const partes = partesParaComparar(fotos).sort((a, b) => ajudam.includes(b) - ajudam.includes(a));
  if (!partes.length) return null;
  const parte = partes.includes(escolhida) ? escolhida : partes[0];
  const lista = daParte(fotos, parte);
  const noDia = (data) => lista.find((f) => f.data === data);
  const antes = noDia(dias[parte]?.[0]) ?? lista[0];
  const depois = [noDia(dias[parte]?.[1]), lista.at(-1)].find((f) => f && f.data > antes.data) ?? lista.at(-1);
  const Lado = (nome, foto, mudar, opcoes) => html`<div><button class="quadro" aria-label=${`Ver maior: ${nome}, ${dataCurta(foto.data)}`} onClick=${() => aoAbrir(foto)}><img src=${foto.url} alt="" /></button>
    <b>${nome}</b>${opcoes.length > 1 ? html`<select aria-label=${`Dia da foto de ${nome.toLowerCase()}`} value=${foto.data} onChange=${(e) => mudar(e.target.value)}>${opcoes.map((f) => html`<option key=${f.data} value=${f.data}>${dataCurta(f.data)}</option>`)}</select>`
      : html`<small>${dataCurta(foto.data)}</small>`}</div>`;
  const guardarDias = (par) => setDias({ ...dias, [parte]: par });
  return html`<section class="cartao"><div class="linha-titulo"><h2>${nomeDaFoto(parte)}</h2><b>${tempoEntre(antes.data, depois.data)}</b></div>
    ${partes.length > 1 && html`<div class="fichas">${partes.map((p) => html`<button key=${p} aria-pressed=${p === parte} onClick=${() => setEscolhida(p)}>${PARTES[p]}</button>`)}</div>`}
    <div class="lado-a-lado">${Lado('Antes', antes, (d) => guardarDias([d, depois.data]), lista.slice(0, -1))}${Lado('Depois', depois, (d) => guardarDias([antes.data, d]), lista.filter((f) => f.data > antes.data))}</div>
    <p class="apoio pequeno nota">Luz, roupa e posição mudam muito uma foto. Olhe também os pesos que você levanta hoje e os do começo.</p></section>`;
}

/** Quando tirar as próximas, conforme o prazo que a pessoa escolheu. */
function proximas(perfil, hoje) {
  const c = ciclo(perfil, hoje);
  if (c?.acabou) return `Suas ${c.total} semanas terminaram. É hora de tirar as fotos de novo.`;
  if (c) return `As próximas: ${dataPorExtenso(fimDoPrazo(perfil))}, no fim das suas ${c.total} semanas.`;
  return 'Um bom intervalo é de 12 semanas. Antes disso, a mudança no espelho costuma ser pequena.';
}

export function Fotos() {
  const { estado: { perfil } } = usarLoja();
  const { fotos, pronto } = useFotos();
  const [aberta, setAberta] = useState(null);
  const hoje = hojeLocal();
  const pode = podeTirarFotos(perfil.idade);
  return html`<main class="tela"><header class="guiado-topo ajustes-topo"><button class="icone-botao" aria-label="Voltar" onClick=${() => ir('treino')}><${Icone} nome="voltar" /></button></header>
    <${Titulo}>Antes e depois<//>
    ${pronto && html`<${Comparar} fotos=${fotos} focos=${perfil.focos} aoAbrir=${setAberta} />
      ${pode ? html`<section class="cartao"><h2>${fotos.length ? 'Novas fotos' : 'Suas primeiras fotos'}</h2><p class="apoio" style="margin:6px 0 14px">${proximas(perfil, hoje)}</p><${Posicoes} fotos=${fotos} focos=${perfil.focos} /></section>`
        : html`<p class="aviso">O app só guarda fotos novas a partir dos 18 anos.</p>`}
      ${fotos.some((f) => f.data !== hoje) && html`<section class="cartao"><h2>Todas as fotos</h2>${porData(fotos).map(([data, lista]) => html`<div key=${data} class="dia-de-fotos"><h3>${quando(data)}</h3>
        <ul class="posicoes">${lista.map((f) => html`<li key=${f.id}><button class="posicao" onClick=${() => setAberta(f)}><span class="quadro"><img src=${f.url} alt="" loading="lazy" /></span><b>${PARTES[f.parte]}</b></button></li>`)}</ul></div>`)}</section>`}`}
    <p class="apoio pequeno nota">${PRIVACIDADE} Para não perder as fotos se trocar de celular, salve uma cópia em Ajustes.</p>
    ${aberta && html`<${VerFoto} foto=${aberta} aoFechar=${() => setAberta(null)} />`}</main>`;
}

/** A entrada para as fotos, na aba Treino. Não mostra nenhuma: essa tela é aberta no meio da academia. */
export function CartaoFotos({ perfil }) {
  const { fotos, pronto } = useFotos();
  if (!pronto || (!fotos.length && !podeTirarFotos(perfil.idade))) return null;
  return html`<section class="cartao"><h2>Antes e depois</h2>
    <p class="apoio" style="margin-top:6px">${fotos.length ? `${plural(fotos.length, 'foto guardada', 'fotos guardadas')}. A primeira é de ${dataCurta(porData(fotos).at(-1)[0])}.` : 'Guarde fotos de como você está hoje para comparar depois.'}</p>
    <button class="botao claro" onClick=${() => ir('fotos')}>${fotos.length ? 'Ver e comparar' : 'Tirar fotos'}</button></section>`;
}
