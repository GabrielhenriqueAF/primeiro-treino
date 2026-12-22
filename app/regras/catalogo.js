// Planos, substitutos, vetos e escadas. É aqui que se muda o treino.
// Tabelas da seção 5 do projeto. Locais: A = academia, H = casa com halteres, N = casa sem nada.

// Cada exercício: [id, locais]. "foco" é o tipo de movimento: a troca prefere o mesmo foco.
const lista = (foco, ...itens) => itens.map(([id, locais]) => ({ id, locais, foco }));

// Substitutos por grupo muscular, na ordem de preferência. Os mais difíceis ficam no fim.
export const GRUPOS = {
  quad: [
    ...lista('agachar', ['leg-press', 'A'], ['dumbbell-goblet-squat', 'AH'], ['single-leg-press', 'A'], ['bodyweight-sumo-squat', 'AHN'], ['sit-to-stand', 'AHN'],
      ['smith-machine-squat', 'A'], ['hack-squat', 'A'], ['pendulum-squat', 'A'], ['wide-stance-leg-press', 'A'], ['dumbbell-sumo-squat', 'AH'], ['smith-machine-sumo-squat', 'A'], ['barbell-back-squat', 'A']),
    ...lista('passada', ['dumbbell-split-squat', 'AH'], ['split-squat', 'AHN'], ['dumbbell-forward-lunge', 'AH'], ['step-up', 'AHN'], ['dumbbell-step-up', 'AH'],
      ['bulgarian-split-squat', 'AHN'], ['dumbbell-bulgarian-split-squat', 'AH']),
    ...lista('estender', ['leg-extension', 'A'], ['single-leg-extension', 'A']),
  ],
  post: [
    ...lista('dobrar', ['seated-leg-curl', 'A'], ['lying-leg-curl', 'A'], ['kneeling-leg-curl', 'A'], ['dumbbell-lying-leg-curl', 'A']),
    ...lista('inclinar', ['dumbbell-stiff-leg-deadlift', 'AH'], ['dumbbell-romanian-deadlift', 'AH'], ['barbell-romanian-deadlift', 'A']),
    ...lista('ponte', ['feet-elevated-glute-bridge', 'AHN']),
    ...lista('dobrar', ['sliding-leg-curl', 'AHN']),
  ],
  gluteo: [
    ...lista('ponte', ['bodyweight-hip-thrust', 'AHN'], ['machine-hip-thrust', 'A'], ['dumbbell-hip-thrust', 'AH'], ['glute-bridge', 'AHN'], ['dumbbell-glute-bridge', 'AH'],
      ['feet-elevated-glute-bridge', 'AHN'], ['smith-machine-hip-thrust', 'A'], ['barbell-hip-thrust', 'A'], ['single-leg-hip-thrust', 'AHN']),
    ...lista('coice', ['machine-glute-kickback', 'A'], ['cable-glute-kickback', 'A'], ['cable-pull-through', 'A']),
    ...lista('lateral', ['machine-hip-abduction', 'A'], ['cable-hip-abduction', 'A'], ['side-lying-hip-abduction', 'AHN'], ['standing-hip-abduction', 'AHN']),
  ],
  adutor: lista('fechar', ['machine-hip-adduction', 'A'], ['cable-hip-adduction', 'A'], ['side-lying-hip-adduction', 'AHN']),
  pant: lista('subir', ['machine-calf-press', 'A'], ['leg-press-calf-raise', 'A'], ['seated-calf-raise', 'A'], ['machine-standing-calf-raise', 'A'], ['smith-machine-standing-calf-raise', 'A'],
    ['dumbbell-standing-calf-raise', 'AH'], ['bodyweight-standing-calf-raise', 'AHN'], ['single-leg-calf-raise', 'AHN']),
  peito: [
    ...lista('empurrar', ['machine-chest-press', 'A'], ['machine-decline-chest-press', 'A'], ['dumbbell-bench-press', 'A'], ['smith-machine-bench-press', 'A'],
      ['dumbbell-incline-bench-press', 'A'], ['smith-machine-incline-bench-press', 'A'], ['assisted-chest-dip', 'A'], ['dumbbell-floor-press', 'H'], ['wall-push-up', 'AHN'],
      ['barbell-bench-press', 'A'], ['barbell-incline-bench-press', 'A']),
    ...lista('abracar', ['pec-deck-fly', 'A'], ['cable-standing-chest-fly', 'A'], ['cable-high-to-low-fly', 'A'], ['cable-low-to-high-fly', 'A'], ['dumbbell-fly', 'A'],
      ['dumbbell-incline-fly', 'A'], ['dumbbell-floor-fly', 'AH']),
  ],
  costas: [
    ...lista('remar', ['machine-seated-row', 'A'], ['cable-seated-row', 'A'], ['machine-seated-close-grip-row', 'A'], ['machine-t-bar-row', 'A'], ['cable-standing-row', 'A'],
      ['dumbbell-single-arm-row', 'AH'], ['dumbbell-bent-over-row', 'AH'], ['prone-y-t-w-raise', 'AHN'], ['cable-seated-wide-grip-row', 'A'], ['dumbbell-incline-row', 'A'],
      ['inverted-row', 'A'], ['barbell-bent-over-row', 'A']),
    ...lista('puxar', ['lat-pulldown', 'A'], ['neutral-grip-lat-pulldown', 'A'], ['reverse-grip-lat-pulldown', 'A'], ['machine-lat-pulldown', 'A'], ['machine-high-row', 'A'],
      ['assisted-pull-up', 'A'], ['machine-pullover', 'A'], ['cable-straight-arm-pulldown', 'A'], ['chin-up', 'A'], ['pull-up', 'A']),
    ...lista('lombar', ['floor-back-extension', 'AHN'], ['back-extension', 'A']),
    ...lista('encolher', ['dumbbell-shrug', 'AH']),
  ],
  ombro: [
    ...lista('empurrar', ['machine-shoulder-press', 'A'], ['dumbbell-seated-shoulder-press', 'AH'], ['smith-machine-seated-shoulder-press', 'A'], ['dumbbell-arnold-press', 'AH']),
    ...lista('lateral', ['dumbbell-lateral-raise', 'AH'], ['machine-lateral-raise', 'A'], ['cable-lateral-raise', 'A'], ['dumbbell-seated-lateral-raise', 'AH']),
    ...lista('atras', ['reverse-pec-deck-fly', 'A'], ['cable-face-pull', 'A'], ['cable-high-reverse-fly', 'A'], ['prone-y-t-w-raise', 'AHN'], ['dumbbell-reverse-fly', 'AH']),
  ],
  triceps: lista('esticar', ['cable-triceps-pushdown', 'A'], ['cable-rope-triceps-pushdown', 'A'], ['machine-triceps-extension', 'A'], ['cable-overhead-triceps-extension', 'A'],
    ['dumbbell-overhead-triceps-extension', 'AH'], ['dumbbell-triceps-kickback', 'AH'], ['machine-triceps-dip', 'A'], ['assisted-triceps-dip', 'A'],
    ['cable-single-arm-triceps-pushdown', 'A'], ['dumbbell-lying-triceps-extension', 'AH'], ['barbell-lying-triceps-extension', 'A'], ['bench-dip', 'AHN'], ['diamond-push-up', 'AHN']),
  biceps: lista('dobrar', ['dumbbell-curl', 'AH'], ['dumbbell-hammer-curl', 'AH'], ['machine-preacher-curl', 'A'], ['cable-single-arm-curl', 'A'], ['cable-hammer-curl', 'A'],
    ['cable-curl', 'A'], ['cable-preacher-curl', 'A'], ['dumbbell-concentration-curl', 'AH'], ['dumbbell-incline-curl', 'A'], ['ez-bar-curl', 'A'], ['barbell-curl', 'A']),
  abdomen: [
    ...lista('firmar', ['kneeling-plank', 'AHN'], ['dead-bug', 'AHN'], ['bird-dog', 'AHN'], ['plank', 'AHN'], ['cable-pallof-press', 'A'], ['side-plank', 'AHN']),
    ...lista('dobrar', ['machine-crunch', 'A'], ['cable-kneeling-crunch', 'A'], ['captains-chair-knee-raise', 'A'], ['lying-leg-raise', 'AHN'], ['hanging-knee-raise', 'A']),
  ],
};

