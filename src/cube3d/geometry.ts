// La géométrie d'un mouvement : quelle couche tourne, de combien, et la flèche qui le montre.
import type { Layer, Move, Vec3 } from '../engine/cube';

export type Axis = 'x' | 'y' | 'z';
export type Angle = 'right' | 'left';

/** slices : les tranches qui tournent. way : le côté depuis lequel le quart de tour va dans le sens d'une montre. */
const LAYERS: Record<Layer, { axis: Axis; way: 1 | -1; slices: readonly number[] }> = {
  R: { axis: 'x', way: 1, slices: [1] },
  L: { axis: 'x', way: -1, slices: [-1] },
  M: { axis: 'x', way: -1, slices: [0] },
  r: { axis: 'x', way: 1, slices: [0, 1] },
  l: { axis: 'x', way: -1, slices: [-1, 0] },
  U: { axis: 'y', way: 1, slices: [1] },
  D: { axis: 'y', way: -1, slices: [-1] },
  F: { axis: 'z', way: 1, slices: [1] },
  B: { axis: 'z', way: -1, slices: [-1] },
};

/** Ce qui tourne, et l'angle direct autour de l'axe (convention de Three.js). */
export function layerOf(move: Move): { axis: Axis; slices: readonly number[]; radians: number } {
  const { axis, way, slices } = LAYERS[move[0] as Layer];
  const quarters = move.endsWith("'") ? -1 : move.endsWith('2') ? 2 : 1;
  return { axis, slices, radians: (-way * quarters * Math.PI) / 2 };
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
  const { axis, slices, radians } = layerOf(move);
  const center = slices.reduce((sum, s) => sum + s, 0) / slices.length;
  const wide = slices.length > 1 ? 1.8 : 1;
  const [start, stop] = arc(axis, radians > 0, angle);
  const way = Math.sign(stop - start);
  const neck = stop - way * HEAD;
  const at = (a: number, across: number): Vec3 => {
    const [c, s] = [Math.cos(a) * RADIUS, Math.sin(a) * RADIUS];
    const level = center + across;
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
    points.push(at(a, HALF_WIDTH * wide + grow), at(a, -HALF_WIDTH * wide - grow));
    if (i > 0) triangles.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const base = neck - (way * grow) / RADIUS;
  const head = points.length;
  const half = HALF_HEAD * wide + grow * 1.8;
  points.push(at(base, half), at(stop + (way * grow * 1.6) / RADIUS, 0), at(base, -half));
  triangles.push(head, head + 1, head + 2);
  spine.push(at(stop, 0));
  return { points, triangles, spine };
}
