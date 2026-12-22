// La formule en petits dessins : le cube vu de face, où une flèche remplace ce qui tourne.
import { lower, sentence } from '../content/phrases';
import type { Move } from '../engine/cube';

export type Status = 'done' | 'now' | 'todo';

/** Cases cachées par la flèche, tracé de la flèche, puis de sa pointe, dans un carré de 48. */
const ARROWS: Record<string, readonly [readonly number[], string, string]> = {
  F: [[], 'M11.9 31 A14 14 0 1 1 36.1 31', 'M44.4 29.8 L35.4 33.2 L33.6 23.6'],
  R: [[2, 5, 8], 'M38.5 43 V8', 'M30.5 15 L38.5 6 L46.5 15'],
  L: [[0, 3, 6], 'M9.5 5 V40', 'M1.5 33 L9.5 42 L17.5 33'],
  U: [[0, 1, 2], 'M43 9.5 H8', 'M15 1.5 L6 9.5 L15 17.5'],
  D: [[6, 7, 8], 'M5 38.5 H40', 'M33 30.5 L42 38.5 L33 46.5'],
  M: [[1, 4, 7], 'M24 5 V40', 'M16 33 L24 42 L32 33'],
  r: [[1, 2, 4, 5, 7, 8], 'M24 43 V8 M39.5 43 V8', 'M17.5 14.5 L24 6 L30.5 14.5 M33 14.5 L39.5 6 L46 14.5'],
  l: [[0, 1, 3, 4, 6, 7], 'M8.5 5 V40 M24 5 V40', 'M2 33.5 L8.5 42 L15 33.5 M17.5 33.5 L24 42 L30.5 33.5'],
};
const MIRROR: Record<string, string> = {
  F: 'translate(48 0) scale(-1 1)',
  U: 'translate(48 0) scale(-1 1)',
  D: 'translate(48 0) scale(-1 1)',
  R: 'translate(0 48) scale(1 -1)',
  L: 'translate(0 48) scale(1 -1)',
  M: 'translate(0 48) scale(1 -1)',
  r: 'translate(0 48) scale(1 -1)',
  l: 'translate(0 48) scale(1 -1)',
};

export function Picto({ move, status }: { move: Move; status: Status }) {
  const [hidden, shaft, head] = ARROWS[move[0]!]!;
  return (
    <span class={`picto picto-${status}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) =>
          hidden.includes(i) ? null : (
            <rect key={i} class="picto-cell" x={3 + (i % 3) * 14.5} y={3 + Math.floor(i / 3) * 14.5} width={13} height={13} rx={3} />
          ),
        )}
        <g class="picto-arrow" transform={move.endsWith("'") ? MIRROR[move[0]!] : undefined}>
          <path d={shaft} />
          <path d={head} />
        </g>
      </svg>
      {move.endsWith('2') && <b class={/^[Rr]/.test(move) ? 'picto-twice on-left' : 'picto-twice'}>×2</b>}
    </span>
  );
}

interface StripProps {
  moves: readonly Move[];
  /** Rang du mouvement en cours. */
  now: number;
  /** Rang du mouvement montré, s'il n'est pas celui en cours. */
  shown?: number;
  onShow: (rank: number) => void;
}

export function FormulaStrip({ moves, now, shown = now, onShow }: StripProps) {
  return (
    <div class="strip" style={{ '--columns': String(moves.length > 8 ? 6 : moves.length > 6 ? 4 : moves.length) }}>
      {moves.map((move, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Revoir le mouvement ${i + 1} : ${lower(sentence(move))}`}
          aria-current={i === now ? 'step' : undefined}
          class={i === shown && i !== now ? 'shown' : undefined}
          onClick={() => onShow(i)}
        >
          <Picto move={move} status={i < now ? 'done' : i === now ? 'now' : 'todo'} />
        </button>
      ))}
    </div>
  );
}