export const NOME_GRUPO = {
  quad: 'Frente da coxa', post: 'Atrás da coxa', gluteo: 'Glúteo', adutor: 'Parte de dentro da coxa', pant: 'Panturrilha', peito: 'Peito', costas: 'Costas',
  ombro: 'Ombro', triceps: 'Tríceps (atrás do braço)', biceps: 'Bíceps (frente do braço)', abdomen: 'Abdômen',
};

/** Músculos que trabalham junto, mesmo sem ser o principal. Contam meia série (estudos.md, volume). */
export const AJUDAM = {
  quad: { agachar: ['gluteo'], passada: ['gluteo'] },
  post: { inclinar: ['gluteo'], ponte: ['gluteo'] },
  gluteo: { ponte: ['post'], coice: ['post'] },
  peito: { empurrar: ['triceps', 'ombro'] },
  costas: { remar: ['biceps', 'ombro'], puxar: ['biceps'] },
  ombro: { empurrar: ['triceps'] },
};

// Não entram quando a pessoa marca o incômodo. É cautela para quem treina sem supervisão:
// as diretrizes de fisioterapia recomendam exercício nos três casos (docs/estudos.md).
export const VETOS = {
  joelho: ['dumbbell-goblet-squat', 'leg-extension', 'bodyweight-sumo-squat', 'reverse-lunge', 'smith-machine-squat', 'hack-squat', 'pendulum-squat', 'dumbbell-sumo-squat',
    'smith-machine-sumo-squat', 'barbell-back-squat', 'split-squat', 'dumbbell-split-squat', 'dumbbell-forward-lunge', 'step-up', 'dumbbell-step-up', 'bulgarian-split-squat',
    'dumbbell-bulgarian-split-squat', 'single-leg-extension'],
  lombar: ['dumbbell-stiff-leg-deadlift', 'dumbbell-bent-over-row', 'floor-back-extension', 'back-extension', 'dumbbell-goblet-squat', 'dumbbell-triceps-kickback',
    'smith-machine-squat', 'smith-machine-standing-calf-raise', 'machine-crunch', 'cable-kneeling-crunch', 'dumbbell-romanian-deadlift', 'barbell-romanian-deadlift', 'cable-pull-through', 'dumbbell-sumo-squat',
    'smith-machine-sumo-squat', 'barbell-back-squat', 'barbell-hip-thrust', 'barbell-bent-over-row', 'dumbbell-reverse-fly', 'machine-standing-calf-raise', 'lying-leg-raise', 'hanging-knee-raise'],
  ombro: ['machine-shoulder-press', 'dumbbell-seated-shoulder-press', 'smith-machine-seated-shoulder-press', 'dumbbell-lateral-raise', 'machine-lateral-raise', 'cable-lateral-raise',
    'dumbbell-bench-press', 'smith-machine-bench-press', 'dumbbell-incline-bench-press', 'smith-machine-incline-bench-press', 'assisted-chest-dip',
    'pec-deck-fly', 'cable-standing-chest-fly', 'dumbbell-overhead-triceps-extension', 'cable-overhead-triceps-extension', 'machine-triceps-dip', 'assisted-triceps-dip',
    'assisted-pull-up', 'machine-pullover', 'incline-push-up', 'kneeling-push-up', 'push-up', 'barbell-bench-press', 'barbell-incline-bench-press',
    'cable-high-to-low-fly', 'cable-low-to-high-fly', 'dumbbell-fly', 'dumbbell-incline-fly', 'dumbbell-floor-fly', 'pull-up', 'chin-up', 'dumbbell-arnold-press',
    'dumbbell-seated-lateral-raise', 'bench-dip', 'diamond-push-up', 'hanging-knee-raise', 'side-plank', 'barbell-back-squat', 'dumbbell-incline-curl'],
};

