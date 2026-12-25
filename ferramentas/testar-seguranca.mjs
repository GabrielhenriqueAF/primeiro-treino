// Ataca as regras de servidor/firestore.rules no simulador oficial do Google, que roda só neste computador.
// Uso: node ferramentas/testar-seguranca.mjs <caminho do cloud-firestore-emulator.jar>
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { criarNuvem } from '../app/nuvem.js';
import { lerGrupo, novoCodigo } from '../app/regras/grupo.js';
import { ligarNuvemDeMentira, passeDeMentira } from './nuvem-de-mentira.mjs';

const PORTA = 8791, PROJETO = 'demo-gymling', HOJE = '2026-12-23';
const RAIZ = `http://127.0.0.1:${PORTA}`;
const BANCO = `${RAIZ}/v1/projects/${PROJETO}/databases/(default)/documents`;
const regras = fileURLToPath(new URL('../servidor/firestore.rules', import.meta.url));
const simulador = spawn('java', ['-jar', process.argv[2], '--host', '127.0.0.1', '--port', String(PORTA), '--rules', regras, '--project_id', PROJETO, '--single_project_mode', 'true'], { stdio: ['ignore', 'pipe', 'pipe'] });
let falas = ''; for (const s of [simulador.stdout, simulador.stderr]) s.on('data', (d) => { falas += d; });
const contas = createServer(ligarNuvemDeMentira(HOJE)); // só as contas: o Firestore é o do simulador

let ruins = 0;
async function caso(nome, fazer) {
  try { await fazer(); console.log(`✔ ${nome}`); } catch (e) { ruins++; console.log(`✖ ${nome}\n    ${e.message.split('\n').slice(0, 6).join('\n    ')}`); }
}
const negado = (p) => assert.rejects(p, (e) => { assert.equal(e.tipo, 'semPermissao'); return true; });

