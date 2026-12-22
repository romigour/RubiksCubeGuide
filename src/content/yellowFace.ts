// La face jaune : une formule par dessin. Le numéro est celui du catalogue habituel, il ne s'affiche jamais.
import { type Cube, SOLVED } from '../engine/cube';
import { NOT_YELLOW, TOP_CORNERS, TOP_EDGES, act, before, color, formula, seenAs, yellowOnly } from './states';
import type { Case, Entry, Group } from './types';

const MOVES: readonly string[] = [
  "R U2 R2 F R F' U2 R' F R F'", // 1 à 4 : un point
  "r U r' U2 R U2 R' U2 r U' r'",
  "r' R2 U R' U r U2 r' U M'",
  "M U' r U2 r' U' R U' R' M'",
  "r' U2 R U R' U r", // 5 à 12
  "r U2 R' U' R U' r'",
  "r U R' U R U2 r'",
  "l' U' L U' L' U2 l",
  "R U R' U' R' F R2 U R' U' F'",
  "R U R' U R' F R F' R U2 R'",
  "r U R' U R' F R F' R U2 r'",
  "M' R' U' R U' R' U2 R U' M",
  "F U R U' R2 F' R U R U' R'", // 13 à 16
  "R' F R U R' F' R F U' F'",
  "l' U' l L' U' L U l' U l",
  "r U r' R U R' U' r U' r'",
  "R U R' U R' F R F' U2 R' F R F'", // 17 à 20 : un point
  "r U R' U R U2 r2 U' R U' R' U2 r",
  "M U R U R' U' M' R' F R F'",
  "r U R' U' M2 U R U' R' U' M'",
  "R U2 R' U' R U R' U' R U' R'", // 21 à 27 : la croix
  "R U2 R2 U' R2 U' R2 U2 R",
  "R2 D' R U2 R' D R U2 R",
  "r U R' U' r' F R F'",
  "F' r U R' U' r' F R",
  "R U2 R' U' R U' R'",
  "R U R' U R U2 R'",
  "r U R' U' r' R U R U' R'", // 28 : quatre coins, un angle
  "R U R' U' R U' R' F' U' F R U R'",
  "F U R U2 R' U' R U2 R' U' F'",
  "R' U' F U R U' R' F' R",
  "L U F' U' L' U L F L'",
  "R U R' U' R' F R F'",
  "R U R2 U' R' F R U R U' F'",
  "R U2 R2 F R F' R U2 R'",
  "L' U' L U' L' U L U L F' L' F",
  "F R U' R' U' R U R' F'",
  "R U R' U R U' R' U' R' F R F'",
  "L F' L' U' L U F U' L'",
  "R' F R U R' U' F' U R",
  "R U R' U R U2 R' F R U R' U' F'",
  "R' U' R U' R' U2 R F R U R' U' F'",
  "F' U' L' U L F",
  "F U R U' R' F'",
  "F R U R' U' F'",
  "R' U' R' F R F' U R",
  "F' L' U' L U L' U' L U F",
  "F R U R' U' R U R' U' F'",
  "r U' r2 U r2 U r2 U' r",
  "r' U r2 U' r2 U' r2 U r'",
  "F U R U' R' U R U' R' F'",
  "R' F' U' F U' R U R' U R",
  "l' U' L U' L' U L U' L' U2 l",
  "r U R' U R U' R' U R U2 r'",
  "R U2 R2 U' R U' R' U2 F R F'",
  "r U r' U R U' R' U R U' R' r U' r'",
  "R U R' U' M' U R U' r'", // 57 : quatre coins, une ligne
];

/** Un cas de la face jaune, tenu comme sa formule le demande. */
export function faceCase(rank: number, label = '', more: Partial<Case> = {}): Case {
  const f = formula(`face-${rank}`, MOVES[rank - 1]!);
  return act(`face-${rank}`, label, yellowOnly(before(SOLVED, f)), f, { ends: true, ...more });
}

/** Les sept cas où la croix jaune est déjà faite. */
export const crossCases: readonly Case[] = [
  faceCase(27, 'Un coin, devant à gauche', { hint: 'Les autres jaunes : devant, à droite, au fond' }),
  faceCase(26, 'Un coin, au fond à droite', { hint: 'Les autres jaunes : devant, à droite, à gauche' }),
  faceCase(23, 'Deux coins devant', { hint: 'Les deux autres jaunes au fond' }),
  faceCase(24, 'Deux coins à droite', { hint: 'Un autre jaune devant, un au fond' }),
  faceCase(25, 'Deux coins en diagonale', { hint: 'Les autres jaunes : devant et à gauche' }),
  faceCase(21, 'Aucun coin', { hint: 'Deux jaunes devant, deux au fond' }),
  faceCase(22, 'Aucun coin', { hint: 'Deux jaunes à gauche, un devant, un au fond' }),
];

/* ---------- Tous les cas, rangés par questions ---------- */

