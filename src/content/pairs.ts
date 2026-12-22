// Les paires : un coin blanc et le bord de ses deux autres couleurs, toujours vers la place devant à droite.
import { type Cube, index, paint } from '../engine/cube';
import { lower } from './phrases';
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

/** Le bord est déjà à sa place, bien tourné (right : la couleur de droite à droite, front devant) ou à l'envers. */
const EDGE_HOME: Record<White, { good: string; flipped: string }> = {
  top: { good: "U' F R' F' R U' R U R'", flipped: "F' U F R U2 R'" },
  right: { good: "U' R U2 R' U R U R'", flipped: "U2 F' U F U R U R'" },
  front: { good: "U' R U' R' U2 R U' R'", flipped: "U2 R U R' U' F' U F" },
};

/** Le coin est déjà à sa place. Bord en haut : selon sa couleur du dessus. */
const CORNER_HOME: Record<'down' | 'right' | 'front', Record<Up, string>> = {
  down: { front: "F' U2 F U2 R U R'", right: "R U2 R' U2 F' U' F" },
  right: { front: "F' U F R U R'", right: "R U2 R' F' U2 F" },
  front: { front: "F' U2 F R U2 R'", right: "R U' R' F' U' F" },
};

/** Coin et bord sont déjà à leur place, mais mal tournés. */
const BOTH_HOME: Record<'down' | 'right' | 'front', { good?: string; flipped: string }> = {
  down: { flipped: "F' U F U' R U2 R' U2 R U' R'" },
  right: { good: "R U2 R' U R U' R' U R U R'", flipped: "R U' R' U2 R U R' F' U' F" },
  front: { good: "R U R' U' R U2 R' U' R U R'", flipped: "F' U F R U' R' U2 R U R'" },
};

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
  right: { label: 'Blanc à droite', times: 1 },
  top: { label: 'Blanc sur le dessus', times: 3 },
  front: { label: 'Blanc devant', times: 5 },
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
  hint: 'Coin et bord en haut',
  picture: { state: before(CORNER, turnCorner, WHITES[white].times), look: 'right' },
  question: 'Où est le bord qui va avec ce coin ? Regarde sa couleur du dessus.',
  entries: keys(PLACES).flatMap((place) => keys(UPS).map((up) => caseId(white, place, up))),
}));

/* ---------- Une des deux pièces est déjà en bas ---------- */

const HOW = { good: 'Le bord est bien tourné', flipped: 'Le bord est à l’envers' };
const DOWN = { down: 'Blanc en dessous', right: 'Blanc à droite', front: 'Blanc devant' };

const one = (id: string, label: string, hint: string, moves: string, place?: readonly string[]): Case => {
  const f = formula(`pair-${id}`, moves);
  return act(id, label, before(PAIR, f), f, { hint, ...(place ? { place } : {}) });
};
const edgeHome = keys(EDGE_HOME).flatMap((white) =>
  keys(HOW).map((how) => one(`edge-home-${white}-${how}`, WHITES[white].label, HOW[how], EDGE_HOME[white][how])),
);
const cornerHomeUp = keys(CORNER_HOME).flatMap((white) =>
  keys(UPS).map((up) =>
    one(`corner-home-${white}-${up}`, DOWN[white], `Bord en haut, ${lower(UPS[up])}`, CORNER_HOME[white][up], [
      'Garde ce coin devant toi, en bas à droite.',
      'Tourne le dessus pour amener le bord comme sur ce dessin.',
    ]),
  ),
);
const cornerHomeIn = keys(BOTH_HOME).flatMap((white) =>
  keys(HOW).flatMap((how) => {
    const moves = BOTH_HOME[white][how];
    return moves ? [one(`both-home-${white}-${how}`, DOWN[white], HOW[how], moves)] : [];
  }),
);
const ids = (cases: readonly Case[]) => cases.map((c) => c.id);

/* ---------- Pièces coincées ---------- */

const colorsOf = (cube: Cube, piece: string) => [...piece].map((face) => cube[index(piece, face as 'U')]!);
/** Vrai si ce coin blanc et ce bord vont ensemble. */
const together = (cube: Cube, corner: string, edge: string) => {
  const three = colorsOf(cube, corner);
  return three.includes('W') && colorsOf(cube, edge).every((c) => c !== 'X' && c !== 'W' && three.includes(c));
};

const twoFloors = done('Les deux étages sont finis', floor2);

