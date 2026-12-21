import { CubeDrawing } from '../draw/CubeDrawing';
import { SOLVED } from '../engine/cube';
import { type Dispatch, Frame, Main, Title } from './Frame';

export function Finished({ dispatch }: { dispatch: Dispatch }) {
  return (
    <Frame ground="yellow" title="C’est fini" dispatch={dispatch} right={null}>
      <div class="scene">
        <CubeDrawing cube={SOLVED} look="right" label="Un cube fini" />
      </div>
      <main class="panel">
        <Title>Bravo !</Title>
        <p>Ton cube est fini. Mélange-le et recommence : à force, tu n’auras plus besoin du téléphone.</p>
        <div class="stack">
          <Main label="Recommencer avec un nouveau mélange" onClick={() => dispatch({ t: 'restart' })} />
          <button type="button" class="second" onClick={() => dispatch({ t: 'notFinished' })}>
            Mon cube n’est pas fini
          </button>
        </div>
      </main>
    </Frame>
  );
}

/** Cube non fini : la cause fréquente d'abord, le cube mal remonté seulement si ça se reproduit. */
export function Broken({ again, dispatch }: { again: boolean; dispatch: Dispatch }) {
  const text = again
    ? [
        'Si le cube n’a pas pivoté cette fois, il a sans doute été remonté à l’envers un jour. Aucune méthode ne peut alors le finir.',
        'Démonte-le, remonte-le fini, puis mélange-le.',
      ]
    : [
        'Le plus souvent, le cube a pivoté dans la main pendant la dernière étape. Ça arrive à tout le monde.',
        'On reprend à l’étape 1. Tu connais déjà les gestes, ça ira plus vite.',
      ];
  return (
    <Frame ground="yellow" title="Pas encore fini" dispatch={dispatch} right={null}>
      <main class="page">
        <Title>{again ? 'Encore raté ?' : 'Presque !'}</Title>
        {text.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <div class="stack">
          <Main label="Reprendre à l’étape 1" onClick={() => dispatch({ t: 'next' })} />
        </div>
      </main>
    </Frame>
  );
}
