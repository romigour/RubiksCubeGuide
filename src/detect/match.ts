import type { Case, CornerTurn } from '../content/types';
import { type Cube, index, normalize } from '../engine/cube';

/** Vrai si chaque case connue de l'état est identique sur le cube. */
export function fits(cube: Cube, state: Cube): boolean {
  return state.every((color, i) => color === 'X' || color === 'K' || color === cube[i]);
}

/** Vrai si ce vrai cube, tenu ainsi, ressemble au dessin de ce cas. */
export function matches(cube: Cube, c: Case): boolean {
  const seen = normalize(cube);
  return fits(seen, c.seen ?? c.state) && (c.when?.(seen) ?? true);
}

/** Étape 7 : où est le jaune du coin devant à droite. */
export function yellowSpot(cube: Cube): CornerTurn {
  if (cube[index('UFR', 'U')] === 'Y') return 'top';
  return cube[index('UFR', 'R')] === 'Y' ? 'right' : 'front';
}
