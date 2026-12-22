import type { Cube, Move } from '../engine/cube';

/**
 * Façon de dessiner un cube : à plat, à plat avec les côtés (et les centres : topSides, sans eux : topBand),
 * ou en volume (vu de droite, de gauche, par-dessous).
 */
export type Look = 'top' | 'topSides' | 'topBand' | 'right' | 'left' | 'below';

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
  /** La formule termine la partie : on passe tout de suite à la vérification. */
  ends?: true;
  /** Le cube tenu comme au moment de le reconnaître, si la formule demande ensuite de le tenir autrement. */
  seen?: Cube;
}

export interface Picture {
  state: Cube;
  look: Look;
}

/** Une carte qui ouvre une question plus précise. */
export interface Group {
  id: string;
  label: string;
  hint?: string;
  picture: Picture;
  question: string;
  /** Ce que veut dire le gris ici, s'il ne veut pas dire « ne compte pas ». */
  greys?: string;
  entries: readonly Entry[];
}

/** Une carte : un cas, cité par son id, ou une autre question. */
export type Entry = string | Group;

export interface Part {
  id: string;
  title: string;
  ground: 'white' | 'green' | 'yellow';
  goal: { text: readonly string[] } & Picture;
  /** Ce qu'il faut chercher avant de regarder les cas. search : il peut ne plus rien y avoir à trouver. */
  prepare?: { text: readonly string[]; search?: true } & Picture;
  question: string;
  look: Look;
  /** Tous les cas de la partie. */
  cases: readonly Case[];
  /** Ce que veut dire le gris à la première question, s'il ne veut pas dire « ne compte pas ». */
  greys?: string;
  /** Les cartes de la première question, quand il y a trop de cas pour une seule. */
  entries?: readonly Entry[];
  /** Ce que l'élève peut tourner librement avant de choisir un cas. */
  free: readonly ('pivot' | 'top')[];
  check: { text: string } & Picture;
  /** Signe d'un cube mal remonté, montré derrière « Aucun de ces dessins ». */
  impossible?: string;
  /** Étape 7 seulement : quatre coins traités sans jamais pivoter le cube. */
  corners?: {
    grip: readonly string[];
    /** L'avertissement de chaque écran : prise en main, choix du cas, formule, quart de tour du dessus. */
    warnings: { grip: readonly string[]; cases: string; formula: string; topTurn: string };
  };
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
  /** Le nom du niveau. */
  title: string;
  /** Une phrase, à l'accueil. */
  summary: string;
  /** Les gestes montrés dans les bases. */
  gestures: readonly Move[];
  /** Que dire quand le cube n'est pas fini : la cause fréquente, puis si ça se reproduit. */
  broken: { first: readonly string[]; again: readonly string[] };
  steps: readonly Step[];
  landmarks: readonly Landmark[];
}
