import type { Case, Guide, Part } from '../content/types';
import { CubeDrawing } from '../draw/CubeDrawing';
import { type Cube, index } from '../engine/cube';
import { CORNERS, type Spot, partOf } from '../flow/flow';
import { lookOf, stepTitle } from './Explain';
import { type Dispatch, Frame, LastMove, Title } from './Frame';

const CORNER = [index('UFR', 'U'), index('UFR', 'F'), index('UFR', 'R')];

/** Étape 7 : seul le jaune du coin compte. Le reste du vrai cube a déjà bougé, le montrer tromperait. */
const onlyYellow = (cube: Cube): Cube =>
  cube.map((color, i) => (i % 9 === 4 || (CORNER.includes(i) && color === 'Y') ? color : 'X'));

const drawn = (part: Part, c: Case): Cube => (part.corners ? onlyYellow(c.state) : c.state);

interface Props {
  guide: Guide;
  view: Spot & { v: 'cases'; turns: readonly string[] };
  justResumed: boolean;
  dispatch: Dispatch;
}

export function Cases({ guide, view, justResumed, dispatch }: Props) {
  const part = partOf(guide, view);
  const marked = part.cases.some((c) => c.state.includes('K'));
  return (
    <Frame ground={part.ground} title={stepTitle(guide, view)} dispatch={dispatch}>
      <main class="page">
        <Title>{part.corners ? `Coin ${view.turns.length + 1} sur ${CORNERS}` : part.title}</Title>
        <p>{part.question}</p>
        {part.corners && <p class="tip warning">{part.corners.warnings.cases}</p>}
        {justResumed && view.turns.length > 0 && <LastMove move="U" />}
        <div class="cards">
          {part.cases.map((c) => (
            <button key={c.id} type="button" class="card" onClick={() => dispatch({ t: 'pick', id: c.id })}>
              <CubeDrawing cube={drawn(part, c)} look={lookOf(part, c)} label="" />
              <b>{c.label}</b>
              {c.hint && <span>{c.hint}</span>}
            </button>
          ))}
        </div>
        <div class="foot">
          <p>Les cases grises ne comptent pas.</p>
          {marked && <p>En bleu clair : la pièce dont on parle.</p>}
          <button type="button" class="link" onClick={() => dispatch({ t: 'none' })}>
            Aucun de ces dessins
          </button>
        </div>
      </main>
    </Frame>
  );
}