try {
  await new Promise((ok) => contas.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${contas.address().port}/nuvem`;
  for (let i = 0; ; i++) {
    if (simulador.exitCode !== null || i > 120) throw new Error(`o simulador não ligou:\n${falas.slice(-1200)}`);
    if (await fetch(RAIZ).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  const alguem = async () => { const n = criarNuvem({ contas: `${base}/contas`, renovar: `${base}/renovar`, banco: BANCO }); const conta = await n.novaConta(); return { n, conta, uid: conta.uid }; };
  const eu = (apelido, dias = []) => ({ apelido, dias, desde: HOJE });
  const novo = (uid, o = {}) => ({ nome: 'Turma', dono: uid, criadoEm: HOJE, pessoas: { [uid]: eu('Ana') }, ...o });
  /** Um pedido cru, para tentar o que o app nunca faria. */
  const cru = async (uid, metodo, caminho, corpo) => (await fetch(`${BANCO}${caminho}`, { method: metodo, headers: { ...(uid && { Authorization: `Bearer ${passeDeMentira(uid, PROJETO)}` }), 'Content-Type': 'application/json' }, body: corpo && JSON.stringify(corpo) })).status;
  const S = (v) => ({ stringValue: v });
  const P = (apelido, dias = [], mais = {}) => ({ mapValue: { fields: { apelido: S(apelido), desde: S(HOJE), dias: { arrayValue: { values: dias } }, ...mais } } });
  const gravar = (quem, codigo, uid, valor) => cru(quem, 'PATCH', `/grupos/${codigo}?updateMask.fieldPaths=${encodeURIComponent(`pessoas.\`${uid}\``)}&currentDocument.exists=true`, { fields: { pessoas: { mapValue: { fields: { [uid]: valor } } } } });
  const turma = async () => { const [ana, bia, caio] = [await alguem(), await alguem(), await alguem()]; const codigo = novoCodigo(); await ana.n.criar(ana.conta, codigo, novo(ana.uid)); await bia.n.gravarPessoa(bia.conta, codigo, eu('Bia', [HOJE])); await caio.n.gravarPessoa(caio.conta, codigo, eu('Caio')); return { ana, bia, caio, codigo }; };
  const ver = async (q, codigo) => lerGrupo(await q.n.buscar(q.conta, codigo));

  await caso('criar, entrar, contar presença, trocar apelido e sair', async () => {
    const { ana, bia, caio, codigo } = await turma();
    await bia.n.gravarPessoa(bia.conta, codigo, eu('Beatriz', ['2026-12-22', HOJE]));
    await caio.n.tirarPessoa(caio.conta, codigo, caio.uid);
    assert.deepEqual((await ver(ana, codigo)).pessoas.map((p) => [p.apelido, p.dias.length]).sort(), [['Ana', 0], ['Beatriz', 2]]);
  });
  await caso('o dono tira alguém, passa o grupo adiante, e o último apaga', async () => {
    const { ana, bia, caio, codigo } = await turma();
    await ana.n.tirarPessoa(ana.conta, codigo, caio.uid);
    await ana.n.tirarPessoa(ana.conta, codigo, ana.uid, bia.uid);
    const g = await ver(bia, codigo);
    assert.deepEqual([g.dono, g.pessoas.length], [bia.uid, 1]);
    await bia.n.apagar(bia.conta, codigo);
    await assert.rejects(bia.n.buscar(bia.conta, codigo), (e) => e.tipo === 'naoExiste');
  });
  await caso('grupo que não existe e código repetido dão o erro certo', async () => {
    const { ana, codigo } = await turma();
    const tipo = (t) => (e) => { assert.equal(e.tipo, t); return true; };
    await assert.rejects(ana.n.buscar(ana.conta, novoCodigo()), tipo('naoExiste'));
    await assert.rejects(ana.n.criar(ana.conta, codigo, novo(ana.uid)), (e) => ['jaExiste', 'semPermissao'].includes(e.tipo));
  });
  await caso('sem conta não lê nem escreve', async () => {
    const { ana, codigo } = await turma();
    assert.equal(await cru(null, 'GET', `/grupos/${codigo}`), 403);
    assert.equal(await gravar(null, codigo, 'x', P('X')), 403);
    assert.ok(ana);
  });
  await caso('ninguém consegue listar os grupos, nem o dono', async () => {
    const { ana } = await turma();
    assert.equal(await cru(ana.uid, 'GET', '/grupos'), 403);
    assert.equal(await cru(ana.uid, 'POST', ':runQuery', { structuredQuery: { from: [{ collectionId: 'grupos' }] } }), 403);
    assert.equal(await cru(ana.uid, 'GET', '/outra/coisa'), 403);
  });
  await caso('ninguém mexe na presença de outra pessoa, nem o dono', async () => {
    const { ana, bia, caio, codigo } = await turma();
    assert.equal(await gravar(caio.uid, codigo, bia.uid, P('Bia', [])), 403);
    assert.equal(await gravar(ana.uid, codigo, bia.uid, P('Bia', [])), 403);
    assert.equal(await gravar(ana.uid, codigo, 'inventado', P('Fantasma')), 403);
    await negado(caio.n.tirarPessoa(caio.conta, codigo, bia.uid));
    await negado(caio.n.tirarPessoa(caio.conta, codigo, ana.uid));
  });
  await caso('quem foi tirado não volta sozinho ao contar presença', async () => {
    const { ana, bia, codigo } = await turma();
    await bia.n.mudarMeu(bia.conta, codigo, 'dias', ['2026-12-22', HOJE]);
    await bia.n.mudarMeu(bia.conta, codigo, 'apelido', 'Beatriz');
    assert.deepEqual((await ver(ana, codigo)).pessoas.filter((p) => p.uid === bia.uid).map((p) => [p.apelido, p.dias.length]), [['Beatriz', 2]]);
    await ana.n.tirarPessoa(ana.conta, codigo, bia.uid);
    await negado(bia.n.mudarMeu(bia.conta, codigo, 'dias', [HOJE]));
    assert.equal((await ver(ana, codigo)).pessoas.length, 2);
  });
  await caso('ninguém toma o grupo, muda o nome ou apaga com gente dentro', async () => {
    const { ana, bia, caio, codigo } = await turma();
    const campo = (quem, nome, valor) => cru(quem, 'PATCH', `/grupos/${codigo}?updateMask.fieldPaths=${nome}`, { fields: { [nome]: valor } });
    assert.equal(await campo(caio.uid, 'dono', S(caio.uid)), 403);
    assert.equal(await campo(bia.uid, 'nome', S('Meu')), 403);
    assert.equal(await campo(ana.uid, 'extra', S('x')), 403);
    await negado(caio.n.apagar(caio.conta, codigo));
    await negado(ana.n.apagar(ana.conta, codigo));
    await negado(caio.n.tirarPessoa(caio.conta, codigo, caio.uid, caio.uid));
  });
  await caso('o dono não sai deixando o grupo sem dono, nem passa para quem não está nele', async () => {
    const { ana, codigo } = await turma();
    await negado(ana.n.tirarPessoa(ana.conta, codigo, ana.uid));
    await negado(ana.n.tirarPessoa(ana.conta, codigo, ana.uid, 'ninguem'));
  });
  await caso('dado fora do combinado não entra', async () => {
    const { bia, codigo } = await turma();
    const N = { integerValue: '5' };
    const ruins = { 'apelido vazio': P(''), 'apelido enorme': P('x'.repeat(21)), 'dia que não é dia': P('Bia', [S('<img>')]), 'dia com vírgula': P('Bia', [S(`${HOJE},`)]), 'número no lugar do dia': P('Bia', [N]), 'lista enorme': P('Bia', Array(41).fill(S(HOJE))), 'campo a mais': P('Bia', [], { peso: S('70') }), 'texto no lugar da pessoa': S('oi') };
    for (const [nome, valor] of Object.entries(ruins)) assert.equal(await gravar(bia.uid, codigo, bia.uid, valor), 403, nome);
    assert.equal(await gravar(bia.uid, codigo, bia.uid, P('x'.repeat(20), Array(40).fill(S(HOJE)))), 200, 'no limite passa');
  });
  await caso('grupo fora do combinado não é criado', async () => {
    const { n, conta, uid } = await alguem();
    const c = novoCodigo();
    await negado(n.criar(conta, 'curto', novo(uid)));
    await negado(n.criar(conta, c, novo('outra-pessoa')));
    await negado(n.criar(conta, c, novo(uid, { nome: '' })));
    await negado(n.criar(conta, c, novo(uid, { nome: 'x'.repeat(31) })));
    await negado(n.criar(conta, c, novo(uid, { extra: 'x' })));
    await negado(n.criar(conta, c, novo(uid, { pessoas: { [uid]: eu('Ana'), outro: eu('Falso') } })));
    await negado(n.criar(conta, c, novo(uid, { pessoas: {} })));
  });
  await caso('o grupo para em 50 pessoas', async () => {
    const { ana, codigo } = await turma();
    for (let i = 0; i < 47; i++) assert.equal(await gravar(`u${i}`, codigo, `u${i}`, P(`P${i}`)), 200);
    assert.equal(await gravar('u99', codigo, 'u99', P('Demais')), 403);
    assert.equal((await ver(ana, codigo)).pessoas.length, 50);
    await ana.n.gravarPessoa(ana.conta, codigo, eu('Ana', [HOJE])); // quem já está dentro continua contando
  });
} catch (e) {
  ruins++;
  console.log(e.message);
} finally {
  contas.close();
  simulador.kill();
}
console.log(ruins ? `${ruins} com problema` : 'Tudo certo.');
process.exitCode = ruins ? 1 : 0;
