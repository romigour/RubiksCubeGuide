// Un mouvement à la fois : le cube animé, la formule en pictogrammes, une phrase, un gros bouton.
import { useState } from 'preact/hooks';
import { lower, sentence } from '../content/phrases';
import type { Guide } from '../content/types';
import { CubeStage } from '../cube3d/CubeStage';
import { FormulaStrip } from '../draw/Picto';
import { type Move, applyMoves, invert } from '../engine/cube';
import { cubeFor } from '../flow/cubeFor';
import { CORNERS, type MoveView, caseOf, movesOf, partOf } from '../flow/flow';
import { type Dispatch, Frame, LastMove, Main, Title } from './Frame';

/** Le dernier mouvement que l'élève a joué avant cet écran, s'il y en a un dans cette formule. */
function lastDone(guide: Guide, view: MoveView): Move | undefined {
  if (view.index > 0) return movesOf(guide, view)[view.index - 1];
  const formula = caseOf(guide, view).formula?.moves;
  if (formula && (view.rep > 0 || view.topTurn)) return formula.at(-1);
  return view.turns.length > 1 ? 'U' : undefined; // étape 7 : le quart de tour qui a amené ce coin
}

/** Ce qui s'affiche au-dessus et à droite des pictogrammes. */
function headings(guide: Guide, view: MoveView, total: number): { bar: string; name: string; count: string } {
  const part = partOf(guide, view);
  const { label, times } = caseOf(guide, view);
  // sous plusieurs questions, le nom d'une carte ne se comprend qu'avec les réponses d'avant
  const bar = part.corners ? `Coin ${view.turns.length} sur ${CORNERS}` : part.entries ? part.title : label;
  if (view.v === 'undo')
    return { bar: 'On revient en arrière', name: 'À défaire', count: total > 1 ? `encore ${total}` : 'le dernier' };
  if (view.topTurn)
    return { bar, name: view.turns.length < CORNERS ? 'On amène le coin suivant' : 'Le dernier quart de tour', count: '' };
  if (total === 1) return { bar, name: 'Un seul mouvement', count: '' };
  return { bar, name: times > 1 ? `La formule, fois ${view.rep + 1} sur ${times}` : 'La formule', count: `${view.index + 1} sur ${total}` };
}

interface Props {
  guide: Guide;
  view: MoveView;
  justResumed: boolean;
  dispatch: Dispatch;
  /** Protège des doubles appuis un bouton qui laisse sa place à « C'est fait ! ». */
  once: (run: () => void) => void;
}

export function MoveScreen({ guide, view, justResumed, dispatch, once }: Props) {
  const [replay, setReplay] = useState(0);
  // un pictogramme touché ne vaut que pour l'écran où il l'a été
  const [peek, setPeek] = useState<{ view: MoveView; rank: number } | null>(null);

  const part = partOf(guide, view);
  const { formula } = caseOf(guide, view);
  const undoing = view.v === 'undo';
  // en marche arrière, la bande montre ce qu'il reste à défaire, dans le sens où il faut le jouer
  const moves = undoing ? invert(movesOf(guide, view).slice(0, view.index)) : movesOf(guide, view);
  const now = undoing ? 0 : view.index;
  const start = undoing ? cubeFor(guide, view).cube : cubeFor(guide, { ...view, index: 0 }).cube;

  const rank = peek?.view === view ? peek.rank : now;
  const peeking = rank !== now;
  const move = moves[rank]!;
  const text = sentence(move);
  const { bar, name, count } = headings(guide, view, moves.length);
  const last = lastDone(guide, view);
  const centersMove = /[Mrl]/.test(move);
  const warning = part.corners?.warnings[view.topTurn ? 'topTurn' : 'formula'];

  const show = (to: number) => (to === rank ? setReplay((n) => n + 1) : setPeek({ view, rank: to }));

  return (
    <Frame ground={part.ground} title={bar} dispatch={dispatch}>
      <CubeStage
        cube={applyMoves(start, moves.slice(0, rank))}
        move={move}
        angle={formula?.angle ?? 'right'}
        replay={replay}
        label={`Le cube animé : ${lower(text)}`}
      />
      <main class="panel">
        <div class="strip-head">
          <p>{name}</p>
          <p>{count}</p>
        </div>
        <FormulaStrip moves={moves} now={now} shown={rank} onShow={show} />
        <Title>{text}</Title>
        {justResumed && !undoing && last && <LastMove move={last} />}
        {warning && <p class="tip warning">{warning}</p>}
        {!justResumed && centersMove && <p class="tip extra">Les centres bougent aussi, c’est normal.</p>}
        {!justResumed && !undoing && !view.topTurn && moves.length <= 6 && formula?.tip && <p class="tip extra">{formula.tip}</p>}
        <div class="actions">
          <button type="button" class="round soft" aria-label="Revoir le mouvement" onClick={() => setReplay((n) => n + 1)}>
            <svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
              <path d="M5 5 V10 H10" />
              <path d="M5.6 9.6 A7.5 7.5 0 1 1 4.6 13.5" />
            </svg>
          </button>
          {peeking ? (
            <Main label="Revenir au mouvement en cours" onClick={() => once(() => setPeek(null))} />
          ) : (
            <Main label="C’est fait !" onClick={() => dispatch({ t: 'next' })} />
          )}
        </div>
      </main>
    </Frame>
  );
}