const base: Part = {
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
  question: 'Où est le bord de ce coin ? S’il est en haut lui aussi, regarde le blanc du coin.',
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
        'La formule va faire remonter le bord. Continue ensuite avec cette même paire.',
      ],
    }),
    act('corner-stuck', 'Plus de coin blanc en haut', mark(cross, 'DFR'), lift, {
      hint: 'Mais une paire n’est pas finie',
      when: (cube) =>
        !TOP_CORNERS.some((c) => has(cube, c, 'W')) && !(isSolved(cube, 'DFR') && isSolved(cube, 'FR')),
      place: ['Tiens devant toi, à droite, une paire qui n’est pas finie.', 'La formule va faire remonter son coin. Continue ensuite avec cette même paire.'],
    }),
  ],
  entries: ['done', ...bothUpGroups, 'edge-stuck', 'corner-stuck'],
  check: { text: 'Les deux rangées du bas ont la bonne couleur sur les quatre faces.', state: floor2, look: 'right' },
};

/** Intermédiaire : seulement les paires dont les deux pièces sont en haut. */
export const pairs = base;

/** Expert : tous les cas. Une pièce n'a plus à remonter que si elle est à la place d'une autre. */
const own = (cube: Cube, piece: string, colors: string) => colorsOf(cube, piece).sort().join('') === colors;
/** Une pièce à sa place mais mal tournée, dans ses vraies couleurs : c'est bien la sienne. */
const edgeAtHome = paint(before(CORNER, turnCorner, 3), { 'FR.F': 'O', 'FR.R': 'G' });
const cornerAtHome = before(CORNER, turnCorner, 2);

export const allPairs: Part = {
  ...base,
  id: 'all-pairs',
  prepare: {
    search: true,
    text: [
      'Choisis un coin blanc et le bord qui a ses deux autres couleurs. Commence par ceux du haut.',
      'Tiens devant toi, à droite, la place de cette paire : entre les centres de ces deux couleurs.',
      'Si le coin est en haut, tourne le dessus pour l’amener au-dessus de cette place.',
    ],
    state: base.prepare!.state,
    look: 'right',
  },
  question: 'Où en est la paire que tu as choisie ? Si le coin et le bord sont en haut, regarde le blanc du coin.',
  cases: [
    twoFloors,
    ...bothUp,
    ...edgeHome,
    ...cornerHomeUp,
    ...cornerHomeIn,
    act('edge-stuck', 'Le bord est à une autre place', mark(cross, 'UBL', 'FR'), lift, {
      when: (cube) =>
        !own(cube, 'FR', 'GO') && ['UBL', 'DFR', 'DFL', 'DBL', 'DBR'].some((corner) => together(cube, corner, 'FR')),
      place: [
        'Tiens ce bord devant toi, à droite.',
        'Si son coin blanc est en haut, tourne le dessus pour le mettre au fond, à gauche.',
        'La formule va faire remonter le bord. Continue ensuite avec cette même paire.',
      ],
    }),
    act('corner-stuck', 'Le coin est en bas, à une autre place', mark(cross, 'DFR'), lift, {
      when: (cube) => has(cube, 'DFR', 'W') && !own(cube, 'DFR', 'GOW') && has(cube, 'UFR', 'Y'),
      place: [
        'Tiens ce coin devant toi, en bas à droite.',
        'Tourne le dessus pour avoir au-dessus de lui un coin qui a du jaune.',
        'La formule va le faire remonter. Continue ensuite avec cette même paire.',
      ],
    }),
  ],
  entries: [
    'done',
    ...bothUpGroups,
    {
      id: 'edge-home',
      label: 'Le bord est déjà à sa place',
      hint: 'Le coin est au-dessus',
      picture: { state: edgeAtHome, look: 'right' },
      question: 'Où est le blanc du coin ? Et le bord, a-t-il la bonne couleur devant ?',
      entries: ids(edgeHome),
    },
    {
      id: 'corner-home',
      label: 'Le coin est déjà à sa place',
      hint: 'Son bord est en haut, ou juste au-dessus de lui',
      picture: { state: cornerAtHome, look: 'right' },
      question: 'Où est le bord qui va avec ?',
      entries: [
        {
          id: 'home-edge-up',
          label: 'En haut',
          picture: { state: mark(cornerAtHome, 'UF'), look: 'right' },
          question: 'Où est le blanc du coin ? Et quelle couleur du bord est sur le dessus ?',
          entries: ids(cornerHomeUp),
        },
        {
          id: 'home-edge-in',
          label: 'Juste au-dessus du coin',
          picture: { state: mark(cornerAtHome, 'FR'), look: 'right' },
          question: 'Où est le blanc du coin ? Et le bord, a-t-il la bonne couleur devant ?',
          entries: ids(cornerHomeIn),
        },
      ],
    },
    'edge-stuck',
    'corner-stuck',
  ],
};
