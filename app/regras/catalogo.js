// Planos, substitutos, vetos e escadas. É aqui que se muda o treino.
// Tabelas da seção 5 do projeto. Locais: A = academia, H = casa com halteres, N = casa sem nada.

// Cada exercício: [id, locais]. "foco" é o tipo de movimento: a troca prefere o mesmo foco.
const lista = (foco, ...itens) => itens.map(([id, locais]) => ({ id, locais, foco }));

// Substitutos por grupo muscular, na ordem de preferência.
export const GRUPOS = {
  quad: [
    ...lista('agachar', ['leg-press', 'A'], ['dumbbell-goblet-squat', 'AH'], ['single-leg-press', 'A'], ['bodyweight-sumo-squat', 'AHN'], ['sit-to-stand', 'AHN'],
      ['smith-machine-squat', 'A'], ['hack-squat', 'A'], ['pendulum-squat', 'A']),
    ...lista('estender', ['leg-extension', 'A']),
  ],
  post: [
    ...lista('dobrar', ['seated-leg-curl', 'A'], ['lying-leg-curl', 'A'], ['kneeling-leg-curl', 'A'], ['dumbbell-stiff-leg-deadlift', 'AH']),
    ...lista('gluteo', ['bodyweight-hip-thrust', 'AHN'], ['feet-elevated-glute-bridge', 'AHN'], ['machine-hip-thrust', 'A'], ['machine-glute-kickback', 'A'], ['cable-glute-kickback', 'A']),
    ...lista('lateral', ['machine-hip-abduction', 'A'], ['cable-hip-abduction', 'A'], ['side-lying-hip-abduction', 'AHN']),
  ],
  adutor: lista('fechar', ['machine-hip-adduction', 'A']),
  pant: lista('subir', ['machine-calf-press', 'A'], ['leg-press-calf-raise', 'A'], ['smith-machine-standing-calf-raise', 'A'], ['bodyweight-standing-calf-raise', 'AHN']),
  peito: [
    ...lista('empurrar', ['machine-chest-press', 'A'], ['machine-decline-chest-press', 'A'], ['dumbbell-bench-press', 'A'], ['smith-machine-bench-press', 'A'],
      ['dumbbell-incline-bench-press', 'A'], ['smith-machine-incline-bench-press', 'A'], ['assisted-chest-dip', 'A'], ['dumbbell-floor-press', 'H'], ['wall-push-up', 'AHN']),
    ...lista('abracar', ['pec-deck-fly', 'A'], ['cable-standing-chest-fly', 'A']),
  ],
  costas: [
    ...lista('remar', ['machine-seated-row', 'A'], ['cable-seated-row', 'A'], ['machine-seated-close-grip-row', 'A'], ['machine-t-bar-row', 'A'], ['cable-standing-row', 'A'],
      ['dumbbell-single-arm-row', 'AH'], ['dumbbell-bent-over-row', 'AH'], ['prone-y-t-w-raise', 'AHN']),
    ...lista('puxar', ['lat-pulldown', 'A'], ['neutral-grip-lat-pulldown', 'A'], ['reverse-grip-lat-pulldown', 'A'], ['machine-lat-pulldown', 'A'], ['machine-high-row', 'A'],
      ['assisted-pull-up', 'A'], ['machine-pullover', 'A'], ['cable-straight-arm-pulldown', 'A']),
    ...lista('lombar', ['floor-back-extension', 'AHN'], ['back-extension', 'A']),
  ],
  ombro: [
    ...lista('empurrar', ['machine-shoulder-press', 'A'], ['dumbbell-seated-shoulder-press', 'AH'], ['smith-machine-seated-shoulder-press', 'A']),
    ...lista('lateral', ['dumbbell-lateral-raise', 'AH'], ['machine-lateral-raise', 'A'], ['cable-lateral-raise', 'A']),
    ...lista('atras', ['reverse-pec-deck-fly', 'A'], ['cable-face-pull', 'A'], ['cable-high-reverse-fly', 'A'], ['prone-y-t-w-raise', 'AHN']),
  ],
  triceps: lista('esticar', ['cable-triceps-pushdown', 'A'], ['cable-rope-triceps-pushdown', 'A'], ['machine-triceps-extension', 'A'], ['cable-overhead-triceps-extension', 'A'],
    ['dumbbell-overhead-triceps-extension', 'AH'], ['dumbbell-triceps-kickback', 'AH'], ['machine-triceps-dip', 'A'], ['assisted-triceps-dip', 'A']),
  biceps: lista('dobrar', ['dumbbell-curl', 'AH'], ['dumbbell-hammer-curl', 'AH'], ['machine-preacher-curl', 'A'], ['cable-single-arm-curl', 'A'], ['cable-hammer-curl', 'A']),
  abdomen: [
    ...lista('firmar', ['kneeling-plank', 'AHN'], ['dead-bug', 'AHN'], ['bird-dog', 'AHN'], ['plank', 'AHN'], ['cable-pallof-press', 'A']),
    ...lista('dobrar', ['machine-crunch', 'A'], ['cable-kneeling-crunch', 'A']),
  ],
};

export const NOME_GRUPO = {
  quad: 'Frente da coxa', post: 'Atrás da coxa e glúteo', adutor: 'Parte de dentro da coxa', pant: 'Panturrilha', peito: 'Peito', costas: 'Costas',
  ombro: 'Ombro', triceps: 'Tríceps (atrás do braço)', biceps: 'Bíceps (frente do braço)', abdomen: 'Abdômen',
};

