// Planos, substitutos, vetos e escadas. É aqui que se muda o treino.
// Tabelas da seção 5 do projeto. Locais: A = academia, H = casa com halteres, B = casa com barra fixa, N = casa sem nada.

// Cada exercício: [id, locais]. "foco" é o tipo de movimento: a troca prefere o mesmo foco.
const lista = (foco, ...itens) => itens.map(([id, locais]) => ({ id, locais, foco }));

// Substitutos por grupo muscular, na ordem de preferência. Os mais difíceis ficam no fim.
export const GRUPOS = {
  quad: [
    ...lista('agachar', ['leg-press', 'A'], ['dumbbell-goblet-squat', 'AH'], ['single-leg-press', 'A'], ['bodyweight-sumo-squat', 'AHBN'], ['sit-to-stand', 'AHBN'],
      ['smith-machine-squat', 'A'], ['hack-squat', 'A'], ['pendulum-squat', 'A'], ['wide-stance-leg-press', 'A'], ['dumbbell-sumo-squat', 'AH'], ['smith-machine-sumo-squat', 'A'], ['wall-sit', 'AHBN'], ['barbell-back-squat', 'A']),
    ...lista('passada', ['dumbbell-split-squat', 'AH'], ['split-squat', 'AHBN'], ['dumbbell-forward-lunge', 'AH'], ['step-up', 'AHBN'], ['dumbbell-step-up', 'AH'],
      ['lateral-lunge', 'AHBN'], ['bulgarian-split-squat', 'AHBN'], ['dumbbell-bulgarian-split-squat', 'AH']),
    ...lista('estender', ['leg-extension', 'A'], ['single-leg-extension', 'A']),
  ],
  post: [
    ...lista('dobrar', ['seated-leg-curl', 'A'], ['lying-leg-curl', 'A'], ['kneeling-leg-curl', 'A'], ['dumbbell-lying-leg-curl', 'A']),
    ...lista('inclinar', ['dumbbell-stiff-leg-deadlift', 'AH'], ['dumbbell-romanian-deadlift', 'AH'], ['barbell-romanian-deadlift', 'A']),
    ...lista('ponte', ['feet-elevated-glute-bridge', 'AHBN']),
    ...lista('dobrar', ['sliding-leg-curl', 'AHBN']),
  ],
  gluteo: [
    ...lista('ponte', ['bodyweight-hip-thrust', 'AHBN'], ['machine-hip-thrust', 'A'], ['dumbbell-hip-thrust', 'AH'], ['glute-bridge', 'AHBN'], ['dumbbell-glute-bridge', 'AH'],
      ['feet-elevated-glute-bridge', 'AHBN'], ['smith-machine-hip-thrust', 'A'], ['barbell-hip-thrust', 'A'], ['single-leg-hip-thrust', 'AHBN']),
    ...lista('coice', ['machine-glute-kickback', 'A'], ['cable-glute-kickback', 'A'], ['cable-pull-through', 'A'], ['donkey-kick', 'AHBN']),
    ...lista('lateral', ['machine-hip-abduction', 'A'], ['cable-hip-abduction', 'A'], ['side-lying-hip-abduction', 'AHBN'], ['standing-hip-abduction', 'AHBN']),
  ],
  adutor: lista('fechar', ['machine-hip-adduction', 'A'], ['cable-hip-adduction', 'A'], ['side-lying-hip-adduction', 'AHBN']),
  pant: lista('subir', ['machine-calf-press', 'A'], ['leg-press-calf-raise', 'A'], ['seated-calf-raise', 'A'], ['machine-standing-calf-raise', 'A'], ['smith-machine-standing-calf-raise', 'A'],
    ['dumbbell-standing-calf-raise', 'AH'], ['bodyweight-standing-calf-raise', 'AHBN'], ['single-leg-calf-raise', 'AHBN']),
  peito: [
    ...lista('empurrar', ['machine-chest-press', 'A'], ['machine-decline-chest-press', 'A'], ['dumbbell-bench-press', 'A'], ['smith-machine-bench-press', 'A'],
      ['dumbbell-incline-bench-press', 'A'], ['smith-machine-incline-bench-press', 'A'], ['assisted-chest-dip', 'A'], ['dumbbell-floor-press', 'H'], ['wall-push-up', 'AHBN'],
      ['barbell-bench-press', 'A'], ['barbell-incline-bench-press', 'A']),
    ...lista('abracar', ['pec-deck-fly', 'A'], ['cable-standing-chest-fly', 'A'], ['cable-high-to-low-fly', 'A'], ['cable-low-to-high-fly', 'A'], ['dumbbell-fly', 'A'],
      ['dumbbell-incline-fly', 'A'], ['dumbbell-floor-fly', 'AH']),
  ],
  costas: [
    ...lista('remar', ['machine-seated-row', 'A'], ['cable-seated-row', 'A'], ['machine-seated-close-grip-row', 'A'], ['machine-t-bar-row', 'A'], ['cable-standing-row', 'A'],
      ['dumbbell-single-arm-row', 'AH'], ['dumbbell-bent-over-row', 'AH'], ['prone-y-t-w-raise', 'AHBN'], ['cable-seated-wide-grip-row', 'A'], ['dumbbell-incline-row', 'A'],
      ['barbell-bent-over-row', 'A'], ['bent-knee-inverted-row', 'AB'], ['inverted-row', 'AB'], ['suspension-row', 'AHB']),
    ...lista('puxar', ['lat-pulldown', 'A'], ['neutral-grip-lat-pulldown', 'A'], ['reverse-grip-lat-pulldown', 'A'], ['machine-lat-pulldown', 'A'], ['machine-high-row', 'A'],
      ['assisted-pull-up', 'A'], ['machine-pullover', 'A'], ['cable-straight-arm-pulldown', 'A'], ['active-hang', 'AB'], ['scapular-pull-up', 'AB'], ['negative-pull-up', 'AB'], ['chin-up', 'AB'], ['pull-up', 'AB']),
    ...lista('lombar', ['floor-back-extension', 'AHBN'], ['back-extension', 'A']),
    ...lista('encolher', ['dumbbell-shrug', 'AH']),
  ],
  ombro: [
    ...lista('empurrar', ['machine-shoulder-press', 'A'], ['dumbbell-seated-shoulder-press', 'AH'], ['smith-machine-seated-shoulder-press', 'A'], ['dumbbell-arnold-press', 'AH'], ['pike-push-up', 'AHBN']),
    ...lista('lateral', ['dumbbell-lateral-raise', 'AH'], ['machine-lateral-raise', 'A'], ['cable-lateral-raise', 'A'], ['dumbbell-seated-lateral-raise', 'AH']),
    ...lista('atras', ['reverse-pec-deck-fly', 'A'], ['cable-face-pull', 'A'], ['cable-high-reverse-fly', 'A'], ['prone-y-t-w-raise', 'AHBN'], ['dumbbell-reverse-fly', 'AH']),
  ],
  triceps: lista('esticar', ['cable-triceps-pushdown', 'A'], ['cable-rope-triceps-pushdown', 'A'], ['machine-triceps-extension', 'A'], ['cable-overhead-triceps-extension', 'A'],
    ['dumbbell-overhead-triceps-extension', 'AH'], ['dumbbell-triceps-kickback', 'AH'], ['machine-triceps-dip', 'A'], ['assisted-triceps-dip', 'A'],
    ['cable-single-arm-triceps-pushdown', 'A'], ['dumbbell-lying-triceps-extension', 'AH'], ['barbell-lying-triceps-extension', 'A'], ['incline-close-grip-push-up', 'AHBN'], ['bench-dip', 'AHBN'], ['diamond-push-up', 'AHBN']),
  biceps: lista('dobrar', ['dumbbell-curl', 'AH'], ['dumbbell-hammer-curl', 'AH'], ['machine-preacher-curl', 'A'], ['cable-single-arm-curl', 'A'], ['cable-hammer-curl', 'A'],
    ['cable-curl', 'A'], ['cable-preacher-curl', 'A'], ['dumbbell-concentration-curl', 'AH'], ['dumbbell-incline-curl', 'A'], ['ez-bar-curl', 'A'], ['barbell-curl', 'A'], ['leg-resisted-concentration-curl', 'AHBN']),
  abdomen: [
    ...lista('firmar', ['kneeling-plank', 'AHBN'], ['dead-bug', 'AHBN'], ['bird-dog', 'AHBN'], ['plank', 'AHBN'], ['cable-pallof-press', 'A'], ['kneeling-side-plank', 'AHBN'], ['side-plank', 'AHBN'], ['hollow-body-hold', 'AHBN']),
    ...lista('dobrar', ['machine-crunch', 'A'], ['cable-kneeling-crunch', 'A'], ['captains-chair-knee-raise', 'A'], ['mcgill-curl-up', 'AHBN'], ['reverse-crunch', 'AHBN'], ['lying-leg-raise', 'AHBN'], ['hanging-knee-raise', 'AB']),
  ],
};

