// Dessins fixes d'un cube, toujours calculés depuis son état.
import type { Look } from '../content/types';
import { type Cube, FACELETS, type Face, type Vec3, index } from '../engine/cube';
import { INK, STICKER } from './colors';

interface Props {
  cube: Cube;
  look: Look;
  /** Vide si un texte voisin dit déjà la même chose. */
  label: string;
}

/* ---------- À plat, vu du dessus ---------- */

const CELL = 28;
const STEP = 31;

function Top({ cube, at = 0 }: { cube: Cube; at?: number }) {
  return (
    <>
      <rect x={at} y={at} width={100} height={100} rx={12} fill={INK} />
      {cube.slice(0, 9).map((color, i) => (
        <rect
          key={i}
          data-sticker
          x={at + 5 + (i % 3) * STEP}
          y={at + 5 + Math.floor(i / 3) * STEP}
          width={CELL}
          height={CELL}
          rx={5}
          fill={STICKER[color]}
        />
      ))}
    </>
  );
}

/** Les trois cases de côté de chaque face, dans l'ordre où on les voit du dessus. */
const SIDES: readonly { face: Face; pieces: readonly string[]; row: boolean; near: number; far: number }[] = [
  { face: 'B', pieces: ['UBL', 'UB', 'UBR'], row: true, near: 14, far: 2 },
  { face: 'L', pieces: ['UBL', 'UL', 'UFL'], row: false, near: 14, far: 2 },
  { face: 'R', pieces: ['UBR', 'UR', 'UFR'], row: false, near: 130, far: 144 },
  { face: 'F', pieces: ['UFL', 'UF', 'UFR'], row: true, near: 130, far: 144 },
];

function Sides({ cube, centers }: { cube: Cube; centers: boolean }) {
  return (
    <>
      {SIDES.map(({ face, pieces, row, near, far }) => (
        <g key={face}>
          {centers && (
            <rect
              data-center
              x={row ? 33 : far}
              y={row ? far : 33}
              width={row ? 90 : 10}
              height={row ? 10 : 90}
              rx={4}
              fill={STICKER[cube[index(face, face)]!]}
              stroke={INK}
              stroke-width={1.5}
            />
          )}
          {pieces.map((piece, i) => (
            <rect
              key={piece}
              data-sticker
              x={row ? 33 + i * STEP : near}
              y={row ? near : 33 + i * STEP}
              width={row ? CELL : 12}
              height={row ? 12 : CELL}
              rx={3}
              fill={STICKER[cube[index(piece, face)]!]}
              stroke={INK}
              stroke-width={1.5}
            />
          ))}
        </g>
      ))}
    </>
  );
}

/* ---------- En volume ---------- */

const CAMERA = 16;
const SCALE = 40;
const VIEW: Record<'right' | 'left' | 'below', { yaw: number; pitch: number; faces: readonly Face[] }> = {
  right: { yaw: -0.6, pitch: 0.5, faces: ['U', 'F', 'R'] },
  left: { yaw: 0.6, pitch: 0.5, faces: ['U', 'F', 'L'] },
  below: { yaw: -0.6, pitch: -0.5, faces: ['F', 'R', 'D'] },
};

function project([x, y, z]: Vec3, yaw: number, pitch: number): string {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = z1 * Math.cos(pitch) + y * Math.sin(pitch);
  const k = (SCALE * CAMERA) / (CAMERA - z2);
  return `${(x1 * k).toFixed(1)},${(-y2 * k).toFixed(1)}`;
}

/** Les quatre coins d'un carré posé sur une face. */
function square(center: Vec3, normal: Vec3, half: number): Vec3[] {
  const u: Vec3 = normal[0] ? [0, 1, 0] : [1, 0, 0];
  const v: Vec3 = normal[2] ? [0, 1, 0] : [0, 0, 1];
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(
    ([a, b]) => center.map((c, i) => c + (u[i]! * a + v[i]! * b) * half) as unknown as Vec3,
  );
}

function Volume({ cube, look }: { cube: Cube; look: 'right' | 'left' | 'below' }) {
  const { yaw, pitch, faces } = VIEW[look];
  const points = (corners: Vec3[]) => corners.map((c) => project(c, yaw, pitch)).join(' ');
  return (
    <>
      {faces.map((face) => {
        const normal = FACELETS.find((f) => f.face === face)!.normal;
        const center = normal.map((n) => n * 1.5) as unknown as Vec3;
        return (
          <polygon key={face} points={points(square(center, normal, 1.5))} fill={INK} stroke={INK} stroke-width={4} stroke-linejoin="round" />
        );
      })}
      {FACELETS.map(({ face, pos, normal }, i) => {
        if (!faces.includes(face)) return null;
        const center = pos.map((p, axis) => p + normal[axis]! * 0.5) as unknown as Vec3;
        const color = STICKER[cube[i]!];
        return (
          <polygon
            key={i}
            data-sticker
            points={points(square(center, normal, 0.385))}
            fill={color}
            stroke={color}
            stroke-width={3}
            stroke-linejoin="round"
          />
        );
      })}
    </>
  );
}

const BOX: Partial<Record<Look, string>> = { top: '0 0 100 100', topSides: '0 0 156 156', topBand: '12 12 132 132' };

export function CubeDrawing({ cube, look, label }: Props) {
  const box = BOX[look] ?? '-98 -98 196 196';
  return (
    <svg class="drawing" viewBox={box} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' as const })}>
      {look === 'top' ? (
        <Top cube={cube} />
      ) : look === 'topSides' || look === 'topBand' ? (
        <>
          <Sides cube={cube} centers={look === 'topSides'} />
          <Top cube={cube} at={28} />
        </>
      ) : (
        <Volume cube={cube} look={look} />
      )}
    </svg>
  );
}
