// Um servidor de grupos de mentira, para usar a aba Grupo no localhost sem internet e sem Firebase.
// Responde como o Firebase nos poucos pedidos que o app faz. Guarda tudo na memória: ao desligar, some.
// Só recusa quem foi tirado do grupo. As regras de verdade são testadas com ferramentas/testar-seguranca.mjs.
import { randomBytes } from 'node:crypto';
import { hojeLocal, somarDias } from '../app/regras/datas.js';

export const GRUPO_DE_EXEMPLO = 'turmadagym';

const texto = (v) => ({ stringValue: v });
const pessoa = (apelido, dias) => ({ mapValue: { fields: { apelido: texto(apelido), desde: texto(dias[0]), dias: { arrayValue: { values: dias.map(texto) } } } } });
const exemplo = (hoje) => {
  const ha = (...n) => n.map((x) => somarDias(hoje, -x));
  return { nome: texto('Turma da academia'), dono: texto('ana'), criadoEm: texto(somarDias(hoje, -20)), pessoas: { mapValue: { fields: {
    ana: pessoa('Ana', ha(16, 14, 9, 7, 2, 1, 0)), bruno: pessoa('Bruno', ha(15, 8, 1)), carla: pessoa('Carla', ha(12, 6, 4, 2, 0)), diego: pessoa('Diego', ha(18)),
  } } } };
};

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
/** Um passe sem assinatura. O simulador do Google aceita; o Firebase de verdade, não. */
export const passeDeMentira = (uid, projeto = 'demo-gymling') => {
  const agora = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${projeto}`, aud: projeto, sub: uid, user_id: uid, auth_time: agora, iat: agora, exp: agora + 3600, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
};

/** 'pessoas.`abc`' vira ['pessoas', 'abc']. */
const partes = (caminho) => [...caminho.matchAll(/`([^`]+)`|([^.`]+)/g)].map((m) => m[1] ?? m[2]);
function mudarCampo(alvo, corpo, [campo, ...resto]) {
  if (!resto.length) {
    if (corpo?.[campo]) alvo[campo] = corpo[campo];
    else delete alvo[campo];
    return;
  }
  alvo[campo] ??= { mapValue: { fields: {} } };
  mudarCampo((alvo[campo].mapValue.fields ??= {}), corpo?.[campo]?.mapValue?.fields, resto);
}

export function responder(grupos, metodo, url, corpo) {
  const { pathname, searchParams } = url;
  if (pathname === '/nuvem/contas') {
    const uid = randomBytes(14).toString('hex');
    return [200, { localId: uid, idToken: passeDeMentira(uid), refreshToken: `volta-${uid}`, expiresIn: '3600' }];
  }
  if (pathname === '/nuvem/renovar') {
    const uid = new URLSearchParams(corpo).get('refresh_token').replace(/^volta-/, '');
    return [200, { user_id: uid, id_token: passeDeMentira(uid), refresh_token: `volta-${uid}`, expires_in: '3600' }];
  }
  const [, resto] = pathname.match(/\/documents\/grupos(?:\/([^/]+))?$/) ?? [];
  const codigo = resto ?? searchParams.get('documentId');
  if (!codigo) return [404, {}];
  if (metodo === 'POST') {
    if (grupos.has(codigo)) return [409, {}];
    grupos.set(codigo, JSON.parse(corpo).fields);
  }
  const fields = grupos.get(codigo);
  if (!fields) return [404, {}];
  if (metodo === 'PATCH') {
    const novo = structuredClone(fields);
    for (const c of searchParams.getAll('updateMask.fieldPaths')) mudarCampo(novo, JSON.parse(corpo).fields, partes(c));
    if (Object.values(novo.pessoas.mapValue.fields).some((p) => !p.mapValue.fields.apelido)) return [403, {}];
    grupos.set(codigo, novo);
    return [200, { fields: novo }];
  }
  if (metodo === 'DELETE') { grupos.delete(codigo); return [200, {}]; }
  return [200, { fields }];
}

/** Para o servidor.mjs e para os testes. */
export function ligarNuvemDeMentira(hoje = hojeLocal()) {
  const grupos = new Map([[GRUPO_DE_EXEMPLO, exemplo(hoje)]]);
  return async (req, res) => {
    let corpo = '';
    for await (const p of req) corpo += p;
    const [status, json] = responder(grupos, req.method, new URL(req.url, 'http://x'), corpo);
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(json));
  };
}