const yellowOf = (cube: Cube, pieces: readonly string[]) => pieces.filter((p) => color(cube, `${p}.U`) === 'Y').join();
const edges = (cube: Cube) => yellowOf(cube, TOP_EDGES);
const corners = (cube: Cube) => yellowOf(cube, TOP_CORNERS);
const LINE = 'UR,UL';
const ANGLE = 'UB,UL';
const ACROSS = ['UFR,UBL', 'UBR,UFL'];

type Shape = 'dot' | 'line' | 'angle' | 'cross';
/** Une ligne se regarde à l'horizontale, un angle au fond à gauche : on se repère mieux si tous les dessins se tiennent pareil. */
function sorted(c: Case): { shape: Shape; case: Case } {
  const seen = edges(c.state);
  if (seen === '') return { shape: 'dot', case: c };
  if (seen === TOP_EDGES.join()) return { shape: 'cross', case: c };
  if (seen === LINE || seen === 'UF,UB') return { shape: 'line', case: seenAs(c, (cube) => edges(cube) === LINE) };
  return { shape: 'angle', case: seenAs(c, (cube) => edges(cube) === ANGLE) };
}

const all = MOVES.map((_, i) => sorted(crossCases.find((c) => c.id === `face-${i + 1}`) ?? faceCase(i + 1)));
const ofShape = (shape: Shape) => all.filter((one) => one.shape === shape).map((one) => one.case);
const shown = (c: Case) => c.seen ?? c.state;
const count = (cube: Cube) => corners(cube).split(',').filter(Boolean).length;
const numbered = (cases: readonly Case[]) => cases.map((c, i) => ({ ...c, label: `Dessin ${i + 1}` }));

const LOOK_AGAIN = 'Quel dessin ressemble à ton cube ? Regarde aussi le jaune sur les côtés.';
const HALF_TURN = `${LOOK_AGAIN} Si rien ne va, fais-le pivoter d’un demi-tour.`;

/** Range des cas sous une carte, en gardant leur dessin. */
function shelf(id: string, label: string, question: string, cases: readonly Case[]): { group: Group; cases: Case[] } {
  const named = numbered(cases);
  return {
    group: { id, label, picture: { state: shown(named[0]!), look: 'top' }, question, greys: NOT_YELLOW, entries: named.map((c) => c.id) },
    cases: named,
  };
}

const lines = ofShape('line');
const angles = ofShape('angle');
const withCorners = (cases: Case[], n: number) => cases.filter((c) => count(shown(c)) === n);
const across = (c: Case) => ACROSS.includes(corners(shown(c)));

const lineShelves = [
  shelf('line-none', 'Aucun', HALF_TURN, withCorners(lines, 0)),
  shelf('line-one', 'Un seul', HALF_TURN, withCorners(lines, 1)),
  shelf('line-two', 'Deux', HALF_TURN, withCorners(lines, 2)),
];
const angleShelves = [
  shelf('angle-none', 'Aucun', LOOK_AGAIN, withCorners(angles, 0)),
  shelf('angle-one', 'Un seul', LOOK_AGAIN, withCorners(angles, 1)),
  shelf('angle-beside', 'Deux, du même côté', LOOK_AGAIN, withCorners(angles, 2).filter((c) => !across(c))),
  shelf('angle-across', 'Deux, en diagonale', LOOK_AGAIN, withCorners(angles, 2).filter(across)),
];
const full = (cases: Case[]) => withCorners(cases, 4).map((c) => ({ ...c, label: 'Les quatre' }));
const dots = numbered(ofShape('dot'));

/** Un dessin où seuls les bords comptent, pour la première question. */
const shape = (pieces: string): Cube =>
  yellowOnly(SOLVED).map((c, i) => (i < 9 && i !== 4 && !pieces.split(',').some((p) => SHAPE_INDEX[p] === i) ? 'X' : c));
const SHAPE_INDEX: Record<string, number> = { UB: 1, UL: 3, UR: 5, UF: 7 };

const TURN = 'Fais pivoter ton cube pour retrouver un de ces dessins.';
const group = (id: string, label: string, pieces: string, question: string, entries: readonly Entry[]): Group => ({
  id: `shape-${id}`,
  label,
  picture: { state: shape(pieces), look: 'top' },
  question,
  greys: NOT_YELLOW,
  entries,
});

export const faceCases: readonly Case[] = [
  ...dots,
  ...lineShelves.flatMap((s) => s.cases),
  ...full(lines),
  ...angleShelves.flatMap((s) => s.cases),
  ...full(angles),
  ...crossCases,
];

export const faceEntries: readonly Group[] = [
  group('dot', 'Un point', '', TURN, dots.map((c) => c.id)),
  group('line', 'Une ligne', LINE, 'Tiens la ligne de gauche à droite. Combien de coins sont jaunes sur le dessus ?', [
    ...lineShelves.map((s) => s.group),
    ...full(lines).map((c) => c.id),
  ]),
  group('angle', 'Un angle', ANGLE, 'Tiens l’angle au fond, à gauche. Combien de coins sont jaunes sur le dessus ?', [
    ...angleShelves.map((s) => s.group),
    ...full(angles).map((c) => c.id),
  ]),
  group('cross', 'Une croix', TOP_EDGES.join(), TURN, crossCases.map((c) => c.id)),
];
