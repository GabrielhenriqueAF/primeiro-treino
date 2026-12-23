// O que a revisão independente da versão 2 encontrou. Cada teste reproduz um defeito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { agendaVisivel, avisosDaAgenda, semanaDoPlano } from '../app/regras/agenda.js';
import { CHAVE, carregar, estadoInicial } from '../app/regras/armazenamento.js';
import { ESCADAS, FOCOS, GRUPOS } from '../app/regras/catalogo.js';
import { motivoDoDescanso, proximaData, situacaoHoje } from '../app/regras/frequencia.js';
import { calcularMetas } from '../app/regras/nutricao.js';
import { nomeDoTreino, nomesDosTreinos, planoDaSemana, resumoDaDivisao } from '../app/regras/plano.js';
import { fecharPerfil, respostasDe } from '../app/regras/respostas.js';
import { VERSAO_SAUDE, avaliarSeguranca } from '../app/regras/seguranca.js';
import * as S from '../app/regras/sessao.js';
import { ajusteDaMeta, avisoForaDoDia, comidaParaSeios, contaDoObjetivo } from '../app/textos.js';

const adulto = (o = {}) => ({ objetivo: 'gordura', objetivoEscolhido: null, idade: 50, local: 'A', dias: 3, focos: [], agenda: null, agendaDesde: null, prazo: null, inicioCiclo: null, versaoSaude: VERSAO_SAUDE, saude: [], liberado: false, incomodos: [], altura: 170, peso: 80, sexo: 'F', rotina: 'sentado', criadoEm: '2026-12-01', ...o });
const estado = (o = {}) => ({ ...estadoInicial(), ...o, perfil: adulto(o.perfil) });
const guardado = (perfil) => { const { versaoSaude, agendaDesde, ...antigo } = adulto(perfil); return carregar({ getItem: (k) => (k === CHAVE ? JSON.stringify({ ...estadoInicial(), perfil: antigo }) : null), setItem() {} }).estado; };
const feita = (data, treino, o = {}) => ({ data, treino, status: 'concluida', itens: [], ...o });
const agenda = (...dias) => ({ dias, hora: '19:00' });
const fichas = Object.fromEntries([...Object.values(GRUPOS).flat().map((x) => x.id), ...Object.values(ESCADAS).flat()].map((id) => [id, { tipo: 'corpo' }]));

test('quem vem da versão anterior responde as perguntas novas de saúde antes de treinar e de cortar comida', () => {
  const e = guardado({});
  assert.deepEqual([avaliarSeguranca(e.perfil).saudeAntiga, avaliarSeguranca(e.perfil).podeTreinar], [true, false]);
  assert.deepEqual(calcularMetas(e.perfil), { ok: false, motivo: 'saudeAntiga' });
  assert.equal(S.iniciarSessao(e, fichas, new Date(2026, 11, 22)).emAndamento, null);
  const respondeu = fecharPerfil({ ...respostasDe(e.perfil), saude: [], versaoSaude: VERSAO_SAUDE }, '2026-12-22', e.perfil);
  assert.equal(avaliarSeguranca(respondeu).podeTreinar, true);
  assert.equal(calcularMetas(respondeu).ok, true);
});
test('mudar só o destaque não conta como ter respondido as perguntas novas', () => {
  const { perfil } = guardado({});
  assert.equal(avaliarSeguranca(fecharPerfil({ ...respostasDe(perfil), focos: ['costas'] }, '2026-12-22', perfil)).saudeAntiga, true);
});
test('a liberação dada na versão anterior é confirmada de novo', () => {
  const { perfil } = guardado({ saude: ['coracao', 'rim'], liberado: true });
  const novo = fecharPerfil({ ...respostasDe(perfil), versaoSaude: VERSAO_SAUDE }, '2026-12-22', perfil);
  assert.deepEqual([novo.liberado, avaliarSeguranca(novo).precisaLiberacao], [false, true]);
});

test('antes dos 18 anos nunca são dois dias seguidos, mesmo com músculos diferentes', () => {
  const perfil = adulto({ idade: 15, focos: ['gluteo'] });
  const ontem = [feita('2026-12-21', 'I1')];
  assert.equal(situacaoHoje(estado({ perfil, sessoes: ontem }), '2026-12-22'), 'descanso');
  assert.equal(situacaoHoje(estado({ perfil: { ...perfil, idade: 30 }, sessoes: ontem }), '2026-12-22'), 'treinar');
  assert.equal(proximaData(perfil, '2026-12-21', 'I1'), '2026-12-23');
  const comDias = { ...perfil, agenda: agenda(1, 2, 3) };
  assert.deepEqual(semanaDoPlano(estado({ perfil: comDias }), '2026-12-21').map((t) => t.data), ['2026-12-21', '2026-12-23', '2026-12-28']);
  assert.match(avisosDaAgenda(comDias)[0], /18 anos/);
  assert.match(motivoDoDescanso(comDias), /18 anos/);
  assert.match(motivoDoDescanso(adulto()), /mesmos músculos|músculos de ontem/);
});

