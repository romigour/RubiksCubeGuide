import type { Guide } from '../content/types';
import { CubeDrawing } from '../draw/CubeDrawing';
import { type View, canUndo, isWork, partOf } from '../flow/flow';
import { type Dispatch, Frame, Title } from './Frame';

interface Props {
  guide: Guide;
  view: { v: 'lost' | 'none'; from: View };
  dispatch: Dispatch;
}

export function Lost({ guide, view, dispatch }: Props) {
  const { from } = view;
  const moving = from.v === 'move' || from.v === 'undo';
  const started = moving || (from.v === 'cases' && from.turns.length > 0);
  return (
    <Frame ground="white" title="Perdu ?" dispatch={dispatch} right={null}>
      <main class="page">
        <Title>{isWork(from) ? 'Pas de panique' : 'Où en est ton cube ?'}</Title>
        {isWork(from) && (
          <div class="stack">
            <button type="button" class="main" onClick={() => dispatch({ t: 'keepGoing' })}>
              Reprendre où j’en étais
            </button>
            {canUndo(view) && (
              <button type="button" class="second" onClick={() => dispatch({ t: 'undo' })}>
                Revenir au début de la formule
              </button>
            )}
            <button type="button" class="link" onClick={() => dispatch({ t: 'home' })}>
              Aller à l’accueil
            </button>
          </div>
        )}
        <h2>Jusqu’où ton cube est-il fait ?</h2>
        {started && (
          <p>
            Au milieu d’une formule, un cube a toujours l’air défait. Si tu ne sais plus du tout où tu en es, il faut souvent
            reprendre à l’étape 1.
          </p>
        )}
        <p>Touche le dernier dessin qui ressemble à ton cube, jaune en haut.</p>
        <div class="cards three">
          {guide.landmarks.map((l) => (
            <button key={l.id} type="button" class="card" onClick={() => dispatch({ t: 'goTo', step: l.step, part: l.part })}>
              <CubeDrawing cube={l.picture.state} look={l.picture.look} label="" />
              <b>{l.label}</b>
            </button>
          ))}
        </div>
      </main>
    </Frame>
  );
}

/** « Aucun de ces dessins » : des conseils, puis le signe d'un cube mal remonté s'il y en a un. */
export function NoneOfThese({ guide, view, dispatch }: Props) {
  if (!('step' in view.from)) return null;
  const part = partOf(guide, view.from);
  const advice = [
    'Le centre jaune doit être en haut.',
    ...(part.free.includes('pivot') ? ['Fais pivoter ton cube comme une toupie, et compare à chaque fois.'] : []),
    ...(part.free.includes('top') ? ['Essaie aussi de tourner le dessus.'] : []),
    ...(part.corners ? ['Regarde seulement le coin devant, à droite : il a toujours une case jaune.'] : []),
    'Tes couleurs de côté peuvent être différentes de celles du dessin.',
  ];
  return (
    <Frame ground={part.ground} title={part.title} dispatch={dispatch}>
      <main class="page">
        <Title>Rien ne ressemble ?</Title>
        <ul class="advice">
          {advice.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {part.impossible && (
          <section class="box">
            <h2>Un cube mal remonté ?</h2>
            <p>{part.impossible}</p>
            <p>Dans ce cas, aucune méthode ne peut le finir : il faut le démonter et le remonter fini.</p>
          </section>
        )}
        <div class="stack">
          <button type="button" class="main" onClick={() => dispatch({ t: 'keepGoing' })}>
            Je regarde encore
          </button>
          {view.from.v === 'cases' && view.from.path && (
            <button type="button" class="second" onClick={() => dispatch({ t: 'up' })}>
              Revoir ma réponse d’avant
            </button>
          )}
        </div>
      </main>
    </Frame>
  );
}
