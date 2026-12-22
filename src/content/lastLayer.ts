// Le dernier étage : une formule par échange de pièces. Chacune finit le cube, dessus compris.
import { type Color, type Cube, SOLVED, index, paint } from '../engine/cube';
import { TOP_EDGES, act, before, color, formula, isSolved, seenAs } from './states';
import type { Case, Group } from './types';

export const LAST_MOVES = {
  'edges-right': "M2 U M U2 M' U M2",
  'edges-left': "M2 U' M U2 M' U' M2",
  'edges-facing': 'M2 U M2 U2 M2 U M2',
  'edges-next': "M' U M2 U M2 U M' U2 M2 U'",
  'corners-a': "F R' F L2 F' R F L2 F2 U",
  'corners-b': "F2 L2 F' R' F L2 F' R F' U'",
  'both-t': "R U R' U' R' F R2 U' R' U' R U R' F'",
  'both-f': "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
  'both-ja': "L' U' L F L' U' L U L F' L2 U L U",
  'both-jb': "R U R' F' R U R' U' R' F R2 U' R' U'",
  'both-ra': "R U' R' U' R U R D R' U' R D' R' U2 R' U'",
  'both-rb': "R' U2 R U2 R' F R U R' U' R' F' R2 U'",
  'both-ga': "R2 U R' U R' U' R U' R2 D U' R' U R D'",
  'both-gb': "R' U' R U D' R2 U R' U R U' R U' R2 D",
  'both-gc': "R2 U' R U' R U R' U R2 D' U R U' R' D",
  'both-gd': "R U R' U' D R2 U' R U' R' U R' U R2 D'",
  'both-y': "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  'both-v': "R U' R U R' D R D' R U' D R2 U R2 D' R2 U2",
  'both-na': "R U' L U2 R' U L' R U' L U2 R' U L' U",
  'both-nb': "L' U R' U2 L U' R L' U R' U2 L U' R U",
  'both-e': "R' U' R' D' R U' R' D R U R' D' R U R' D R2 U'",
} as const;

export type LastId = keyof typeof LAST_MOVES;

/** Un cas du dernier étage, tenu comme sa formule le demande. */
function lastCase(id: LastId, label: string, more: Partial<Case> = {}): Case {
  const f = formula(`last-${id}`, LAST_MOVES[id]);
  return act(id, label, before(SOLVED, f), f, { ends: true, ...more });
}

/** Comment tenir le cube pour reconnaître ces cas. */
export const HOLD_EDGES = 'Trois : tiens le bon au fond. Quatre : si rien ne va, fais pivoter ton cube d’un quart de tour.';

/** Les quatre cas où seuls des bords restent à placer. */
export const edgeCases: readonly Case[] = [
  lastCase('edges-right', 'Trois bords', { hint: 'Celui de devant a la couleur de droite' }),
  lastCase('edges-left', 'Trois bords', { hint: 'Celui de devant a la couleur de gauche' }),
  lastCase('edges-facing', 'Quatre bords', { hint: 'Chacun a la couleur d’en face' }),
  lastCase('edges-next', 'Quatre bords', { hint: 'Celui de devant et celui de gauche sont échangés' }),
];

/* ---------- Des phares sur un seul côté, tenus à gauche ---------- */

/** Ce que dit la couleur du bord de devant, une fois les phares à gauche contre leur centre. */
const FRONT: Partial<Record<Color, string>> = {
  G: 'Celui de devant est bon',
  O: 'Celui de devant a la couleur de droite',
  R: 'Celui de devant a la couleur de gauche',
  B: 'Celui de devant a la couleur du fond',
};
const ONE_SIDE: readonly LastId[] = [
  'corners-a', 'corners-b', 'both-t', 'both-f', 'both-ja', 'both-jb',
  'both-ra', 'both-rb', 'both-ga', 'both-gb', 'both-gc', 'both-gd',
];
const shown = (c: Case) => c.seen ?? c.state;
const oneSide = ONE_SIDE.map((id) => {
  const c = seenAs(lastCase(id, id), (cube) => isSolved(cube, 'UBL') && isSolved(cube, 'UFL'));
  return { ...c, label: FRONT[color(shown(c), 'UF.F')!]! };
});

const looseEdges = (cube: Cube): Cube => paint(cube, Object.fromEntries(TOP_EDGES.map((e) => [`${e}.${e[1]}`, 'X'])));
const lights = looseEdges(shown(oneSide[0]!));

const BETWEEN: readonly { id: string; label: string; color: Color }[] = [
  { id: 'same', label: 'La même que les phares', color: 'R' },
  { id: 'front', label: 'Celle de la face avant', color: 'G' },
  { id: 'opposite', label: 'Celle de la face droite', color: 'O' },
  { id: 'back', label: 'Celle de la face du fond', color: 'B' },
];
const oneSideGroups: Group[] = BETWEEN.map(({ id, label, color: between }) => ({
  id: `between-${id}`,
  label,
  picture: { state: paint(lights, { 'UL.L': between }), look: 'topSides' },
  question: 'Regarde maintenant le bord de devant.',
  entries: oneSide.filter((c) => shown(c)[index('UL', 'L')] === between).map((c) => c.id),
}));

/* ---------- Aucun phare ---------- */

const noSide: readonly Case[] = [
  lastCase('both-y', 'Les bords de devant et de droite'),
  lastCase('both-nb', 'Les bords de devant et du fond'),
  lastCase('both-na', 'Les bords de droite et de gauche'),
  lastCase('both-v', 'Aucun bord', { hint: 'Devant : la couleur de gauche. À gauche : celle de droite.' }),
  lastCase('both-e', 'Aucun bord', { hint: 'Devant : la couleur de droite. À gauche : celle de devant.' }),
];

export const lastCases: readonly Case[] = [...edgeCases, ...oneSide, ...noSide];

export const lastEntries: readonly Group[] = [
  {
    id: 'lights-four',
    label: 'Quatre côtés',
    picture: { state: looseEdges(SOLVED), look: 'topSides' },
    question: `Tourne le dessus pour que les phares touchent leur couleur. Combien de bords restent à placer ? ${HOLD_EDGES}`,
    entries: edgeCases.map((c) => c.id),
  },
  {
    id: 'lights-one',
    label: 'Un seul côté',
    picture: { state: lights, look: 'topSides' },
    question: 'Tourne le dessus pour que les phares touchent leur couleur, et tiens-les à gauche. Quelle est la couleur du bord entre les phares ?',
    entries: oneSideGroups,
  },
  {
    id: 'lights-none',
    label: 'Aucun côté',
    picture: { state: looseEdges(noSide[0]!.state), look: 'topSides' },
    question: 'Tourne le dessus pour que le coin devant, à gauche, touche ses deux couleurs. Quels bords sont alors bien placés ? Si rien ne va, fais pivoter ton cube et recommence.',
    entries: noSide.map((c) => c.id),
  },
];