/** Pedem uma barra baixa ou uma fita, que nem todo mundo tem: só entram quando a pessoa escolhe. */
export const SO_ESCOLHENDO = ['bent-knee-inverted-row', 'inverted-row', 'suspension-row'];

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
    'dumbbell-bulgarian-split-squat', 'single-leg-extension', 'lateral-lunge', 'pistol-squat'],
  lombar: ['dumbbell-stiff-leg-deadlift', 'dumbbell-bent-over-row', 'floor-back-extension', 'back-extension', 'dumbbell-goblet-squat', 'dumbbell-triceps-kickback',
    'smith-machine-squat', 'smith-machine-standing-calf-raise', 'machine-crunch', 'cable-kneeling-crunch', 'dumbbell-romanian-deadlift', 'barbell-romanian-deadlift', 'cable-pull-through', 'dumbbell-sumo-squat',
    'smith-machine-sumo-squat', 'barbell-back-squat', 'barbell-hip-thrust', 'barbell-bent-over-row', 'dumbbell-reverse-fly', 'machine-standing-calf-raise', 'lying-leg-raise', 'hanging-knee-raise',
    'reverse-crunch', 'hollow-body-hold', 'captains-chair-knee-raise'],
  ombro: ['machine-shoulder-press', 'dumbbell-seated-shoulder-press', 'smith-machine-seated-shoulder-press', 'dumbbell-lateral-raise', 'machine-lateral-raise', 'cable-lateral-raise',
    'dumbbell-bench-press', 'smith-machine-bench-press', 'dumbbell-incline-bench-press', 'smith-machine-incline-bench-press', 'assisted-chest-dip',
    'pec-deck-fly', 'cable-standing-chest-fly', 'dumbbell-overhead-triceps-extension', 'cable-overhead-triceps-extension', 'machine-triceps-dip', 'assisted-triceps-dip',
    'assisted-pull-up', 'machine-pullover', 'incline-push-up', 'kneeling-push-up', 'push-up', 'barbell-bench-press', 'barbell-incline-bench-press',
    'cable-high-to-low-fly', 'cable-low-to-high-fly', 'dumbbell-fly', 'dumbbell-incline-fly', 'dumbbell-floor-fly', 'pull-up', 'chin-up', 'dumbbell-arnold-press',
    'dumbbell-seated-lateral-raise', 'bench-dip', 'diamond-push-up', 'hanging-knee-raise', 'side-plank', 'barbell-back-squat', 'dumbbell-incline-curl',
    'decline-push-up', 'archer-push-up', 'pike-push-up', 'incline-close-grip-push-up', 'kneeling-side-plank', 'active-hang', 'scapular-pull-up', 'negative-pull-up'],
};

