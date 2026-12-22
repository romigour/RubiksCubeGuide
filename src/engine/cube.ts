// Moteur du cube : 54 cases, et des mouvements qui sont de simples permutations.
// Les lettres de notation ne servent qu'au code, elles n'apparaissent jamais à l'écran.

export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
/** X : case inconnue ou sans importance. K : la pièce dont on parle, sans en connaître la couleur. */
export type Color = 'Y' | 'W' | 'G' | 'B' | 'O' | 'R' | 'X' | 'K';
/** Ce qui peut tourner. M : la colonne du milieu, comme la gauche. r et l : deux colonnes ensemble, à droite ou à gauche. */
export type Layer = Face | 'M' | 'r' | 'l';
export type Move = `${Layer}${'' | "'" | '2'}`;
export type Cube = readonly Color[];
/** x vers la droite, y vers le haut, z vers soi. */
export type Vec3 = readonly [number, number, number];

export const FACES: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

const NORMAL: Record<Face, Vec3> = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
};

/** Position de la case (ligne, colonne) d'une face, lue de l'extérieur. */
const PLACE: Record<Face, (row: number, col: number) => Vec3> = {
  U: (row, col) => [col - 1, 1, row - 1],
  R: (row, col) => [1, 1 - row, 1 - col],
  F: (row, col) => [col - 1, 1 - row, 1],
  D: (row, col) => [col - 1, -1, 1 - row],
  L: (row, col) => [-1, 1 - row, col - 1],
  B: (row, col) => [1 - col, 1 - row, -1],
};

export const FACELETS: readonly { face: Face; pos: Vec3; normal: Vec3 }[] = FACES.flatMap((face) =>
  Array.from({ length: 9 }, (_, i) => ({
    face,
    pos: PLACE[face](Math.floor(i / 3), i % 3),
    normal: NORMAL[face],
  })),
);

const key = (pos: Vec3, normal: Vec3) => `${pos.join()}|${normal.join()}`;
const INDEX = new Map(FACELETS.map((f, i) => [key(f.pos, f.normal), i]));

const find = (pos: Vec3, normal: Vec3): number => {
  const i = INDEX.get(key(pos, normal));
  if (i === undefined) throw new Error(`Case inconnue : ${pos} / ${normal}`);
  return i;
};

/** Rang de la case d'une pièce, par exemple index('UFR', 'R'). */
export function index(piece: string, face: Face): number {
  const pos: [number, number, number] = [0, 0, 0];
  for (const letter of piece) NORMAL[letter as Face].forEach((v, axis) => (pos[axis]! += v));
  return find(pos, NORMAL[face]);
}

const FACE_COLOR: Record<Face, Color> = { U: 'Y', R: 'O', F: 'G', D: 'W', L: 'R', B: 'B' };
export const SOLVED: Cube = FACELETS.map((f) => FACE_COLOR[f.face]);

/** Quart de tour d'un vecteur, dans le sens des aiguilles d'une montre vu depuis la face. */
const TURN: Record<Face, (v: Vec3) => Vec3> = {
  U: ([x, y, z]) => [-z, y, x],
  D: ([x, y, z]) => [z, y, -x],
  R: ([x, y, z]) => [x, z, -y],
  L: ([x, y, z]) => [x, -z, y],
  F: ([x, y, z]) => [y, -x, z],
  B: ([x, y, z]) => [-y, x, z],
};
const clean = (v: Vec3): Vec3 => [v[0] + 0, v[1] + 0, v[2] + 0]; // -0 devient 0

/** Pour chaque case d'arrivée, le rang de la case de départ. */
function permutation(face: Face, moves: (pos: Vec3) => boolean): number[] {
  const from = FACELETS.map((_, i) => i);
  FACELETS.forEach(({ pos, normal }, i) => {
    if (moves(pos)) from[find(clean(TURN[face](pos)), clean(TURN[face](normal)))] = i;
  });
  return from;
}
const inLayer = (face: Face) => (pos: Vec3) => NORMAL[face].every((v, axis) => v === 0 || pos[axis] === v);
const QUARTER = {
  ...Object.fromEntries(FACES.map((f) => [f, permutation(f, inLayer(f))])),
  M: permutation('L', ([x]) => x === 0),
  r: permutation('R', ([x]) => x >= 0),
  l: permutation('L', ([x]) => x <= 0),
} as Record<Layer, number[]>;
const PIVOT = permutation('U', () => true);

const permute = (cube: Cube, from: number[], times: number): Cube => {
  let out = cube;
  for (let i = 0; i < times; i++) {
    const current = out;
    out = from.map((j) => current[j]!);
  }
  return out;
};

export function parse(text: string): Move[] {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!/^[URFDLBMrl]['2]?$/.test(word)) throw new Error(`Mouvement inconnu : ${word}`);
      return word as Move;
    });
}

const quarterTurns = (move: Move) => (move.endsWith("'") ? 3 : move.endsWith('2') ? 2 : 1);

export function applyMoves(cube: Cube, moves: readonly Move[]): Cube {
  return moves.reduce((c, move) => permute(c, QUARTER[move[0] as Layer], quarterTurns(move)), cube);
}

export function invert(moves: readonly Move[]): Move[] {
  return [...moves]
    .reverse()
    .map((m) => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`) as Move);
}

/** Fait tourner tout le cube comme une toupie, dans le même sens que le dessus. */
export function pivot(cube: Cube, turns: number): Cube {
  return permute(cube, PIVOT, ((turns % 4) + 4) % 4);
}

/** Renomme les couleurs pour que les centres soient ceux du cube de l'application. */
export function normalize(cube: Cube): Cube {
  const names = new Map<Color, Color>();
  FACES.forEach((face, i) => names.set(cube[i * 9 + 4]!, FACE_COLOR[face]));
  return cube.map((c) => names.get(c) ?? c);
}

/** Copie du cube avec quelques cases changées, par exemple { 'UFR.R': 'X' }. */
export function paint(cube: Cube, stickers: Record<string, Color>): Cube {
  const out = [...cube];
  for (const [address, color] of Object.entries(stickers)) {
    const [piece, face] = address.split('.');
    out[index(piece!, face as Face)] = color;
  }
  return out;
}

/** Source de hasard reproductible (mulberry32). */
export function randomSource(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scramble(random: () => number, length = 30): Move[] {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  return Array.from({ length }, () => `${pick(FACES)}${pick(['', "'", '2'] as const)}` as Move);
}

/** Vrai si ce mouvement emmène des centres : la colonne du milieu tourne. */
export const movesCenters = (move: Move): boolean => /^[Mrl]/.test(move);
