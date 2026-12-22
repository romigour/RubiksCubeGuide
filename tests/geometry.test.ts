import { arrowRibbon, layerOf } from '../src/cube3d/geometry';
import { FACELETS, type Move, SOLVED, type Vec3, applyMoves } from '../src/engine/cube';

const MOVES = ['U', 'R', 'F', 'D', 'L', 'M', 'r', 'l'].flatMap((f) => [f, `${f}'`, `${f}2`]) as Move[];
const AXIS = { x: 0, y: 1, z: 2 } as const;

/** Rotation directe autour d'un axe, comme le fait Three.js. */
function rotate(v: Vec3, axis: 'x' | 'y' | 'z', a: number): Vec3 {
  const [x, y, z] = v;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const out = {
    x: [x, y * c - z * s, y * s + z * c],
    y: [x * c + z * s, y, z * c - x * s],
    z: [x * c - y * s, x * s + y * c, z],
  }[axis];
  return out.map((n) => Math.round(n * 1e6) / 1e6 + 0) as unknown as Vec3;
}

test.each(MOVES)('la rotation 3D de %s dit la même chose que le moteur', (move) => {
  const { axis, slices, radians } = layerOf(move);
  // un cube où chaque case est unique, pour suivre chacune
  const ids = SOLVED.map((_, i) => String(i)) as unknown as typeof SOLVED;
  const expected = applyMoves(ids, [move]);
  FACELETS.forEach((f, i) => {
    const turns = slices.includes(f.pos[AXIS[axis]]);
    const pos = turns ? rotate(f.pos, axis, radians) : f.pos;
    const normal = turns ? rotate(f.normal, axis, radians) : f.normal;
    const to = FACELETS.findIndex((g) => g.pos.join() === pos.join() && g.normal.join() === normal.join());
    expect(expected[to]).toBe(String(i));
  });
});

test.each(MOVES)('la flèche de %s va dans le sens du mouvement, sur la couche qui tourne', (move) => {
  const { axis, slices, radians } = layerOf(move);
  const { spine } = arrowRibbon(move);
  const [first, last] = [spine[0]!, spine.at(-1)!];
  const step = rotate(first, axis, Math.sign(radians) * 0.05);
  const distance = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]!));
  expect(distance(step, spine[1]!)).toBeLessThan(distance(first, spine[1]!) + 0.001);
  expect(distance(step, last)).toBeLessThan(distance(first, last));
  const middle = slices.reduce((sum, s) => sum + s, 0) / slices.length;
  for (const point of spine) expect(point[AXIS[axis]]).toBeCloseTo(middle);
});

test('la flèche est un ruban fermé : chaque triangle cite des points existants', () => {
  const { points, triangles } = arrowRibbon('R');
  expect(triangles.length % 3).toBe(0);
  expect(Math.max(...triangles)).toBeLessThan(points.length);
});

test('la flèche de deux colonnes est plus large que celle d’une seule', () => {
  const width = (move: Move) => {
    const xs = arrowRibbon(move).points.map((p) => p[0]);
    return Math.max(...xs) - Math.min(...xs);
  };
  expect(width('r')).toBeGreaterThan(width('R') * 1.5);
  expect(width('M')).toBeCloseTo(width('R'));
});