// Continuam permitidos, com um aviso na tela.
const MEIO_CAMINHO = 'Por causa do joelho, desça só até a metade. Se doer, pare.';
const SEM_DESGRUDAR = 'Por causa da lombar, não deixe o quadril desgrudar do encosto.';
export const CUIDADOS = {
  joelho: { 'leg-press': MEIO_CAMINHO, 'wide-stance-leg-press': MEIO_CAMINHO, 'single-leg-press': MEIO_CAMINHO, 'wall-sit': MEIO_CAMINHO, 'sit-to-stand': 'Por causa do joelho, use um assento mais alto. Se doer, pare.' },
  lombar: { 'leg-press': SEM_DESGRUDAR, 'single-leg-press': SEM_DESGRUDAR, 'wide-stance-leg-press': SEM_DESGRUDAR },
};
export const cuidados = (incomodos, id) => incomodos.map((i) => CUIDADOS[i]?.[id]).filter(Boolean);

// Do mais fácil para o mais difícil. Degrau novo entra sempre no fim: o que fica guardado é a posição da pessoa na lista.
export const ESCADAS = {
  flexao: ['wall-push-up', 'incline-push-up', 'kneeling-push-up', 'push-up', 'decline-push-up', 'archer-push-up'],
  agachamento: ['sit-to-stand', 'bodyweight-sumo-squat', 'reverse-lunge', 'bulgarian-split-squat', 'pistol-squat'],
  quadril: ['bodyweight-hip-thrust', 'single-leg-glute-bridge', 'single-leg-hip-thrust'],
  prancha: ['kneeling-plank', 'plank', 'hollow-body-hold'],
  puxar: ['active-hang', 'scapular-pull-up', 'negative-pull-up', 'chin-up', 'pull-up'],
};

