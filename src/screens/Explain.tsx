// Les écrans qui expliquent : le but, la prise en main, la préparation, le placement, la vérification.
import type { Case, Guide, Look, Part, Picture } from '../content/types';
import { CubeDrawing } from '../draw/CubeDrawing';
import { cornerState } from '../flow/cubeFor';
import { type Spot, partOf } from '../flow/flow';
import { type Dispatch, Frame, Main, Title } from './Frame';

export const stepTitle = (guide: Guide, spot: Spot) => `Étape ${spot.step + 1} sur ${guide.steps.length}`;

/** Un cas dont la formule se regarde de gauche se dessine aussi vu de gauche. */
export const lookOf = (part: Part, c: Case): Look =>
  c.look ?? (part.look === 'right' && c.formula?.angle === 'left' ? 'left' : part.look);

interface Sheet {
  title: string;
  text: readonly string[];
  notes?: readonly string[];
  picture: Picture;
  button: string;
}

function sheetFor(part: Part, view: Props['view']): Sheet {
  switch (view.v) {
    case 'goal':
      return { title: part.title, text: part.goal.text, picture: part.goal, button: 'C’est parti' };
    case 'prepare':
      return { title: 'Prépare ton cube', text: part.prepare!.text, picture: part.prepare!, button: 'C’est fait' };
    case 'grip':
      return {
        title: 'Prends ton cube en main',
        text: part.corners!.grip,
        notes: part.corners!.warnings.grip,
        picture: { state: cornerState(part, []), look: 'right' },
        button: 'Je le tiens bien',
      };
    case 'place': {
      const c = part.cases.find((one) => one.id === view.caseId)!;
      return { title: 'Place ton cube', text: c.place!, picture: { state: c.state, look: lookOf(part, c) }, button: 'C’est prêt' };
    }
    case 'check':
      return { title: 'Vérifie', text: [part.check.text], picture: part.check, button: 'C’est bon' };
  }
}

interface Props {
  guide: Guide;
  view: (Spot & { v: 'goal' | 'grip' | 'prepare' | 'check' }) | (Spot & { v: 'place'; caseId: string });
  dispatch: Dispatch;
}

export function Explain({ guide, view, dispatch }: Props) {
  const part = partOf(guide, view);
  const { title, text, notes = [], picture, button } = sheetFor(part, view);
  return (
    <Frame ground={part.ground} title={stepTitle(guide, view)} dispatch={dispatch}>
      <div class={picture.look === 'topBand' ? 'scene sheet' : 'scene'}>
        <CubeDrawing cube={picture.state} look={picture.look} label="Le cube attendu" />
      </div>
      <main class="panel">
        <Title>{title}</Title>
        {text.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {notes.length > 0 && (
          <ul class="notes">
            {notes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        <div class="actions">
          {view.v === 'check' && (
            <button type="button" class="second" onClick={() => dispatch({ t: 'no' })}>
              Pas tout à fait
            </button>
          )}
          {view.v === 'prepare' && part.prepare!.search && (
            <button type="button" class="second" onClick={() => dispatch({ t: 'next' })}>
              Je n’en trouve pas
            </button>
          )}
          <Main label={button} onClick={() => dispatch({ t: 'next' })} />
        </div>
      </main>
    </Frame>
  );
}
