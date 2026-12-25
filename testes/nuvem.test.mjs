// A conversa com o servidor, contra o servidor de mentira que também liga no localhost.
// As regras de segurança são testadas à parte, no simulador do Google: ferramentas/testar-seguranca.mjs.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { GRUPO_DE_EXEMPLO, ligarNuvemDeMentira } from '../ferramentas/nuvem-de-mentira.mjs';
import { criarNuvem, enderecosDaNuvem } from '../app/nuvem.js';
import { lerGrupo } from '../app/regras/grupo.js';

const HOJE = '2026-12-23';
let servidor, enderecos;
before(async () => {
  servidor = createServer(ligarNuvemDeMentira(HOJE));
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  enderecos = enderecosDaNuvem({ hostname: 'localhost', origin: `http://127.0.0.1:${servidor.address().port}` }, null);
});
after(() => servidor.close());
const alguem = async () => { const n = criarNuvem(enderecos); const conta = await n.novaConta(); return { n, conta, uid: conta.uid }; };
const eu = (apelido, dias = []) => ({ apelido, dias, desde: HOJE });
const tipo = (t) => (e) => e.tipo === t;

test('criar, entrar, contar presença, sair', async () => {
  const [ana, bia] = [await alguem(), await alguem()];
  await ana.n.criar(ana.conta, 'abcdefghjk', { nome: 'Turma', dono: ana.uid, criadoEm: HOJE, pessoas: { [ana.uid]: eu('Ana') } });
  await bia.n.gravarPessoa(bia.conta, 'abcdefghjk', eu('Bia', [HOJE]));
  await ana.n.gravarPessoa(ana.conta, 'abcdefghjk', eu('Ana', ['2026-12-22', HOJE]));
  const g = lerGrupo(await bia.n.buscar(bia.conta, 'abcdefghjk'));
  assert.deepEqual(g.pessoas.map((p) => [p.apelido, p.dias.length]).sort(), [['Ana', 2], ['Bia', 1]]);
  await ana.n.tirarPessoa(ana.conta, 'abcdefghjk', ana.uid, bia.uid); // a dona sai e passa adiante
  const depois = lerGrupo(await bia.n.buscar(bia.conta, 'abcdefghjk'));
  assert.deepEqual([depois.dono, depois.pessoas.map((p) => p.apelido)], [bia.uid, ['Bia']]);
  await bia.n.apagar(bia.conta, 'abcdefghjk');
  await assert.rejects(bia.n.buscar(bia.conta, 'abcdefghjk'), tipo('naoExiste'));
});
test('grupo que não existe avisa, em vez de criar outro sem querer', async () => {
  const { n, conta } = await alguem();
  await assert.rejects(n.buscar(conta, 'zzzzzzzzzz'), tipo('naoExiste'));
  await assert.rejects(n.gravarPessoa(conta, 'zzzzzzzzzz', eu('X')), tipo('naoExiste'));
  await assert.rejects(n.buscar(conta, 'zzzzzzzzzz'), tipo('naoExiste'));
});
test('código repetido não apaga o grupo que já existe', async () => {
  const { n, conta, uid } = await alguem();
  const novo = { nome: 'Outro', dono: uid, criadoEm: HOJE, pessoas: { [uid]: eu('X') } };
  await assert.rejects(n.criar(conta, GRUPO_DE_EXEMPLO, novo), tipo('jaExiste'));
});
test('quem fechou o app volta com a mesma conta', async () => {
  const { conta } = await alguem();
  const outraVez = criarNuvem(enderecos);
  assert.equal(lerGrupo(await outraVez.buscar(conta, GRUPO_DE_EXEMPLO)).nome, 'Turma da academia');
});
test('sem internet, o erro diz isso', async () => {
  const n = criarNuvem({ ...enderecos, contas: 'http://127.0.0.1:1', renovar: 'http://127.0.0.1:1', banco: 'http://127.0.0.1:1' });
  await assert.rejects(n.novaConta(), tipo('semInternet'));
});
test('os endereços certos: de mentira no computador, do Google no site e no APK, e nenhum antes de o projeto existir', () => {
  const site = { hostname: 'x.github.io', origin: 'https://x.github.io' };
  assert.equal(enderecosDaNuvem(site, null), null);
  const real = enderecosDaNuvem(site, { projeto: 'gymling-x', chave: 'K' });
  assert.match(real.contas, /^https:\/\/identitytoolkit\.googleapis\.com\/.*key=K$/);
  assert.match(real.renovar, /^https:\/\/securetoken\.googleapis\.com\/.*key=K$/);
  assert.match(real.banco, /^https:\/\/firestore\.googleapis\.com\/v1\/projects\/gymling-x\//);
  assert.match(enderecosDaNuvem({ hostname: 'localhost', origin: 'http://localhost:5173' }, { projeto: 'gymling-x', chave: 'K' }).banco, /^http:\/\/localhost:5173\/nuvem\//);
  const java = readFileSync(new URL('../android/java/io/github/gabrielhenriqueaf/gymling/Principal.java', import.meta.url), 'utf8');
  for (const endereco of [real.contas, real.renovar, real.banco]) assert.ok(java.includes(`"${new URL(endereco).hostname}"`), endereco);
});
