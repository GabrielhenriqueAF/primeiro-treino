// O caminho inteiro de quem usa o grupo, cada pessoa com o próprio aparelho, contra o servidor de mentira.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { GRUPO_DE_EXEMPLO, ligarNuvemDeMentira } from '../ferramentas/nuvem-de-mentira.mjs';
import { criarNuvem, enderecosDaNuvem } from '../app/nuvem.js';
import { criarParticipacao } from '../app/participar.js';
import { estadoInicial } from '../app/regras/armazenamento.js';

const HOJE = '2026-12-23';
let servidor, origem;
before(async () => {
  servidor = createServer(ligarNuvemDeMentira(HOJE));
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  origem = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

/** Um celular: os dados dele, a conversa dele e quantas vezes gravou no servidor. */
function celular(...checkins) {
  const c = { estado: { ...estadoInicial(), checkins }, gravou: 0, semRede: false };
  const nuvem = criarNuvem(enderecosDaNuvem({ hostname: 'localhost', origin: origem }, null));
  const vigiada = Object.fromEntries(Object.entries(nuvem).map(([nome, f]) => [nome, async (...a) => {
    if (c.semRede) throw Object.assign(new Error(), { tipo: 'semInternet' });
    if (nome === 'mudarMeu') c.gravou++;
    return f(...a);
  }]));
  c.p = criarParticipacao({ nuvem: vigiada, ler: () => c.estado, mudar: (fn) => { c.estado = fn(c.estado); }, hoje: () => HOJE });
  c.treinou = (dia) => { c.estado = { ...c.estado, checkins: [...c.estado.checkins, dia].sort() }; };
  return c;
}
const turma = async () => {
  const [ana, bia] = [celular('2026-12-01'), celular()];
  await ana.p.criar('Turma', 'Ana');
  await bia.p.entrar(ana.estado.grupo.codigo, 'Bia');
  return { ana, bia };
};
const nomes = (g) => g.pessoas.map((p) => p.apelido).sort();
const tipo = (t) => (e) => { assert.equal(e.tipo, t); return true; };

test('criar um grupo, chamar alguém, e cada um ver o outro', async () => {
  const { ana, bia } = await turma();
  assert.equal(bia.estado.grupo.nome, 'Turma', 'o nome do grupo vem do servidor');
  assert.deepEqual(nomes(await ana.p.ver()), ['Ana', 'Bia']);
});
test('a presença marcada chega ao grupo, e nada é gravado de novo à toa', async () => {
  const { ana, bia } = await turma();
  await bia.p.enviar();
  assert.equal(bia.gravou, 0, 'nada mudou');
  bia.treinou(HOJE);
  await bia.p.enviar(); await bia.p.enviar();
  assert.equal(bia.gravou, 1);
  assert.deepEqual((await ana.p.ver()).pessoas.find((p) => p.apelido === 'Bia').dias, [HOJE]);
});
test('sem internet a presença espera, e vai quando a conexão volta', async () => {
  const { ana, bia } = await turma();
  bia.semRede = true; bia.treinou(HOJE);
  await bia.p.enviar(); // não pode dar erro: a pessoa está no meio do treino
  bia.semRede = false;
  await bia.p.enviar();
  assert.equal(bia.gravou, 0, 'não insiste a cada toque na tela');
  await bia.p.enviar(true);
  assert.deepEqual((await ana.p.ver()).pessoas.find((p) => p.apelido === 'Bia').dias, [HOJE]);
});
test('quem foi tirado não volta sozinho no treino seguinte', async () => {
  const { ana, bia } = await turma();
  await ana.p.tirar(bia.estado.grupo.conta.uid);
  bia.treinou(HOJE);
  await bia.p.enviar();
  assert.deepEqual(nomes(await ana.p.ver()), ['Ana']);
  await assert.rejects(bia.p.ver(), tipo('fora'));
  bia.p.esquecer();
  assert.deepEqual([bia.estado.grupo, bia.estado.checkins], [null, [HOJE]], 'os treinos dela continuam');
});
test('sair tira os dados do servidor, e o grupo segue com outra pessoa no comando', async () => {
  const { ana, bia } = await turma();
  await ana.p.sair();
  assert.equal(ana.estado.grupo, null);
  const g = await bia.p.ver();
  assert.deepEqual([nomes(g), g.dono], [['Bia'], bia.estado.grupo.conta.uid]);
  const { codigo } = bia.estado.grupo;
  await bia.p.sair();
  await assert.rejects(celular().p.entrar(codigo, 'Caio'), tipo('naoExiste'));
});
test('sair sem internet avisa e não finge que saiu', async () => {
  const { bia } = await turma();
  bia.semRede = true;
  await assert.rejects(bia.p.sair(), tipo('semInternet'));
  assert.ok(bia.estado.grupo);
});
test('trocar o apelido muda só o apelido', async () => {
  const { ana, bia } = await turma();
  bia.treinou(HOJE); await bia.p.enviar();
  await bia.p.trocarApelido('Beatriz');
  assert.equal(bia.estado.grupo.apelido, 'Beatriz');
  assert.deepEqual((await ana.p.ver()).pessoas.find((p) => p.apelido === 'Beatriz').dias, [HOJE]);
});
test('uma cópia antiga trazida de volta se acerta sozinha com o servidor', async () => {
  const { bia } = await turma();
  bia.treinou(HOJE); await bia.p.enviar();
  bia.estado = { ...bia.estado, checkins: [], grupo: { ...bia.estado.grupo, enviado: '' } }; // a cópia é de antes do treino
  await bia.p.ver();
  assert.deepEqual((await bia.p.ver()).pessoas.find((p) => p.apelido === 'Bia').dias, []);
});
test('código errado e grupo cheio não deixam nada pela metade', async () => {
  const c = celular();
  await assert.rejects(c.p.entrar('zzzzzzzzzz', 'Caio'), tipo('naoExiste'));
  assert.equal(c.estado.grupo, null);
  const { ana } = await turma();
  const { codigo } = ana.estado.grupo;
  await Promise.all(Array.from({ length: 48 }, (_, i) => celular().p.entrar(codigo, `P${i}`)));
  await assert.rejects(c.p.entrar(codigo, 'Caio'), tipo('cheio'));
  assert.equal(c.estado.grupo, null);
});
test('o grupo de exemplo do localhost abre com gente dentro', async () => {
  const c = celular(HOJE);
  await c.p.entrar(GRUPO_DE_EXEMPLO, 'Eu');
  assert.equal((await c.p.ver()).pessoas.length, 5);
});