// Não entram quando a pessoa marca o incômodo. É cautela para quem treina sem supervisão:
// as diretrizes de fisioterapia recomendam exercício nos três casos (docs/estudos.md).
export const VETOS = {
  joelho: ['dumbbell-goblet-squat', 'leg-extension', 'bodyweight-sumo-squat', 'reverse-lunge', 'smith-machine-squat', 'hack-squat', 'pendulum-squat'],
  lombar: ['dumbbell-stiff-leg-deadlift', 'dumbbell-bent-over-row', 'floor-back-extension', 'back-extension', 'dumbbell-goblet-squat', 'dumbbell-triceps-kickback',
    'smith-machine-squat', 'smith-machine-standing-calf-raise', 'machine-crunch', 'cable-kneeling-crunch'],
  ombro: ['machine-shoulder-press', 'dumbbell-seated-shoulder-press', 'smith-machine-seated-shoulder-press', 'dumbbell-lateral-raise', 'machine-lateral-raise', 'cable-lateral-raise',
    'dumbbell-bench-press', 'smith-machine-bench-press', 'dumbbell-incline-bench-press', 'smith-machine-incline-bench-press', 'assisted-chest-dip',
    'pec-deck-fly', 'cable-standing-chest-fly', 'dumbbell-overhead-triceps-extension', 'cable-overhead-triceps-extension', 'machine-triceps-dip', 'assisted-triceps-dip',
    'assisted-pull-up', 'machine-pullover', 'incline-push-up', 'kneeling-push-up', 'push-up'],
};

// Continuam permitidos, com um aviso na tela.
const MEIO_CAMINHO = 'Por causa do joelho, desça só até a metade. Se doer, pare.';
export const CUIDADOS = {
  joelho: { 'leg-press': MEIO_CAMINHO, 'single-leg-press': MEIO_CAMINHO, 'sit-to-stand': 'Por causa do joelho, use um assento mais alto. Se doer, pare.' },
  lombar: { 'leg-press': 'Por causa da lombar, não deixe o quadril desgrudar do encosto.', 'single-leg-press': 'Por causa da lombar, não deixe o quadril desgrudar do encosto.' },
};
export const cuidados = (incomodos, id) => incomodos.map((i) => CUIDADOS[i]?.[id]).filter(Boolean);

// Do mais fácil para o mais difícil.
export const ESCADAS = {
  flexao: ['wall-push-up', 'incline-push-up', 'kneeling-push-up', 'push-up'],
  agachamento: ['sit-to-stand', 'bodyweight-sumo-squat', 'reverse-lunge'],
  quadril: ['bodyweight-hip-thrust', 'single-leg-glute-bridge'],
  prancha: ['kneeling-plank', 'plank'],
};

const fixo = (grupo, id) => ({ grupo, id });
const escada = (grupo, nome) => ({ grupo, escada: nome });
const FLEXAO = escada('peito', 'flexao');
const AGACHAMENTO = escada('quad', 'agachamento');
const QUADRIL = escada('post', 'quadril');
const PRANCHA = escada('abdomen', 'prancha');

export const PLANOS = {
  A: {
    A: [fixo('quad', 'leg-press'), fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('post', 'seated-leg-curl'), fixo('triceps', 'cable-triceps-pushdown'), PRANCHA],
    B: [fixo('quad', 'dumbbell-goblet-squat'), fixo('costas', 'machine-seated-row'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'machine-shoulder-press'), QUADRIL, fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    S1: [fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('ombro', 'machine-shoulder-press'), fixo('costas', 'machine-seated-row'), fixo('triceps', 'cable-triceps-pushdown'), fixo('biceps', 'dumbbell-curl')],
    I1: [fixo('quad', 'leg-press'), fixo('post', 'seated-leg-curl'), fixo('post', 'machine-hip-abduction'), fixo('pant', 'machine-calf-press'), PRANCHA],
    S2: [fixo('peito', 'dumbbell-bench-press'), fixo('costas', 'cable-seated-row'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('triceps', 'cable-rope-triceps-pushdown')],
    I2: [fixo('quad', 'dumbbell-goblet-squat'), fixo('quad', 'leg-extension'), fixo('post', 'lying-leg-curl'), QUADRIL, fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'dead-bug')],
  },
  H: {
    A: [fixo('quad', 'dumbbell-goblet-squat'), fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), QUADRIL, fixo('biceps', 'dumbbell-curl'), PRANCHA],
    B: [fixo('post', 'dumbbell-stiff-leg-deadlift'), FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), AGACHAMENTO, fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('abdomen', 'dead-bug')],
  },
  N: {
    A: [AGACHAMENTO, FLEXAO, QUADRIL, fixo('costas', 'prone-y-t-w-raise'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    B: [AGACHAMENTO, FLEXAO, fixo('post', 'side-lying-hip-abduction'), fixo('costas', 'floor-back-extension'), fixo('abdomen', 'bird-dog'), fixo('abdomen', 'dead-bug')],
  },
};

export const NOME_TREINO = { A: 'Treino A', B: 'Treino B', S1: 'Superior 1', I1: 'Inferior 1', S2: 'Superior 2', I2: 'Inferior 2' };