// Continuam permitidos, com um aviso na tela.
const MEIO_CAMINHO = 'Por causa do joelho, desça só até a metade. Se doer, pare.';
const SEM_DESGRUDAR = 'Por causa da lombar, não deixe o quadril desgrudar do encosto.';
export const CUIDADOS = {
  joelho: { 'leg-press': MEIO_CAMINHO, 'wide-stance-leg-press': MEIO_CAMINHO, 'single-leg-press': MEIO_CAMINHO, 'sit-to-stand': 'Por causa do joelho, use um assento mais alto. Se doer, pare.' },
  lombar: { 'leg-press': SEM_DESGRUDAR, 'single-leg-press': SEM_DESGRUDAR, 'wide-stance-leg-press': SEM_DESGRUDAR },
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
const QUADRIL = escada('gluteo', 'quadril');
const PRANCHA = escada('abdomen', 'prancha');

export const PLANOS = {
  A: {
    A: [fixo('quad', 'leg-press'), fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('post', 'seated-leg-curl'), fixo('triceps', 'cable-triceps-pushdown'), PRANCHA],
    B: [fixo('quad', 'dumbbell-goblet-squat'), fixo('costas', 'machine-seated-row'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'machine-shoulder-press'), QUADRIL, fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    S1: [fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('ombro', 'machine-shoulder-press'), fixo('costas', 'machine-seated-row'), fixo('triceps', 'cable-triceps-pushdown'), fixo('biceps', 'dumbbell-curl')],
    I1: [fixo('quad', 'leg-press'), fixo('post', 'seated-leg-curl'), fixo('gluteo', 'machine-hip-abduction'), fixo('pant', 'machine-calf-press'), PRANCHA],
    S2: [fixo('peito', 'dumbbell-bench-press'), fixo('costas', 'cable-seated-row'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('triceps', 'cable-rope-triceps-pushdown')],
    I2: [fixo('quad', 'dumbbell-goblet-squat'), fixo('quad', 'leg-extension'), fixo('post', 'lying-leg-curl'), QUADRIL, fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'dead-bug')],
    E1: [fixo('peito', 'machine-chest-press'), fixo('ombro', 'machine-shoulder-press'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'cable-triceps-pushdown'), fixo('abdomen', 'dead-bug')],
    P1: [fixo('costas', 'lat-pulldown'), fixo('costas', 'machine-seated-row'), fixo('ombro', 'cable-face-pull'), fixo('biceps', 'dumbbell-curl'), fixo('biceps', 'cable-curl'), PRANCHA],
    G1: [fixo('gluteo', 'machine-hip-thrust'), fixo('quad', 'single-leg-press'), fixo('post', 'dumbbell-romanian-deadlift'), fixo('gluteo', 'machine-hip-abduction'), fixo('adutor', 'machine-hip-adduction'), fixo('abdomen', 'bird-dog')],
  },
  H: {
    A: [fixo('quad', 'dumbbell-goblet-squat'), fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), QUADRIL, fixo('biceps', 'dumbbell-curl'), PRANCHA],
    B: [fixo('post', 'dumbbell-stiff-leg-deadlift'), FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), AGACHAMENTO, fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('abdomen', 'dead-bug')],
    S1: [fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('costas', 'prone-y-t-w-raise'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('biceps', 'dumbbell-curl')],
    I1: [fixo('quad', 'dumbbell-goblet-squat'), fixo('post', 'dumbbell-stiff-leg-deadlift'), QUADRIL, fixo('pant', 'dumbbell-standing-calf-raise'), PRANCHA],
    S2: [FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('triceps', 'dumbbell-triceps-kickback')],
    I2: [fixo('quad', 'dumbbell-split-squat'), fixo('post', 'dumbbell-romanian-deadlift'), fixo('gluteo', 'dumbbell-hip-thrust'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'dead-bug')],
    E1: [fixo('peito', 'dumbbell-floor-press'), fixo('ombro', 'dumbbell-seated-shoulder-press'), FLEXAO, fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('abdomen', 'dead-bug')],
    P1: [fixo('costas', 'dumbbell-single-arm-row'), fixo('costas', 'dumbbell-bent-over-row'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('biceps', 'dumbbell-curl'), fixo('biceps', 'dumbbell-hammer-curl'), PRANCHA],
    G1: [fixo('gluteo', 'dumbbell-hip-thrust'), fixo('quad', 'dumbbell-sumo-squat'), fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'standing-hip-abduction'), fixo('abdomen', 'bird-dog')],
  },
  N: {
    A: [AGACHAMENTO, FLEXAO, QUADRIL, fixo('costas', 'prone-y-t-w-raise'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    B: [AGACHAMENTO, FLEXAO, fixo('gluteo', 'side-lying-hip-abduction'), fixo('costas', 'floor-back-extension'), fixo('abdomen', 'bird-dog'), fixo('abdomen', 'dead-bug')],
  },
};

export const NOME_TREINO = {
  A: 'Treino A', B: 'Treino B', S1: 'Superior 1', I1: 'Inferior 1', S2: 'Superior 2', I2: 'Inferior 2',
  E1: 'Peito, ombro e tríceps', P1: 'Costas e bíceps', G1: 'Glúteo e coxa',
};

// O que a pessoa pode escolher desenvolver. `extras`: exercícios que entram na semana, na ordem.
// "seios" não está aqui de propósito: não existe exercício que tire gordura de um lugar só (estudos.md).
const TUDO = ['A', 'B'];
const EMBAIXO = [...TUDO, 'I1', 'I2', 'G1'];
const EM_CIMA = [...TUDO, 'S1', 'S2'];
export const FOCOS = {
  gluteo: {
    nome: 'Glúteo', grupos: ['gluteo'], entra: EMBAIXO,
    extras: {
      A: ['machine-hip-thrust', 'machine-glute-kickback', 'machine-hip-abduction', 'cable-pull-through', 'dumbbell-hip-thrust', 'cable-hip-abduction', 'cable-glute-kickback', 'glute-bridge'],
      H: ['dumbbell-hip-thrust', 'side-lying-hip-abduction', 'dumbbell-glute-bridge', 'standing-hip-abduction', 'feet-elevated-glute-bridge', 'glute-bridge'],
      N: ['glute-bridge', 'side-lying-hip-abduction', 'feet-elevated-glute-bridge', 'standing-hip-abduction', 'single-leg-hip-thrust'],
    },
  },
  coxa: {
    nome: 'Coxas', grupos: ['quad', 'post'], entra: EMBAIXO,
    extras: {
      A: ['leg-extension', 'lying-leg-curl', 'dumbbell-split-squat', 'dumbbell-romanian-deadlift', 'single-leg-press', 'kneeling-leg-curl', 'hack-squat', 'seated-leg-curl', 'leg-press'],
      H: ['dumbbell-split-squat', 'dumbbell-romanian-deadlift', 'dumbbell-sumo-squat', 'sliding-leg-curl', 'dumbbell-forward-lunge', 'dumbbell-step-up', 'feet-elevated-glute-bridge', 'bodyweight-sumo-squat', 'sit-to-stand'],
      N: ['split-squat', 'feet-elevated-glute-bridge', 'step-up', 'sliding-leg-curl', 'bodyweight-sumo-squat', 'sit-to-stand'],
    },
  },
  costas: {
    nome: 'Costas', grupos: ['costas'], entra: [...EM_CIMA, 'P1'],
    extras: {
      A: ['neutral-grip-lat-pulldown', 'cable-seated-row', 'machine-high-row', 'machine-seated-close-grip-row', 'cable-straight-arm-pulldown', 'machine-lat-pulldown', 'dumbbell-single-arm-row', 'lat-pulldown'],
      H: ['dumbbell-bent-over-row', 'dumbbell-single-arm-row', 'prone-y-t-w-raise', 'floor-back-extension'],
    },
  },
  peito: {
    nome: 'Peito', grupos: ['peito'], entra: [...EM_CIMA, 'E1'],
    extras: {
      A: ['dumbbell-incline-bench-press', 'cable-standing-chest-fly', 'machine-decline-chest-press', 'pec-deck-fly', 'dumbbell-bench-press', 'cable-low-to-high-fly', 'machine-chest-press', 'wall-push-up'],
      H: ['dumbbell-floor-fly', 'dumbbell-floor-press', 'wall-push-up'],
    },
  },
  ombro: {
    nome: 'Ombros', grupos: ['ombro'], entra: [...EM_CIMA, 'E1', 'P1'],
    extras: {
      A: ['dumbbell-lateral-raise', 'reverse-pec-deck-fly', 'machine-lateral-raise', 'cable-face-pull', 'dumbbell-seated-shoulder-press', 'cable-high-reverse-fly', 'prone-y-t-w-raise'],
      H: ['dumbbell-lateral-raise', 'dumbbell-reverse-fly', 'dumbbell-arnold-press', 'dumbbell-seated-lateral-raise', 'dumbbell-seated-shoulder-press', 'prone-y-t-w-raise'],
    },
  },
  braco: {
    nome: 'Braços', grupos: ['triceps', 'biceps'], entra: [...EM_CIMA, 'E1', 'P1'],
    extras: {
      A: ['cable-overhead-triceps-extension', 'dumbbell-hammer-curl', 'machine-triceps-extension', 'machine-preacher-curl', 'cable-rope-triceps-pushdown', 'cable-curl', 'cable-triceps-pushdown', 'dumbbell-curl'],
      H: ['dumbbell-lying-triceps-extension', 'dumbbell-hammer-curl', 'dumbbell-triceps-kickback', 'dumbbell-concentration-curl', 'dumbbell-overhead-triceps-extension', 'dumbbell-curl'],
    },
  },
  abdomen: {
    nome: 'Abdômen', grupos: ['abdomen'], entra: [...EMBAIXO, 'S1', 'S2', 'E1', 'P1'],
    extras: {
      A: ['cable-pallof-press', 'machine-crunch', 'bird-dog', 'captains-chair-knee-raise', 'side-plank', 'dead-bug', 'kneeling-plank'],
      H: ['bird-dog', 'lying-leg-raise', 'side-plank', 'dead-bug', 'kneeling-plank'],
      N: ['lying-leg-raise', 'side-plank', 'bird-dog', 'dead-bug', 'kneeling-plank'],
    },
  },
};
/** Sem peso nem aparelho não há exercício suficiente para dar destaque a costas, peito, ombro e braço. */
export const focosDoLocal = (local) => Object.keys(FOCOS).filter((f) => FOCOS[f].extras[local]);
