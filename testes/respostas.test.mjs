import test from 'node:test';
import assert from 'node:assert/strict';
import { DIVISOES, divisoesPara, lerIdade, lerAltura, lerPesoDoCorpo, maxDias, perguntas, fecharPerfil, respostasDe } from '../app/regras/respostas.js';
import { FOCOS, focosDoLocal } from '../app/regras/catalogo.js';

test('idade aceita só número inteiro possível', () => {
  assert.equal(lerIdade(' 30 '), 30);
  for (const x of ['', '0', '7,5', '121', 'trinta', '-5']) assert.equal(lerIdade(x), null, x);
});
test('altura aceita centímetros ou metros', () => {
  for (const x of ['170', '1,70', '1.70', '1,7', '1,70 m', '170 cm']) assert.equal(lerAltura(x), 170, x);
  for (const x of ['', '17', '300', '3,5', 'alto']) assert.equal(lerAltura(x), null, x);
});
test('peso do corpo aceita vírgula e recusa valores impossíveis', () => {
  assert.equal(lerPesoDoCorpo('72,5'), 72.5);
  for (const x of ['', '10', '500', 'x']) assert.equal(lerPesoDoCorpo(x), null, x);
});
test('perguntas do corpo só aparecem para quem pode ter meta de comida', () => {
  const adulto = { idade: 30, saude: [], liberado: false };
  assert.deepEqual(perguntas(adulto), ['objetivo', 'idade', 'sexo', 'saude', 'incomodos', 'local', 'foco', 'dias', 'quando', 'prazo', 'fotos', 'corpo', 'rotina']);
  assert.ok(!perguntas({ ...adulto, idade: 16 }).includes('corpo'));
  assert.ok(!perguntas({ ...adulto, saude: ['gravidez'] }).includes('rotina'));
  assert.ok(!perguntas({ ...adulto, altura: null, pulouCorpo: true }).includes('rotina'));
});
test('fechar o perfil corrige dias de casa sem peso e guarda só o que vale', () => {
  const p = fecharPerfil({ objetivo: 'gordura', idade: 30, local: 'N', dias: 5, saude: [], incomodos: ['joelho'], pulouCorpo: true, altura: 170, peso: 70, sexo: 'F' }, '2026-12-22');
  assert.deepEqual(p, { objetivo: 'gordura', objetivoEscolhido: null, idade: 30, local: 'N', dias: 4, focos: [], agenda: null, agendaDesde: null, prazo: null, inicioCiclo: null, saude: [], versaoSaude: 2, liberado: false, incomodos: ['joelho'], altura: null, peso: null, sexo: 'F', rotina: null, criadoEm: '2026-12-22' });
});
const adulta = (o) => ({ objetivo: 'musculo', idade: 30, sexo: 'F', local: 'A', dias: 3, saude: [], incomodos: [], pulouCorpo: true, ...o });
test('limite de dias: 5 para adultos com peso ou barra; sem nada, 4; antes dos 18, 3', () => {
  assert.equal(maxDias({ local: 'A', idade: 30 }), 5);
  assert.equal(maxDias({ local: 'H', idade: 18 }), 5);
  assert.equal(maxDias({ local: 'A', idade: 17 }), 3);
  assert.equal(maxDias({ local: 'N', idade: 30 }), 4);
  assert.equal(maxDias({ local: 'B', idade: 30 }), 5);
  assert.equal(maxDias({ local: 'N', idade: 17 }), 3);
  assert.equal(fecharPerfil(adulta({ idade: 16, dias: 5 }), '2026-12-22').dias, 3);
});
test('foco que não existe no local sai do perfil; no máximo 3', () => {
  assert.deepEqual(fecharPerfil(adulta({ local: 'N', focos: ['costas', 'gluteo'] }), '2026-12-22').focos, ['gluteo']);
  assert.deepEqual(fecharPerfil(adulta({ focos: ['costas', 'gluteo', 'peito', 'ombro', 'xx'] }), '2026-12-22').focos, ['costas', 'gluteo', 'peito']);
});
test('diminuir os seios: só para adulta que pode ter meta de comida, e nunca junto com outro foco', () => {
  const tem = (o) => divisoesPara(adulta(o)).some((d) => d.id === 'seios');
  assert.ok(tem({}));
  assert.ok(tem({ sexo: 'X' }));
  for (const o of [{ sexo: 'M' }, { idade: 17 }, { saude: ['transtorno'] }, { saude: ['amamentacao'] }, { saude: ['gravidez'] }]) {
    assert.ok(!tem(o), JSON.stringify(o));
    assert.deepEqual(fecharPerfil(adulta({ ...o, focos: ['seios'] }), '2026-12-22').focos, [], JSON.stringify(o));
  }
  assert.deepEqual(fecharPerfil(adulta({ focos: ['seios'] }), '2026-12-22').focos, ['seios']);
  assert.deepEqual(fecharPerfil(adulta({ focos: ['gluteo', 'seios'] }), '2026-12-22').focos, ['gluteo']);
});
test('todas as divisões prontas aparecem para qualquer sexo, só muda a ordem', () => {
  const ids = (sexo) => divisoesPara(adulta({ sexo })).map((d) => d.id);
  assert.deepEqual(ids('F').filter((x) => x !== 'seios').sort(), ids('M').sort());
  assert.equal(ids('F')[0], 'gluteo');
  assert.equal(ids('M')[0], 'costas');
  assert.equal(ids('X')[0], 'tudo');
});
test('divisões prontas só usam focos que existem no local', () => {
  for (const d of DIVISOES) for (const f of d.focos) assert.ok(FOCOS[f] || f === 'seios', f);
  for (const d of divisoesPara(adulta({ local: 'N' }))) for (const f of d.focos) assert.ok(focosDoLocal('N').includes(f) || f === 'seios', f);
});
test('agenda guardada só quando tem a mesma quantidade de dias do plano', () => {
  const agenda = { dias: [1, 3, 5], hora: '19:00' };
  assert.deepEqual(fecharPerfil(adulta({ agenda }), '2026-12-22').agenda, agenda);
  assert.equal(fecharPerfil(adulta({ agenda, dias: 4 }), '2026-12-22').agenda, null);
  assert.equal(fecharPerfil(adulta({ agenda: null }), '2026-12-22').agenda, null);
});
test('o prazo começa a contar hoje e só recomeça quando o foco ou o prazo muda', () => {
  const antes = fecharPerfil(adulta({ focos: ['costas'], prazo: 12 }), '2026-10-01');
  assert.equal(antes.inicioCiclo, '2026-10-01');
  assert.equal(fecharPerfil({ ...antes, dias: 4 }, '2026-12-22', antes).inicioCiclo, '2026-10-01');
  assert.equal(fecharPerfil({ ...antes, focos: ['peito'] }, '2026-12-22', antes).inicioCiclo, '2026-12-22');
  assert.equal(fecharPerfil({ ...antes, prazo: 8 }, '2026-12-22', antes).inicioCiclo, '2026-12-22');
  assert.equal(fecharPerfil({ ...antes, prazo: null }, '2026-12-22', antes).inicioCiclo, null);
});
test('mudar as respostas de saúde pede a liberação de novo', () => {
  const antes = { objetivo: 'saude', idade: 30, local: 'A', dias: 3, saude: ['diabetes'], liberado: true, incomodos: [], criadoEm: '2026-01-01' };
  assert.equal(fecharPerfil(antes, '2026-12-22', antes).liberado, true);
  assert.equal(fecharPerfil({ ...antes, saude: ['diabetes', 'coracao'] }, '2026-12-22', antes).liberado, false);
  assert.equal(fecharPerfil(antes, '2026-12-22', antes).criadoEm, '2026-01-01');
});
test('sair de "diminuir os seios" devolve o objetivo que a pessoa tinha escolhido', () => {
  const comSeios = fecharPerfil(adulta({ focos: ['seios'] }), '2026-12-22');
  assert.equal(comSeios.objetivo, 'gordura');
  const outro = fecharPerfil({ ...respostasDe(comSeios), focos: ['gluteo'] }, '2026-12-23', comSeios);
  assert.equal(outro.objetivo, 'musculo');
  const semMudar = fecharPerfil(respostasDe(comSeios), '2026-12-23', comSeios);
  assert.equal(semMudar.objetivo, 'gordura');
  assert.equal(respostasDe(semMudar).objetivo, 'musculo');
});
test('escolher de novo o mesmo foco e prazo, depois que ele acabou, começa na semana 1', () => {
  const velho = fecharPerfil(adulta({ focos: ['gluteo'], prazo: 8 }), '2026-12-22');
  assert.equal(fecharPerfil(respostasDe(velho), '2027-01-10', velho).inicioCiclo, '2026-12-22');
  assert.equal(fecharPerfil(respostasDe(velho), '2027-02-20', velho).inicioCiclo, '2027-02-20');
});
