// Les paires : un coin blanc et le bord de ses deux autres couleurs, toujours vers la place devant à droite.
import { type Cube, index } from '../engine/cube';
import { CROSS, TOP_CORNERS, act, before, cross, done, floor2, formula, has, isSolved, keep, mark } from './states';
import type { Case, Group, Part } from './types';

const PAIR = keep(...CROSS, 'DFR', 'FR');
const CORNER = keep(...CROSS, 'DFR');
const lift = formula('lift', "R U R'");
const turnCorner = formula('turn-corner', "R U R' U'");

type White = 'top' | 'right' | 'front';
type Place = 'front' | 'right' | 'back' | 'left';
type Up = 'front' | 'right';

const PLACES: Record<Place, string> = { front: 'Bord devant', right: 'Bord à droite', back: 'Bord au fond', left: 'Bord à gauche' };
const UPS: Record<Up, string> = { front: 'Couleur de devant sur le dessus', right: 'Couleur de droite sur le dessus' };

/** Coin au-dessus de sa place, bord en haut : selon le blanc du coin, la place du bord et sa couleur du dessus. */
const BOTH_UP: Record<White, Record<Place, Record<Up, string>>> = {
  top: {
    front: { front: "U F R' F' R U R U R'", right: "F' U2 F U F' U' F" },
    right: { front: "R U2 R' U' R U R'", right: "U' R' F R F' U' F' U' F" },
    back: { front: "U R U2 R' U R U' R'", right: "U2 R U R' F' U' F" },
    left: { front: "R U' R' U2 R U R'", right: "U' F' U2 F U' F' U F" },
  },
  right: {
    front: { front: "U F' U2 F U' R U R'", right: "U' F' U F" },
    right: { front: "U' R U' R' U R U R'", right: "R U' R' U2 F' U' F" },
    back: { front: "R U R'", right: "U F' U2 F U2 F' U F" },
    left: { front: "U' R U R' U R U R'", right: "U F' U' F U2 F' U F" },
  },
  front: {
    front: { front: "F' U F U2 R U R'", right: "U F' U F U' F' U' F" },
    right: { front: "U R U' R'", right: "U' R U2 R' U F' U' F" },
    back: { front: "U' R U R' U2 R U' R'", right: "U' R U' R' U F' U' F" },
    left: { front: "U' R U2 R' U2 R U' R'", right: "F' U' F" },
  },
};

const WHITES: Record<White, { label: string; times: number }> = {
  right: { label: 'À droite', times: 1 },
  top: { label: 'Sur le dessus', times: 3 },
  front: { label: 'Devant', times: 5 },
};

const keys = <K extends string>(record: Record<K, unknown>) => Object.keys(record) as K[];

const caseId = (white: White, place: Place, up: Up) => `${white}-${place}-${up}`;
const bothUp: Case[] = keys(BOTH_UP).flatMap((white) =>
  keys(PLACES).flatMap((place) =>
    keys(UPS).map((up) => {
      const f = formula(`pair-${caseId(white, place, up)}`, BOTH_UP[white][place][up]);
      return act(caseId(white, place, up), PLACES[place], before(PAIR, f), f, { hint: UPS[up] });
    }),
  ),
);

/** « Où est le blanc du coin ? », puis « Où est son bord ? ». */
const bothUpGroups: Group[] = (['top', 'right', 'front'] as const).map((white) => ({
  id: `white-${white}`,
  label: WHITES[white].label,
  picture: { state: before(CORNER, turnCorner, WHITES[white].times), look: 'right' },
  question: 'Où est le bord qui va avec ce coin ? Regarde sa couleur du dessus.',
  entries: keys(PLACES).flatMap((place) => keys(UPS).map((up) => caseId(white, place, up))),
}));

/* ---------- Pièces coincées ---------- */

const colorsOf = (cube: Cube, piece: string) => [...piece].map((face) => cube[index(piece, face as 'U')]!);
/** Vrai si ce coin blanc et ce bord vont ensemble. */
const together = (cube: Cube, corner: string, edge: string) => {
  const three = colorsOf(cube, corner);
  return three.includes('W') && colorsOf(cube, edge).every((c) => c !== 'X' && c !== 'W' && three.includes(c));
};

const twoFloors = done('Les deux étages sont finis', floor2);

export const pairs: Part = {
  id: 'pairs',
  title: 'Les paires',
  ground: 'green',
  goal: {
    text: ['Un coin blanc et son bord se rejoignent en haut, puis descendent ensemble.', 'Avec quatre paires, les deux étages du bas sont finis.'],
    state: floor2,
    look: 'right',
  },
  prepare: {
    search: true,
    text: [
      'Cherche en haut un coin blanc, et le bord qui a ses deux autres couleurs.',
      'Tourne le dessus pour amener ce coin entre les centres de ces deux couleurs.',
      'Tiens-le devant toi, à droite.',
    ],
    state: before(PAIR, formula('example', "R U R'")),
    look: 'right',
  },
  question: 'Où est le blanc de ce coin ?',
  look: 'right',
  free: ['pivot', 'top'],
  cases: [
    twoFloors,
    ...bothUp,
    act('edge-stuck', 'Son bord est coincé au milieu', mark(cross, 'UBL', 'FR'), lift, {
      when: (cube) => together(cube, 'UBL', 'FR'),
      place: [
        'Tiens ce bord devant toi, à droite.',
        'Tourne le dessus pour mettre ton coin blanc au fond, à gauche.',
        'La formule va faire remonter le bord.',
      ],
    }),
    act('corner-stuck', 'Plus de coin blanc en haut', mark(cross, 'DFR'), lift, {
      hint: 'Mais une paire n’est pas finie',
      when: (cube) =>
        !TOP_CORNERS.some((c) => has(cube, c, 'W')) && !(isSolved(cube, 'DFR') && isSolved(cube, 'FR')),
      place: ['Tiens devant toi, à droite, une paire qui n’est pas finie.', 'La formule va faire remonter son coin.'],
    }),
  ],
  entries: ['done', ...bothUpGroups, 'edge-stuck', 'corner-stuck'],
  check: { text: 'Les deux rangées du bas ont la bonne couleur sur les quatre faces.', state: floor2, look: 'right' },
};

