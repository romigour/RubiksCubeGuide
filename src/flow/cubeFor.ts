// L'état du cube à montrer : le cas choisi, puis les mouvements déjà joués.
import type { Case, CornerTurn, Guide, Part } from '../content/types';
import { type Color, type Cube, type Move, applyMoves, invert, paint } from '../engine/cube';
import { type MoveView, caseOf, movesOf, partOf } from './flow';

const repeat = (c: Case, times: number): Move[] => Array.from({ length: times }, () => c.formula!.moves).flat();

/** Couleurs de côté (devant, droite) du coin traité à chaque rang, une fois amené devant à droite. */
const SIDES: readonly (readonly [Color, Color])[] = [
  ['G', 'O'],
  ['O', 'B'],
  ['B', 'R'],
  ['R', 'G'],
];

function paintCorner(cube: Cube, rank: number, yellow: CornerTurn): Cube {
  const [front, right] = SIDES[rank]!;
  const [u, f, r]: Color[] = { top: ['Y', front, right], right: [front, right, 'Y'], front: [right, 'Y', front] }[yellow] as Color[];
  return paint(cube, { 'UFR.U': u!, 'UFR.F': f!, 'UFR.R': r! });
}

/** Étape 7 : le cube juste avant la formule du dernier coin regardé. */
export function cornerState(part: Part, turns: readonly CornerTurn[]): Cube {
  const start = paint(part.cases.find((c) => c.id === 'top')!.state, { 'UFR.U': 'X', 'UFR.F': 'X', 'UFR.R': 'X' });
  return turns.reduce((cube, yellow, rank) => {
    const seen = paintCorner(cube, rank, yellow);
    if (rank === turns.length - 1) return seen;
    const done = part.cases.find((c) => c.id === yellow)!;
    return applyMoves(seen, [...(done.formula ? repeat(done, done.times) : []), 'U']);
  }, start);
}

/** Le cube avant le mouvement montré, et ce mouvement. */
export function cubeFor(guide: Guide, view: MoveView): { cube: Cube; move: Move } {
  const part = partOf(guide, view);
  const chosen = caseOf(guide, view);
  const moves = movesOf(guide, view);
  const start = part.corners ? cornerState(part, view.turns) : chosen.state;
  const repeated = chosen.formula ? repeat(chosen, view.topTurn ? chosen.times : view.rep) : [];
  const cube = applyMoves(start, [...repeated, ...moves.slice(0, view.index)]);
  return { cube, move: view.v === 'undo' ? invert([moves[view.index - 1]!])[0]! : moves[view.index]! };
}
