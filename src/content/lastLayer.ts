// Le dernier étage : une formule par échange de pièces. Chacune finit le cube, dessus compris.
import { SOLVED } from '../engine/cube';
import { act, before, formula } from './states';
import type { Case } from './types';

export const LAST_MOVES = {
  'edges-right': "M2 U M U2 M' U M2",
  'edges-left': "M2 U' M U2 M' U' M2",
  'edges-facing': "M2 U M2 U2 M2 U M2",
  'edges-next': "M' U M2 U M2 U M' U2 M2 U'",
  'corners-a': "F R' F L2 F' R F L2 F2 U",
  'both-y': "F R U' R' U' R U R' F' R U R' U' R' F R F'",
} as const;

export type LastId = keyof typeof LAST_MOVES;

/** Un cas du dernier étage, tenu comme sa formule le demande. */
export function lastCase(id: LastId, label: string, more: Partial<Case> = {}): Case {
  const f = formula(`last-${id}`, LAST_MOVES[id]);
  return act(id, label, before(SOLVED, f), f, { ends: true, ...more });
}

/** Les quatre cas où seuls des bords restent à placer. */
export const edgeCases: readonly Case[] = [
  lastCase('edges-right', 'Trois bords', { hint: 'Celui de devant a la couleur de droite' }),
  lastCase('edges-left', 'Trois bords', { hint: 'Celui de devant a la couleur de gauche' }),
  lastCase('edges-facing', 'Quatre bords', { hint: 'Chacun a la couleur d’en face' }),
  lastCase('edges-next', 'Quatre bords', { hint: 'Celui de devant et celui de gauche sont échangés' }),
];
