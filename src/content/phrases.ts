import type { Move } from '../engine/cube';

const QUARTER = 'd’un quart de tour';

const SENTENCES: Record<string, string> = {
  R: `Monte la face droite ${QUARTER}`,
  "R'": `Descends la face droite ${QUARTER}`,
  "L'": `Monte la face gauche ${QUARTER}`,
  L: `Descends la face gauche ${QUARTER}`,
  U: `Tourne le dessus ${QUARTER} vers la gauche`,
  "U'": `Tourne le dessus ${QUARTER} vers la droite`,
  D: `Tourne le dessous ${QUARTER} vers la droite`,
  "D'": `Tourne le dessous ${QUARTER} vers la gauche`,
  F: `Tourne la face avant ${QUARTER} vers la droite`,
  "F'": `Tourne la face avant ${QUARTER} vers la gauche`,
  F2: 'Tourne la face avant d’un demi-tour',
  U2: 'Tourne le dessus d’un demi-tour',
  D2: 'Tourne le dessous d’un demi-tour',
  R2: 'Tourne la face droite d’un demi-tour',
  L2: 'Tourne la face gauche d’un demi-tour',
  "M'": `Monte la colonne du milieu ${QUARTER}`,
  M: `Descends la colonne du milieu ${QUARTER}`,
  M2: 'Tourne la colonne du milieu d’un demi-tour',
  r: `Monte les deux colonnes de droite ${QUARTER}`,
  "r'": `Descends les deux colonnes de droite ${QUARTER}`,
  r2: 'Tourne les deux colonnes de droite d’un demi-tour',
  "l'": `Monte les deux colonnes de gauche ${QUARTER}`,
  l: `Descends les deux colonnes de gauche ${QUARTER}`,
  l2: 'Tourne les deux colonnes de gauche d’un demi-tour',
};

/** La phrase d'un mouvement. La face arrière n'est jamais utilisée par les guides. */
export function sentence(move: Move): string {
  const text = SENTENCES[move];
  if (!text) throw new Error(`Aucune phrase pour ${move}`);
  return text;
}

/** La même phrase, pour la glisser au milieu d'une autre. */
export const lower = (text: string) => text[0]!.toLowerCase() + text.slice(1);