test('diminuir os seios: o aviso diz o que a meta de comida vai fazer de verdade', () => {
  assert.match(comidaParaSeios({ idade: 30, objetivo: 'saude' }), /peso é normal.*não corta/);
  assert.doesNotMatch(comidaParaSeios({ idade: 30, objetivo: 'gordura' }), /peso é normal/);
  assert.match(comidaParaSeios({ idade: 67, objetivo: 'gordura' }), /manter o peso/);
});
test('quem não deve comer menos não recebe a dica de comer menos', () => {
  assert.match(ajusteDaMeta(null), /coma um pouco menos/);
  for (const motivo of ['idade', 'pesoBaixo', 'pesoNormal', 'esperaMedico']) {
    assert.doesNotMatch(ajusteDaMeta(motivo), /menos/, motivo);
    assert.match(ajusteDaMeta(motivo), /médico|nutricionista/, motivo);
  }
});
test('peso muito baixo avisa em qualquer objetivo', () => {
  for (const objetivo of ['gordura', 'musculo', 'saude']) {
    assert.equal(calcularMetas(adulto({ objetivo, altura: 165, peso: 38 })).pesoAbaixo, true, objetivo);
    assert.equal(calcularMetas(adulto({ objetivo, altura: 165, peso: 55 })).pesoAbaixo, false, objetivo);
  }
});
test('quem espera a liberação do médico não recebe corte de calorias', () => {
  for (const s of ['cirurgia', 'tontura', 'dorPeito', 'supervisao', 'coracao']) {
    assert.equal(calcularMetas(adulto({ saude: [s] })).semCorte, 'esperaMedico', s);
    assert.equal(calcularMetas(adulto({ saude: [s], liberado: true })).semCorte, null, s);
  }
});
test('a explicação mostra o corte que foi feito, e não sempre 15%', () => {
  const conta = (o) => contaDoObjetivo(calcularMetas(adulto(o)));
  assert.match(conta({}), /tiramos 15%/);
  assert.match(conta({ idade: 50, altura: 145, peso: 43 }), /tiramos 7%/);
  assert.match(conta({ idade: 59, altura: 140, peso: 44 }), /não tiramos nada/);
  assert.match(conta({ sexo: 'M', altura: 190, peso: 160, rotina: 'pesado' }), /tiramos 12%/);
});

test('o nome do treino só promete o músculo que está nele', () => {
  const todos = Object.keys(FOCOS);
  const listas = todos.flatMap((a) => [[a], ...todos.filter((b) => b !== a).flatMap((b) => [[a, b], ...todos.filter((c) => c !== a && c !== b).map((c) => [a, b, c])])]);
  const errados = [];
  let vistos = 0;
  for (const local of ['A', 'H']) for (const focos of listas) for (const incomodos of [[], ['ombro'], ['joelho', 'lombar']]) {
    const p = { local, dias: 3, focos, incomodos };
    if (!nomesDosTreinos(local, 3, focos).includes('L3')) continue;
    vistos++;
    const primeiro = focos.find((f) => f !== 'abdomen');
    const grupos = planoDaSemana(p).treinos.L3.map((v) => v.grupo);
    const nome = nomeDoTreino(p, 'L3');
    if (nome.includes(` e ${FOCOS[primeiro].nome.toLowerCase()}`) !== FOCOS[primeiro].grupos.some((g) => grupos.includes(g))) errados.push(`${local} ${focos} [${incomodos}]: ${nome}`);
    assert.ok(resumoDaDivisao(p).endsWith(nome.slice('Treino '.length)), JSON.stringify(p));
  }
  assert.ok(vistos > 300);
  assert.deepEqual(errados.slice(0, 5), []);
});

