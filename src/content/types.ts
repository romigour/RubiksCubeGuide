import type { Cube, Move } from '../engine/cube';

/** Façon de dessiner un cube : à plat, à plat avec les côtés, ou en volume (vu de droite, de gauche, par-dessous). */
export type Look = 'top' | 'topSides' | 'right' | 'left' | 'below';

/** Étape 7 : où se trouve le jaune du coin devant à droite. */
export type CornerTurn = 'top' | 'right' | 'front';

export interface Formula {
  id: string;
  moves: readonly Move[];
  /** Côté d'où l'on regarde le cube pendant toute la formule. */
  angle: 'right' | 'left';
  tip?: string;
}

export interface Case {
  id: string;
  label: string;
  hint?: string;
  /** Le cube tenu comme demandé, juste avant la formule. Sert au dessin, à la reconnaissance et à l'animation. */
  state: Cube;
  /** Façon de le dessiner, si celle de la partie ne montre pas l'essentiel. */
  look?: Look;
  /** Condition que l'état ne sait pas exprimer. Reçoit un cube aux couleurs normalisées. */
  when?: (cube: Cube) => boolean;
  /** Comment tenir le cube avant de jouer. Absent : on passe directement au mouvement. */
  place?: readonly string[];
  formula?: Formula;
  /** Nombre de fois que la formule se joue. */
  times: number;
  /** Ce cas termine la partie. */
  done?: true;
}

export interface Picture {
  state: Cube;
  look: Look;
}

export interface Part {
  id: string;
  title: string;
  ground: 'white' | 'green' | 'yellow';
  goal: { text: readonly string[] } & Picture;
  prepare?: { text: readonly string[] } & Picture;
  question: string;
  look: Look;
  cases: readonly Case[];
  /** Ce que l'élève peut tourner librement avant de choisir un cas. */
  free: readonly ('pivot' | 'top')[];
  check: { text: string } & Picture;
  /** Signe d'un cube mal remonté, montré derrière « Aucun de ces dessins ». */
  impossible?: string;
  /** Étape 7 seulement : quatre coins traités sans jamais pivoter le cube. */
  corners?: { grip: readonly string[]; warnings: readonly string[] };
}

export interface Step {
  title: string;
  parts: readonly Part[];
}

export interface Landmark {
  id: string;
  label: string;
  step: number | 'finished';
  part: number;
  picture: Picture;
}

export interface Guide {
  id: string;
  title: string;
  steps: readonly Step[];
  landmarks: readonly Landmark[];
}
