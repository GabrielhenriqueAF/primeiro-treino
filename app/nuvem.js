// A conversa com o Firebase, sem biblioteca: são poucos pedidos simples.
// Cada grupo é um documento só, para gastar uma leitura por visita do limite grátis.

const NO_COMPUTADOR = ['localhost', '127.0.0.1'];
/** null quando ainda não há servidor. */
export function enderecosDaNuvem({ hostname, origin }, firebase) {
  const banco = (projeto) => `/v1/projects/${projeto}/databases/(default)/documents`;
  if (NO_COMPUTADOR.includes(hostname)) return { contas: `${origin}/nuvem/contas`, renovar: `${origin}/nuvem/renovar`, banco: `${origin}/nuvem${banco('demo-gymling')}` };
  if (!firebase) return null;
  return {
    contas: `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebase.chave}`,
    renovar: `https://securetoken.googleapis.com/v1/token?key=${firebase.chave}`,
    banco: `https://firestore.googleapis.com${banco(firebase.projeto)}`,
  };
}

export class ErroDaNuvem extends Error {
  constructor(tipo) { super(tipo); this.tipo = tipo; }
}
const TIPOS = { 403: 'semPermissao', 404: 'naoExiste', 409: 'jaExiste', 429: 'limite' };
const ESPERA = 15_000;

async function pedir(url, opcoes) {
  let r;
  try {
    r = await fetch(url, { ...opcoes, signal: AbortSignal.timeout?.(ESPERA) });
  } catch {
    throw new ErroDaNuvem('semInternet');
  }
  if (!r.ok) throw new ErroDaNuvem(TIPOS[r.status] ?? 'erro');
  return r.json();
}
const comJson = (corpo) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });

/** O Firestore embrulha cada valor com o tipo dele. */
const embrulhar = (v) => (typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(embrulhar) } } : { mapValue: { fields: campos(v) } });
const campos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, embrulhar(v)]));
const desembrulhar = (v) => ('mapValue' in v ? abrir(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values ?? []).map(desembrulhar) : Object.values(v)[0]);
const abrir = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, desembrulhar(v)]));

export function criarNuvem({ contas, renovar, banco }) {
  let passe = null; // vale uma hora
  const guardarPasse = (uid, token, segundos) => { passe = { uid, token, ate: Date.now() + (Number(segundos) - 120) * 1000 }; };

  /** Uma conta sem nome, e-mail nem senha: só um número que o Google sorteia. */
  async function novaConta() {
    const r = await pedir(contas, comJson({ returnSecureToken: true }));
    guardarPasse(r.localId, r.idToken, r.expiresIn);
    return { uid: r.localId, renovar: r.refreshToken };
  }
  async function autorizacao(conta) {
    if (passe?.uid !== conta.uid || passe.ate < Date.now()) {
      const r = await pedir(renovar, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: conta.renovar }) });
      guardarPasse(conta.uid, r.id_token, r.expires_in);
    }
    return { Authorization: `Bearer ${passe.token}` };
  }
  const grupo = async (conta, caminho, { headers, ...opcoes } = {}) => pedir(`${banco}/grupos${caminho}`, { ...opcoes, headers: { ...headers, ...(await autorizacao(conta)) } });
  /** Muda só os campos citados. O que é citado e não vem no corpo é apagado. */
  const mudar = (conta, codigo, citados, corpo) => {
    const query = new URLSearchParams([...citados.map((c) => ['updateMask.fieldPaths', c]), ['currentDocument.exists', 'true']]);
    return grupo(conta, `/${codigo}?${query}`, { ...comJson({ fields: campos(corpo) }), method: 'PATCH' });
  };
  const lugarDe = (uid) => `pessoas.\`${uid}\``;

  return {
    novaConta,
    criar: (conta, codigo, dados) => grupo(conta, `?documentId=${codigo}`, comJson({ fields: campos(dados) })),
    buscar: async (conta, codigo) => abrir((await grupo(conta, `/${codigo}`)).fields),
    /** Muda um pedaço da própria linha. Se a pessoa foi tirada do grupo, o servidor recusa, porque a linha ficaria incompleta. */
    mudarMeu: (conta, codigo, campo, valor) => mudar(conta, codigo, [`${lugarDe(conta.uid)}.${campo}`], { pessoas: { [conta.uid]: { [campo]: valor } } }),
    /** Entrar: escreve a linha inteira. */
    gravarPessoa: (conta, codigo, pessoa) => mudar(conta, codigo, [lugarDe(conta.uid)], { pessoas: { [conta.uid]: pessoa } }),
    /** Sair do grupo ou, para quem é dono, tirar alguém. Dono que sai passa o grupo adiante. */
    tirarPessoa: (conta, codigo, uid, novoDono = null) => mudar(conta, codigo, [lugarDe(uid), ...(novoDono ? ['dono'] : [])], novoDono ? { dono: novoDono } : {}),
    apagar: (conta, codigo) => grupo(conta, `/${codigo}`, { method: 'DELETE' }),
  };
}
