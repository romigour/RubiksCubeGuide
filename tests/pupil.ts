// L'élève simulé : il tient un vrai cube et ne connaît que ce que le guide lui montre.
import type { Case, Part } from '../src/content/types';
import { matches, yellowSpot } from '../src/detect/match';
import { type Cube, applyMoves, pivot } from '../src/engine/cube';

export interface Choice {
  case: Case;
  /** Le vrai cube, tenu comme le cas le demande. */
  held: Cube;
}

/** Cherche, parmi les gestes permis par la partie, une position où le cube ressemble à un cas. */
export function chooseCase(cube: Cube, part: Part): Choice {
  if (part.corners) {
    const spot = yellowSpot(cube);
    return { case: part.cases.find((c) => c.id === spot)!, held: cube };
  }
  const pivots = part.free.includes('pivot') ? [0, 1, 2, 3] : [0];
  const tops = part.free.includes('top') ? [0, 1, 2, 3] : [0];
  for (const c of part.cases)
    for (const p of pivots)
      for (const t of tops) {
        const held = applyMoves(pivot(cube, p), Array(t).fill('U'));
        if (matches(held, c)) return { case: c, held };
      }
  throw new Error(`Aucun cas de « ${part.title} » ne ressemble au cube`);
}

export const formulaMoves = (c: Case) => Array.from({ length: c.times }, () => c.formula!.moves).flat();

/** Joue une partie entière, sans passer par les écrans. Appelle onChoice à chaque cas choisi. */
export function playPart(start: Cube, part: Part, onChoice: (choice: Choice) => void = () => {}): Cube {
  let cube = start;
  if (part.corners) {
    for (let i = 0; i < 4; i++) {
      const choice = chooseCase(cube, part);
      onChoice(choice);
      cube = applyMoves(cube, [...formulaMoves(choice.case), 'U']);
    }
    return cube;
  }
  for (let turn = 0; turn < 40; turn++) {
    const choice = chooseCase(cube, part);
    onChoice(choice);
    if (choice.case.done) return choice.held;
    cube = applyMoves(choice.held, formulaMoves(choice.case));
  }
  throw new Error(`« ${part.title} » tourne en rond`);
}