const fixo = (grupo, id) => ({ grupo, id });
const escada = (grupo, nome) => ({ grupo, escada: nome });
const FLEXAO = escada('peito', 'flexao');
const AGACHAMENTO = escada('quad', 'agachamento');
const QUADRIL = escada('gluteo', 'quadril');
const PRANCHA = escada('abdomen', 'prancha');
const PUXAR = escada('costas', 'puxar');

// Os dias de treino. Cada dia tem um código; a letra que a pessoa vê (A, B, C...) é a posição dele na semana.
//   A, B ........ corpo todo, para 2 dias
//   T1, T2, T3 .. corpo todo, para 3 dias, sem repetir exercício na academia
//   E3, P3, L3 .. empurrar / puxar / pernas, cada um com um pouco do resto, para nenhum músculo treinar 1 vez só na semana
//   I1, I2, G1 .. parte de baixo          S1, S2 .. parte de cima          M .. corpo todo, depois de I1 e S1
//   E1, P1 ...... empurrar e puxar, para 5 dias
// A ordem de cada lista é a ordem do treino: movimentos grandes, isolados, braços e, por último, abdômen (docs/estudos.md).
export const PLANOS = {
  A: {
    A: [fixo('quad', 'leg-press'), fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('post', 'seated-leg-curl'), fixo('triceps', 'cable-triceps-pushdown'), PRANCHA],
    B: [fixo('quad', 'dumbbell-goblet-squat'), fixo('costas', 'machine-seated-row'), fixo('ombro', 'machine-shoulder-press'), fixo('gluteo', 'machine-hip-thrust'), fixo('peito', 'pec-deck-fly'), fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    T1: [fixo('quad', 'leg-press'), fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('post', 'seated-leg-curl'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'cable-triceps-pushdown'), PRANCHA],
    T2: [fixo('quad', 'dumbbell-goblet-squat'), fixo('costas', 'machine-seated-row'), fixo('ombro', 'machine-shoulder-press'), fixo('peito', 'pec-deck-fly'), fixo('gluteo', 'machine-hip-abduction'), fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    T3: [fixo('gluteo', 'machine-hip-thrust'), fixo('peito', 'dumbbell-bench-press'), fixo('costas', 'cable-seated-row'), fixo('quad', 'leg-extension'), fixo('post', 'lying-leg-curl'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('pant', 'machine-calf-press'), fixo('abdomen', 'bird-dog')],
    E3: [fixo('peito', 'machine-chest-press'), fixo('ombro', 'machine-shoulder-press'), fixo('quad', 'leg-press'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'cable-triceps-pushdown'), PRANCHA],
    P3: [fixo('costas', 'lat-pulldown'), fixo('costas', 'machine-seated-row'), fixo('post', 'seated-leg-curl'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    L3: [fixo('quad', 'dumbbell-goblet-squat'), fixo('gluteo', 'machine-hip-thrust'), fixo('costas', 'cable-seated-row'), fixo('peito', 'dumbbell-incline-bench-press'), fixo('quad', 'leg-extension'), fixo('post', 'lying-leg-curl'), fixo('pant', 'machine-calf-press'), fixo('abdomen', 'bird-dog')],
    S1: [fixo('peito', 'machine-chest-press'), fixo('costas', 'lat-pulldown'), fixo('ombro', 'machine-shoulder-press'), fixo('costas', 'machine-seated-row'), fixo('triceps', 'cable-triceps-pushdown'), fixo('biceps', 'dumbbell-curl')],
    I1: [fixo('quad', 'leg-press'), fixo('gluteo', 'machine-hip-thrust'), fixo('post', 'seated-leg-curl'), fixo('quad', 'leg-extension'), fixo('pant', 'machine-calf-press'), PRANCHA],
    S2: [fixo('costas', 'cable-seated-row'), fixo('peito', 'dumbbell-incline-bench-press'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('triceps', 'cable-rope-triceps-pushdown')],
    I2: [fixo('quad', 'dumbbell-goblet-squat'), fixo('post', 'lying-leg-curl'), fixo('gluteo', 'machine-hip-abduction'), fixo('pant', 'seated-calf-raise'), fixo('abdomen', 'dead-bug')],
    M: [fixo('quad', 'dumbbell-goblet-squat'), fixo('peito', 'dumbbell-incline-bench-press'), fixo('costas', 'cable-seated-row'), fixo('post', 'lying-leg-curl'), fixo('gluteo', 'machine-hip-abduction'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('abdomen', 'dead-bug')],
    E1: [fixo('peito', 'dumbbell-incline-bench-press'), fixo('peito', 'pec-deck-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'cable-rope-triceps-pushdown'), fixo('abdomen', 'bird-dog')],
    P1: [fixo('costas', 'cable-seated-row'), fixo('costas', 'neutral-grip-lat-pulldown'), fixo('ombro', 'reverse-pec-deck-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('abdomen', 'cable-pallof-press')],
    G1: [fixo('gluteo', 'machine-hip-thrust'), fixo('quad', 'single-leg-press'), fixo('post', 'dumbbell-romanian-deadlift'), fixo('gluteo', 'machine-hip-abduction'), fixo('adutor', 'machine-hip-adduction'), fixo('abdomen', 'bird-dog')],
  },
  H: {
    A: [fixo('quad', 'dumbbell-goblet-squat'), fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), QUADRIL, fixo('biceps', 'dumbbell-curl'), PRANCHA],
    B: [fixo('post', 'dumbbell-stiff-leg-deadlift'), FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), AGACHAMENTO, fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('abdomen', 'dead-bug')],
    T1: [fixo('quad', 'dumbbell-goblet-squat'), fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), QUADRIL, fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), PRANCHA],
    T2: [fixo('post', 'dumbbell-stiff-leg-deadlift'), FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), AGACHAMENTO, fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    T3: [fixo('gluteo', 'dumbbell-hip-thrust'), fixo('quad', 'dumbbell-split-squat'), fixo('costas', 'dumbbell-single-arm-row'), fixo('peito', 'dumbbell-floor-fly'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('pant', 'dumbbell-standing-calf-raise'), fixo('abdomen', 'bird-dog')],
    E3: [fixo('peito', 'dumbbell-floor-press'), fixo('ombro', 'dumbbell-seated-shoulder-press'), FLEXAO, fixo('quad', 'dumbbell-goblet-squat'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), PRANCHA],
    P3: [fixo('costas', 'dumbbell-single-arm-row'), fixo('costas', 'dumbbell-bent-over-row'), fixo('post', 'dumbbell-stiff-leg-deadlift'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('biceps', 'dumbbell-curl'), fixo('abdomen', 'dead-bug')],
    L3: [fixo('quad', 'dumbbell-split-squat'), fixo('gluteo', 'dumbbell-hip-thrust'), fixo('costas', 'dumbbell-single-arm-row'), fixo('peito', 'dumbbell-floor-press'), AGACHAMENTO, fixo('post', 'sliding-leg-curl'), fixo('pant', 'dumbbell-standing-calf-raise'), fixo('abdomen', 'bird-dog')],
    S1: [fixo('peito', 'dumbbell-floor-press'), fixo('costas', 'dumbbell-single-arm-row'), fixo('ombro', 'dumbbell-seated-shoulder-press'), fixo('costas', 'prone-y-t-w-raise'), fixo('triceps', 'dumbbell-overhead-triceps-extension'), fixo('biceps', 'dumbbell-curl')],
    I1: [fixo('quad', 'dumbbell-goblet-squat'), fixo('post', 'dumbbell-stiff-leg-deadlift'), QUADRIL, AGACHAMENTO, fixo('pant', 'dumbbell-standing-calf-raise'), PRANCHA],
    S2: [fixo('costas', 'dumbbell-bent-over-row'), FLEXAO, fixo('peito', 'dumbbell-floor-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('triceps', 'dumbbell-triceps-kickback')],
    I2: [fixo('quad', 'dumbbell-split-squat'), fixo('gluteo', 'dumbbell-hip-thrust'), fixo('post', 'sliding-leg-curl'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'dead-bug')],
    M: [fixo('quad', 'dumbbell-split-squat'), FLEXAO, fixo('costas', 'dumbbell-bent-over-row'), fixo('post', 'sliding-leg-curl'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('abdomen', 'dead-bug')],
    E1: [FLEXAO, fixo('peito', 'dumbbell-floor-fly'), fixo('ombro', 'dumbbell-lateral-raise'), fixo('triceps', 'dumbbell-lying-triceps-extension'), fixo('abdomen', 'bird-dog')],
    P1: [fixo('costas', 'dumbbell-bent-over-row'), fixo('costas', 'dumbbell-single-arm-row'), fixo('ombro', 'dumbbell-reverse-fly'), fixo('biceps', 'dumbbell-hammer-curl'), fixo('biceps', 'dumbbell-curl'), PRANCHA],
    G1: [fixo('gluteo', 'dumbbell-hip-thrust'), fixo('quad', 'dumbbell-sumo-squat'), fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'standing-hip-abduction'), fixo('abdomen', 'bird-dog')],
  },
  N: {
    A: [AGACHAMENTO, FLEXAO, QUADRIL, fixo('costas', 'prone-y-t-w-raise'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    B: [AGACHAMENTO, FLEXAO, fixo('costas', 'floor-back-extension'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('abdomen', 'bird-dog'), fixo('abdomen', 'dead-bug')],
    T1: [AGACHAMENTO, FLEXAO, QUADRIL, fixo('costas', 'prone-y-t-w-raise'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    T2: [fixo('quad', 'split-squat'), FLEXAO, fixo('post', 'feet-elevated-glute-bridge'), fixo('costas', 'floor-back-extension'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('abdomen', 'dead-bug')],
    T3: [AGACHAMENTO, FLEXAO, fixo('gluteo', 'glute-bridge'), fixo('costas', 'prone-y-t-w-raise'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'bird-dog')],
    S1: [FLEXAO, fixo('costas', 'prone-y-t-w-raise'), fixo('triceps', 'incline-close-grip-push-up'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    I1: [AGACHAMENTO, QUADRIL, fixo('quad', 'step-up'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('adutor', 'side-lying-hip-adduction')],
    S2: [fixo('costas', 'prone-y-t-w-raise'), FLEXAO, fixo('costas', 'floor-back-extension'), fixo('triceps', 'incline-close-grip-push-up'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'kneeling-side-plank')],
    I2: [fixo('quad', 'split-squat'), fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'donkey-kick'), fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'bird-dog')],
  },
  // Com a barra, as costas puxam o peso do corpo em pelo menos 2 dias. Sem ela, só sobram os exercícios de chão.
  // Não há E1: sem pesos, um dia só de empurrar ficaria quase vazio.
  B: {
    A: [AGACHAMENTO, PUXAR, FLEXAO, QUADRIL, fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    B: [PUXAR, FLEXAO, fixo('quad', 'split-squat'), fixo('post', 'feet-elevated-glute-bridge'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('abdomen', 'dead-bug')],
    T1: [AGACHAMENTO, PUXAR, FLEXAO, QUADRIL, fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    T2: [fixo('quad', 'split-squat'), fixo('costas', 'prone-y-t-w-raise'), FLEXAO, fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('abdomen', 'dead-bug')],
    T3: [PUXAR, AGACHAMENTO, FLEXAO, fixo('gluteo', 'glute-bridge'), fixo('triceps', 'incline-close-grip-push-up'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'bird-dog')],
    E3: [FLEXAO, AGACHAMENTO, fixo('ombro', 'prone-y-t-w-raise'), fixo('triceps', 'incline-close-grip-push-up'), PRANCHA, fixo('abdomen', 'mcgill-curl-up')],
    P3: [PUXAR, fixo('costas', 'prone-y-t-w-raise'), fixo('post', 'feet-elevated-glute-bridge'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'dead-bug')],
    L3: [fixo('quad', 'split-squat'), QUADRIL, PUXAR, FLEXAO, fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'bird-dog')],
    S1: [PUXAR, FLEXAO, fixo('costas', 'prone-y-t-w-raise'), fixo('triceps', 'incline-close-grip-push-up'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'bodyweight-standing-calf-raise'), PRANCHA],
    I1: [AGACHAMENTO, QUADRIL, fixo('quad', 'step-up'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('adutor', 'side-lying-hip-adduction')],
    S2: [PUXAR, FLEXAO, fixo('triceps', 'incline-close-grip-push-up'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'kneeling-side-plank')],
    I2: [fixo('quad', 'split-squat'), fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'donkey-kick'), fixo('pant', 'bodyweight-standing-calf-raise'), fixo('abdomen', 'bird-dog')],
    M: [AGACHAMENTO, PUXAR, FLEXAO, fixo('post', 'feet-elevated-glute-bridge'), fixo('gluteo', 'side-lying-hip-abduction'), fixo('abdomen', 'mcgill-curl-up')],
    P1: [PUXAR, fixo('ombro', 'prone-y-t-w-raise'), fixo('biceps', 'leg-resisted-concentration-curl'), fixo('pant', 'single-leg-calf-raise'), fixo('abdomen', 'dead-bug'), fixo('abdomen', 'mcgill-curl-up')],
    G1: [QUADRIL, fixo('quad', 'lateral-lunge'), fixo('gluteo', 'standing-hip-abduction'), fixo('adutor', 'side-lying-hip-adduction'), fixo('abdomen', 'mcgill-curl-up')],
  },
};

/** O que cada treino trabalha. Aparece ao lado da letra: "Treino A: peito, ombro e tríceps". */
export const TITULOS = {
  A: 'corpo todo', B: 'corpo todo', T1: 'corpo todo', T2: 'corpo todo', T3: 'corpo todo', M: 'corpo todo',
  E3: 'peito, ombro e tríceps', P3: 'costas e bíceps', L3: 'pernas', E1: 'peito, ombro e tríceps', P1: 'costas e bíceps',
  S1: 'parte de cima', S2: 'parte de cima', I1: 'pernas e glúteo', I2: 'pernas e glúteo', G1: 'glúteo e coxas',
};
/** Sem a letra, para o histórico: o plano pode ter mudado desde aquele treino. */
export const NOME_TREINO = {
  A: 'Corpo todo 1', B: 'Corpo todo 2', T1: 'Corpo todo 1', T2: 'Corpo todo 2', T3: 'Corpo todo 3', M: 'Corpo todo',
  E3: 'Peito, ombro e tríceps', P3: 'Costas e bíceps', L3: 'Pernas', E1: 'Peito, ombro e tríceps', P1: 'Costas e bíceps',
  S1: 'Parte de cima 1', S2: 'Parte de cima 2', I1: 'Pernas e glúteo 1', I2: 'Pernas e glúteo 2', G1: 'Glúteo e coxas',
};

// Que músculos podem ganhar exercício extra em cada dia. Quem não está aqui aceita todos.
const DE_CIMA = ['peito', 'costas', 'ombro', 'triceps', 'biceps', 'abdomen'];
const DE_BAIXO = ['quad', 'post', 'gluteo', 'abdomen'];
export const ACEITA = {
  S1: DE_CIMA, S2: DE_CIMA, I1: DE_BAIXO, I2: DE_BAIXO, G1: DE_BAIXO,
  E3: ['peito', 'ombro', 'triceps', 'quad', 'abdomen'], P3: ['costas', 'ombro', 'biceps', 'post', 'gluteo', 'abdomen'],
  E1: ['peito', 'ombro', 'triceps', 'abdomen'], P1: ['costas', 'ombro', 'biceps', 'abdomen'],
};

/** O que a pessoa pode escolher desenvolver, e os músculos que isso inclui. */
// "seios" não está aqui de propósito: não existe exercício que tire gordura de um lugar só (estudos.md).
export const FOCOS = {
  gluteo: { nome: 'Glúteo', grupos: ['gluteo'] },
  coxa: { nome: 'Coxas', grupos: ['quad', 'post'] },
  costas: { nome: 'Costas', grupos: ['costas'] },
  peito: { nome: 'Peito', grupos: ['peito'] },
  ombro: { nome: 'Ombros', grupos: ['ombro'] },
  braco: { nome: 'Braços', grupos: ['triceps', 'biceps'] },
  abdomen: { nome: 'Abdômen', grupos: ['abdomen'] },
};

/** Exercícios que entram a mais quando o músculo é o foco, na ordem de preferência. */
export const EXTRAS = {
  gluteo: {
    A: ['machine-hip-thrust', 'machine-hip-abduction', 'machine-glute-kickback', 'cable-hip-abduction', 'cable-glute-kickback', 'dumbbell-hip-thrust', 'glute-bridge', 'side-lying-hip-abduction'],
    H: ['dumbbell-hip-thrust', 'side-lying-hip-abduction', 'dumbbell-glute-bridge', 'standing-hip-abduction', 'feet-elevated-glute-bridge', 'glute-bridge'],
    B: ['glute-bridge', 'side-lying-hip-abduction', 'donkey-kick', 'feet-elevated-glute-bridge', 'standing-hip-abduction'],
    N: ['glute-bridge', 'side-lying-hip-abduction', 'feet-elevated-glute-bridge', 'standing-hip-abduction', 'donkey-kick'],
  },
  quad: {
    A: ['leg-extension', 'single-leg-press', 'leg-press', 'hack-squat', 'single-leg-extension', 'sit-to-stand'],
    H: ['dumbbell-sumo-squat', 'dumbbell-split-squat', 'dumbbell-goblet-squat', 'dumbbell-step-up', 'dumbbell-forward-lunge', 'bodyweight-sumo-squat', 'sit-to-stand'],
    B: ['split-squat', 'step-up', 'wall-sit', 'lateral-lunge', 'bodyweight-sumo-squat', 'sit-to-stand'],
    N: ['split-squat', 'step-up', 'wall-sit', 'lateral-lunge', 'bodyweight-sumo-squat', 'sit-to-stand'],
  },
  post: {
    A: ['lying-leg-curl', 'seated-leg-curl', 'dumbbell-romanian-deadlift', 'kneeling-leg-curl', 'feet-elevated-glute-bridge', 'sliding-leg-curl'],
    H: ['dumbbell-romanian-deadlift', 'sliding-leg-curl', 'dumbbell-stiff-leg-deadlift', 'feet-elevated-glute-bridge'],
    B: ['feet-elevated-glute-bridge', 'sliding-leg-curl'],
    N: ['feet-elevated-glute-bridge', 'sliding-leg-curl'],
  },
  costas: {
    A: ['neutral-grip-lat-pulldown', 'machine-seated-row', 'lat-pulldown', 'cable-seated-row', 'machine-high-row', 'machine-seated-close-grip-row', 'machine-lat-pulldown', 'dumbbell-single-arm-row'],
    H: ['dumbbell-bent-over-row', 'dumbbell-single-arm-row', 'prone-y-t-w-raise', 'floor-back-extension'],
    B: ['prone-y-t-w-raise', 'floor-back-extension', 'scapular-pull-up'],
  },
  peito: {
    A: ['dumbbell-incline-bench-press', 'cable-standing-chest-fly', 'machine-decline-chest-press', 'pec-deck-fly', 'dumbbell-bench-press', 'machine-chest-press', 'cable-low-to-high-fly', 'wall-push-up'],
    H: ['dumbbell-floor-fly', 'dumbbell-floor-press', 'wall-push-up'],
  },
  ombro: {
    A: ['dumbbell-lateral-raise', 'machine-lateral-raise', 'reverse-pec-deck-fly', 'cable-face-pull', 'dumbbell-seated-shoulder-press', 'cable-high-reverse-fly', 'prone-y-t-w-raise'],
    H: ['dumbbell-lateral-raise', 'dumbbell-seated-lateral-raise', 'dumbbell-reverse-fly', 'dumbbell-seated-shoulder-press', 'dumbbell-arnold-press', 'prone-y-t-w-raise'],
  },
  triceps: {
    A: ['cable-overhead-triceps-extension', 'cable-triceps-pushdown', 'machine-triceps-extension', 'cable-rope-triceps-pushdown', 'cable-single-arm-triceps-pushdown'],
    H: ['dumbbell-overhead-triceps-extension', 'dumbbell-lying-triceps-extension', 'dumbbell-triceps-kickback'],
  },
  biceps: {
    A: ['machine-preacher-curl', 'dumbbell-hammer-curl', 'cable-curl', 'dumbbell-curl', 'cable-hammer-curl'],
    H: ['dumbbell-hammer-curl', 'dumbbell-curl', 'dumbbell-concentration-curl'],
  },
  abdomen: {
    A: ['machine-crunch', 'cable-pallof-press', 'bird-dog', 'captains-chair-knee-raise', 'side-plank', 'dead-bug', 'kneeling-plank'],
    H: ['lying-leg-raise', 'bird-dog', 'side-plank', 'dead-bug', 'kneeling-plank'],
    B: ['reverse-crunch', 'kneeling-side-plank', 'mcgill-curl-up', 'bird-dog', 'dead-bug', 'lying-leg-raise', 'kneeling-plank'],
    N: ['lying-leg-raise', 'side-plank', 'bird-dog', 'dead-bug', 'mcgill-curl-up', 'reverse-crunch', 'kneeling-side-plank', 'kneeling-plank'],
  },
};
/** Só com o peso do corpo não há exercício suficiente para dar destaque a peito, ombro e braço. Costas, só com uma barra. */
export const focosDoLocal = (local) => Object.keys(FOCOS).filter((f) => FOCOS[f].grupos.every((g) => EXTRAS[g][local]));