test('dia marcado à mão conta como presença: não vira treino para repor', () => {
  // 22/12/2026 é terça. A segunda foi marcada com "Marcar que eu fui".
  const base = { perfil: { agenda: agenda(1, 3, 5) }, sessoes: [feita('2026-12-18', 'T3')] };
  assert.equal(situacaoHoje(estado({ ...base, checkins: ['2026-12-18', '2026-12-21'] }), '2026-12-22'), 'folga');
  assert.equal(situacaoHoje(estado({ ...base, checkins: ['2026-12-18'] }), '2026-12-22'), 'treinar');
  const pelaMetade = { ...base, checkins: ['2026-12-18', '2026-12-21'], sessoes: [...base.sessoes, feita('2026-12-21', 'T1', { status: 'parcial' })] };
  assert.equal(situacaoHoje(estado(pelaMetade), '2026-12-22'), 'treinar', 'treino pela metade ainda pode ser refeito');
});
test('dias de antes de a pessoa marcar a agenda não são falta', () => {
  const antes = adulto();
  const perfil = fecharPerfil({ ...antes, agenda: agenda(1, 3, 5) }, '2026-12-24', antes);
  assert.equal(perfil.agendaDesde, '2026-12-24');
  assert.equal(situacaoHoje(estado({ perfil, sessoes: [feita('2026-12-15', 'T1'), feita('2026-12-22', 'T2')] }), '2026-12-24'), 'folga');
  assert.equal(fecharPerfil({ ...perfil, focos: ['costas'] }, '2026-12-28', perfil).agendaDesde, '2026-12-24', 'os mesmos dias continuam valendo');
  assert.equal(fecharPerfil({ ...perfil, agenda: agenda(2, 4, 6) }, '2026-12-28', perfil).agendaDesde, '2026-12-28');
});
test('treino oferecido fora do dia marcado explica por quê', () => {
  const perfil = { agenda: agenda(1, 3, 5) };
  assert.match(avisoForaDoDia(estado({ perfil, sessoes: [feita('2026-12-18', 'T1')] }), '2026-12-22'), /repõe/);
  assert.match(avisoForaDoDia(estado({ perfil }), '2026-12-22'), /já pode começar/);
  assert.equal(avisoForaDoDia(estado({ perfil }), '2026-12-23'), null);
  assert.equal(avisoForaDoDia(estado({}), '2026-12-22'), null);
});
test('quem ainda não pode treinar não vê treino com data em lugar nenhum', () => {
  const e = estado({ perfil: { idade: 72, agenda: agenda(1, 2, 4) } });
  assert.equal(agendaVisivel(e).perfil.agenda, null);
  const liberado = estado({ perfil: { idade: 72, liberado: true, agenda: agenda(1, 2, 4) } });
  assert.equal(agendaVisivel(liberado), liberado);
});

test('quem já passou da adaptação não volta para menos séries ao escolher mais dias', () => {
  const s = (n, base) => Array.from({ length: n }, () => ({ data: '2026-12-21', status: 'concluida', ...(base && { base }) }));
  assert.equal(S.seriesBase([...s(6, 2), ...s(2, 3)], '2026-12-22', 5), 3);
  assert.equal(S.seriesBase(s(8, 2), '2026-12-22', 5), 2, 'nunca chegou às 3 séries');
  assert.equal(S.seriesBase(s(6), '2026-12-22', 4), 3, 'na versão anterior a adaptação acabava no sexto treino');
  assert.equal(S.seriesBase(s(5), '2026-12-22', 4), 2);
});
test('o treino guardado lembra com quantas séries foi feito', () => {
  let e = S.comecarExercicios(S.iniciarSessao(estado({}), fichas, new Date(2026, 11, 22, 19)));
  for (let i = 0; i < 40 && S.registrarSerie(e, { reps: 8 }, new Date(2026, 11, 22, 19, i)) !== e; i++) {
    e = S.registrarSerie(e, { reps: 8 }, new Date(2026, 11, 22, 19, i));
    const item = e.emAndamento.itens[e.emAndamento.passo];
    if (item.series.length === item.previstas) e = S.avaliar(e, 'bom', fichas).estado;
  }
  assert.equal(S.encerrar(e, new Date(2026, 11, 22, 20)).sessoes[0].base, 2);
});

// Achado em uso: os tracinhos já respondidos do quiz desciam 8 px, por causa de uma regra do calendário com o mesmo nome.
test('o estilo do calendário não mexe nos tracinhos do quiz', () => {
  const css = readFileSync(new URL('../estilo.css', import.meta.url), 'utf8');
  for (const classe of ['feito', 'atual']) assert.doesNotMatch(css, new RegExp(`(^|,\\s*)\\.${classe}[\\s{,]`, 'm'), classe);
});
