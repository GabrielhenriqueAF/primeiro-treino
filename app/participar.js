// Criar, entrar, contar presença e sair do grupo. Aqui fica a ordem das coisas:
// as contas estão em app/regras/grupo.js e os pedidos ao servidor em app/nuvem.js.
import { ErroDaNuvem } from './nuvem.js';
import { LIMITES, diasParaEnviar, lerGrupo, novoCodigo, proximoDono } from './regras/grupo.js';

/** `ler` e `mudar` são a loja do app. `hoje` diz a data. */
export function criarParticipacao({ nuvem, ler, mudar, hoje }) {
  let conta = null; // se a primeira tentativa falhar, a segunda usa a mesma conta
  let enviando = false;
  let naoFoi = null; // o que falhou por último, para não insistir a cada toque na tela

  const meusDias = () => diasParaEnviar(ler().checkins, hoje());
  const anotar = (mudancas) => mudar((e) => (e.grupo ? { ...e, grupo: { ...e.grupo, ...mudancas } } : e));
  const esquecer = () => mudar((e) => ({ ...e, grupo: null }));
  function guardar(codigo, nome, eu) {
    const minha = conta;
    conta = null;
    mudar((e) => ({ ...e, grupo: { codigo, nome, apelido: eu.apelido, conta: minha, enviado: eu.dias.join() } }));
  }
  async function buscar(comConta, codigo) {
    const g = lerGrupo(await nuvem.buscar(comConta, codigo));
    if (!g) throw new ErroDaNuvem('erro');
    return g;
  }

  async function criar(nome, apelido) {
    conta ??= await nuvem.novaConta();
    const eu = { apelido, desde: hoje(), dias: meusDias() };
    const codigo = novoCodigo();
    await nuvem.criar(conta, codigo, { nome, dono: conta.uid, criadoEm: hoje(), pessoas: { [conta.uid]: eu } });
    guardar(codigo, nome, eu);
  }

  async function entrar(codigo, apelido) {
    conta ??= await nuvem.novaConta();
    const g = await buscar(conta, codigo);
    if (g.pessoas.length >= LIMITES.pessoas) throw new ErroDaNuvem('cheio');
    const eu = { apelido, desde: hoje(), dias: meusDias() };
    await nuvem.gravarPessoa(conta, codigo, eu);
    guardar(codigo, g.nome, eu);
  }

  /** Manda as presenças se elas mudaram. Nunca dá erro: quem chama pode estar no meio de um treino. */
  async function enviar(insistir = false) {
    const { grupo } = ler();
    if (!grupo || enviando) return;
    const dias = meusDias();
    const recado = dias.join();
    if (recado === grupo.enviado || (recado === naoFoi && !insistir)) return;
    enviando = true;
    try {
      await nuvem.mudarMeu(grupo.conta, grupo.codigo, 'dias', dias);
      naoFoi = null;
      anotar({ enviado: recado });
    } catch {
      naoFoi = recado;
    } finally {
      enviando = false;
    }
    if (naoFoi === null) await enviar(); // algo pode ter mudado enquanto isso ia
  }

  /** O grupo como está no servidor. Se a minha linha lá estiver diferente daqui, vale a daqui. */
  async function ver() {
    const { grupo } = ler();
    const g = await buscar(grupo.conta, grupo.codigo);
    const eu = g.pessoas.find((p) => p.uid === grupo.conta.uid);
    if (!eu) throw new ErroDaNuvem('fora');
    const enviado = eu.dias.join();
    if (enviado !== grupo.enviado || eu.apelido !== grupo.apelido) anotar({ enviado, apelido: eu.apelido });
    await enviar(true);
    return g;
  }

  async function trocarApelido(apelido) {
    const { grupo } = ler();
    await nuvem.mudarMeu(grupo.conta, grupo.codigo, 'apelido', apelido);
    anotar({ apelido });
  }

  const tirar = (uid) => { const { grupo } = ler(); return nuvem.tirarPessoa(grupo.conta, grupo.codigo, uid); };

  /** Tira a pessoa do servidor e só depois esquece o grupo aqui. O dono passa o grupo adiante; o último apaga tudo. */
  async function sair() {
    const { grupo } = ler();
    if (!grupo) return;
    const { conta: minha, codigo } = grupo;
    try {
      const g = await buscar(minha, codigo);
      if (g.pessoas.some((p) => p.uid === minha.uid)) {
        const proximo = g.dono === minha.uid ? proximoDono(g, minha.uid) : null;
        if (g.dono === minha.uid && !proximo) await nuvem.apagar(minha, codigo);
        else await nuvem.tirarPessoa(minha, codigo, minha.uid, proximo);
      }
    } catch (e) {
      if (e.tipo !== 'naoExiste') throw e;
    }
    esquecer();
  }

  return { criar, entrar, enviar, ver, trocarApelido, tirar, sair, esquecer };
}
