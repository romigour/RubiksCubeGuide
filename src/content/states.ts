// Les outils communs aux guides : états de cube calculés, conditions, formules et cas.
import { type Color, type Cube, FACELETS, type Face, SOLVED, applyMoves, index, invert, normalize, paint, parse, pivot } from '../engine/cube';
import type { Case, Formula } from './types';

/* ---------- États ---------- */

export const CENTERS: Cube = SOLVED.map((color, i) => (i % 9 === 4 ? color : 'X'));
const stickers = (piece: string) => [...piece].map((face) => [`${piece}.${face}`, index(piece, face as Face)] as const);

/** Un cube grisé où seules ces pièces sont à leur place, avec leurs couleurs. */
export const keep = (...pieces: string[]): Cube =>
  paint(CENTERS, Object.fromEntries(pieces.flatMap(stickers).map(([address, i]) => [address, SOLVED[i]!])));
export const mark = (cube: Cube, ...pieces: string[]): Cube =>
  paint(cube, Object.fromEntries(pieces.flatMap(stickers).map(([address]) => [address, 'K' as Color])));

export const CROSS = ['DF', 'DR', 'DB', 'DL'];
export const FLOOR1 = [...CROSS, 'DFR', 'DFL', 'DBR', 'DBL'];
export const FLOOR2 = [...FLOOR1, 'FR', 'FL', 'BR', 'BL'];
export const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'];
export const TOP_CORNERS = ['UFR', 'UBR', 'UBL', 'UFL'];

export const cross = keep(...CROSS);
export const floor1 = keep(...FLOOR1);
export const floor2 = keep(...FLOOR2);
export const yellowCross = paint(floor2, { 'UF.U': 'Y', 'UR.U': 'Y', 'UB.U': 'Y', 'UL.U': 'Y' });

/** L'état qui mène au but quand on joue la formule ce nombre de fois. */
export const before = (goal: Cube, f: Formula, times = 1): Cube =>
  applyMoves(goal, invert(Array.from({ length: times }, () => f.moves).flat()));

/** Seul le jaune compte sur l'étage du haut : le reste y devient gris. */
export const yellowOnly = (cube: Cube): Cube => cube.map((color, i) => (FACELETS[i]!.pos[1] === 1 && i % 9 !== 4 && color !== 'Y' ? 'X' : color));
export const yellowFace = yellowOnly(SOLVED);

/* ---------- Conditions ---------- */

export const color = (cube: Cube, address: string) => {
  const [piece, face] = address.split('.');
  return cube[index(piece!, face as Face)];
};
export const free = (address: string) => (cube: Cube) => color(cube, address) !== 'W';
export const has = (cube: Cube, piece: string, wanted: Color) => [...piece].some((f) => cube[index(piece, f as Face)] === wanted);
export const isSolved = (cube: Cube, piece: string) =>
  [...piece].every((f) => cube[index(piece, f as Face)] === SOLVED[index(piece, f as Face)]);

/* ---------- Formules et cas ---------- */

export const formula = (id: string, moves: string, tip?: string, angle: Formula['angle'] = 'right'): Formula => ({
  id,
  moves: parse(moves),
  angle,
  ...(tip ? { tip } : {}),
});

export const act = (id: string, label: string, state: Cube, f: Formula, more: Partial<Case> = {}): Case => ({
  id,
  label,
  state,
  formula: f,
  times: 1,
  ...more,
});
export const done = (label: string, state: Cube, more: Partial<Case> = {}): Case => ({
  id: 'done',
  label,
  state,
  times: 0,
  done: true,
  ...more,
});

/** Sur les dessins de la face jaune, le gris répond à la question. */
export const NOT_YELLOW = 'En gris : tout ce qui n’est pas jaune.';
export const CORNERS_LATER = 'Les coins gris ne comptent pas encore.';

const TURN_BACK: Record<number, string> = {
  1: 'Fais pivoter tout le cube d’un quart de tour vers la gauche.',
  2: 'Fais pivoter tout le cube d’un demi-tour.',
  3: 'Fais pivoter tout le cube d’un quart de tour vers la droite.',
};

/** Le même cas, reconnu dans la position voulue. Si la formule se tient autrement, on dit comment pivoter ensuite. */
export function seenAs(c: Case, wanted: (cube: Cube) => boolean): Case {
  for (const turns of [0, 1, 2, 3]) {
    const seen = normalize(pivot(c.state, turns));
    if (!wanted(seen)) continue;
    return turns === 0 ? c : { ...c, seen, place: [TURN_BACK[4 - turns]!, 'Tu dois retrouver ce dessin.'] };
  }
  throw new Error(`« ${c.label} » ne se tient jamais comme demandé`);
}
