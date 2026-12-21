// La géométrie d'un mouvement : quelle couche tourne, de combien, et la flèche qui le montre.
import type { Face, Move, Vec3 } from '../engine/cube';

export type Axis = 'x' | 'y' | 'z';
export type Angle = 'right' | 'left';

const LAYERS: Record<Face, { axis: Axis; side: 1 | -1 }> = {
  R: { axis: 'x', side: 1 },
  L: { axis: 'x', side: -1 },
  U: { axis: 'y', side: 1 },
  D: { axis: 'y', side: -1 },
  F: { axis: 'z', side: 1 },
  B: { axis: 'z', side: -1 },
};

/** La couche qui tourne, et l'angle direct autour de l'axe (convention de Three.js). */
export function layerOf(move: Move): { axis: Axis; side: 1 | -1; radians: number } {
  const { axis, side } = LAYERS[move[0] as Face];
  const quarters = move.endsWith("'") ? -1 : move.endsWith('2') ? 2 : 1;
  return { axis, side, radians: (-side * quarters * Math.PI) / 2 };
}

const RADIUS = 1.72;
const HALF_WIDTH = 0.2;
const HALF_HEAD = 0.42;
const HEAD = 0.42; // longueur de la pointe, en radians
const SEGMENTS = 18;

/** Portion d'arc visible depuis la droite, en angle direct depuis le devant (x, y) ou le dessus (z). */
function arc(axis: Axis, direct: boolean, angle: Angle): [number, number] {
  if (axis === 'x') return direct ? [-1.25, 0.5] : [0.5, -1.25];
  if (axis === 'y') {
    const [near, far] = angle === 'right' ? [-0.55, 1.35] : [-1.35, 0.55];
    return direct ? [near, far] : [far, near];
  }
  if (angle === 'right') return direct ? [-1.5, 0.1] : [0.55, -1.25];
  return direct ? [-0.55, 1.25] : [1.5, -0.1];
}

/** Un ruban fléché posé sur la couche qui tourne. grow l'épaissit, pour dessiner son contour. */
export function arrowRibbon(move: Move, angle: Angle = 'right', grow = 0): { points: Vec3[]; triangles: number[]; spine: Vec3[] } {
  const { axis, side, radians } = layerOf(move);
  const [start, stop] = arc(axis, radians > 0, angle);
  const way = Math.sign(stop - start);
  const neck = stop - way * HEAD;
  const at = (a: number, across: number): Vec3 => {
    const [c, s] = [Math.cos(a) * RADIUS, Math.sin(a) * RADIUS];
    const level = side + across;
    if (axis === 'x') return [level, -s, c];
    if (axis === 'y') return [s, level, c];
    return [-s, c, level];
  };
  const points: Vec3[] = [];
  const spine: Vec3[] = [];
  const triangles: number[] = [];
  const from = start - (way * grow) / RADIUS;
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = from + ((neck - from) * i) / SEGMENTS;
    spine.push(at(a, 0));
    points.push(at(a, HALF_WIDTH + grow), at(a, -HALF_WIDTH - grow));
    if (i > 0) triangles.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const base = neck - (way * grow) / RADIUS;
  const head = points.length;
  points.push(at(base, HALF_HEAD + grow * 1.8), at(stop + (way * grow * 1.6) / RADIUS, 0), at(base, -HALF_HEAD - grow * 1.8));
  triangles.push(head, head + 1, head + 2);
  spine.push(at(stop, 0));
  return { points, triangles, spine };
}
