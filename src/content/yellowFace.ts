// La face jaune : une formule par dessin. Le numéro est celui du catalogue habituel, il ne s'affiche jamais.
import { SOLVED } from '../engine/cube';
import { act, before, formula, yellowOnly } from './states';
import type { Case } from './types';

export const FACE_MOVES: Record<number, string> = {
  21: "R U2 R' U' R U R' U' R U' R'",
  22: "R U2 R2 U' R2 U' R2 U2 R",
  23: "R2 D' R U2 R' D R U2 R",
  24: "r U R' U' r' F R F'",
  25: "F' r U R' U' r' F R",
  26: "R U2 R' U' R U' R'",
  27: "R U R' U R U2 R'",
};

/** Un cas de la face jaune, montré comme sa formule le demande. */
export function faceCase(rank: number, label: string, more: Partial<Case> = {}): Case {
  const f = formula(`face-${rank}`, FACE_MOVES[rank]!);
  return act(`face-${rank}`, label, yellowOnly(before(SOLVED, f)), f, { ends: true, ...more });
}
