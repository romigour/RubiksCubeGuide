import type { Case, Entry, Guide, Part, Picture } from '../content/types';
import { CubeDrawing } from '../draw/CubeDrawing';
import { type Cube, index } from '../engine/cube';
import { CORNERS, type CasesView, partOf, questionAt } from '../flow/flow';
import { lookOf, stepTitle } from './Explain';
import { type Dispatch, Frame, LastMove, Title } from './Frame';

const CORNER = [index('UFR', 'U'), index('UFR', 'F'), index('UFR', 'R')];

/** Étape 7 : seul le jaune du coin compte. Le reste du vrai cube a déjà bougé, le montrer tromperait. */
const onlyYellow = (cube: Cube): Cube =>
  cube.map((color, i) => (i % 9 === 4 || (CORNER.includes(i) && color === 'Y') ? color : 'X'));

const drawn = (part: Part, c: Case): Cube => (part.corners ? onlyYellow(c.state) : (c.seen ?? c.state));

interface Card {
  id: string;
  label: string;
  hint?: string;
  picture: Picture;
}

/** Une carte montre un cas, ou une question plus précise. */
function cardOf(part: Part, entry: Entry): Card {
  if (typeof entry !== 'string') return entry;
  const c = part.cases.find((one) => one.id === entry)!;
  return { id: c.id, label: c.label, ...(c.hint ? { hint: c.hint } : {}), picture: { state: drawn(part, c), look: lookOf(part, c) } };
}

interface Props {
  guide: Guide;
  view: CasesView;
  justResumed: boolean;
  dispatch: Dispatch;
}

export function Cases({ guide, view, justResumed, dispatch }: Props) {
  const part = partOf(guide, view);
  const { question, greys = 'Les cases grises ne comptent pas.', entries, labels } = questionAt(part, view.path)!;
  const cards = entries.map((entry) => cardOf(part, entry));
  const marked = cards.some((c) => c.picture.state.includes('K'));
  return (
    <Frame ground={part.ground} title={stepTitle(guide, view)} dispatch={dispatch}>
      <main class="page">
        <Title>{part.corners ? `Coin ${view.turns.length + 1} sur ${CORNERS}` : part.title}</Title>
        {labels.length > 0 && <p class="tip">Tu as choisi {labels.map((label) => `« ${label} »`).join(', puis ')}.</p>}
        <p>{question}</p>
        {part.corners && <p class="tip warning">{part.corners.warnings.cases}</p>}
        {justResumed && view.turns.length > 0 && <LastMove move="U" />}
        <div class="cards">
          {cards.map((c) => (
            <button key={c.id} type="button" class="card" onClick={() => dispatch({ t: 'pick', id: c.id })}>
              <CubeDrawing cube={c.picture.state} look={c.picture.look} label="" />
              <b>{c.label}</b>
              {c.hint && <span>{c.hint}</span>}
            </button>
          ))}
        </div>
        <div class="foot">
          <p>{greys}</p>
          {marked && <p>En bleu clair : la pièce dont on parle.</p>}
          <button type="button" class="link" onClick={() => dispatch({ t: 'none' })}>
            Aucun de ces dessins
          </button>
        </div>
      </main>
    </Frame>
  );
}
