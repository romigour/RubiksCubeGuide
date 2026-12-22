import type { Guide } from '../content/types';
import { CubeDrawing } from '../draw/CubeDrawing';
import { SOLVED } from '../engine/cube';
import type { AppState } from '../flow/flow';
import { type Dispatch, Title } from './Frame';

interface Props {
  guides: readonly Guide[];
  guide: Guide;
  state: AppState;
  dispatch: Dispatch;
}

export function Home({ guides, guide, state, dispatch }: Props) {
  const { resume } = state;
  return (
    <div class="ground ground-yellow">
      <main class="column page home">
        <div class="hero">
          <CubeDrawing cube={SOLVED} look="right" label="Un cube fini" />
        </div>
        <Title>Finis ton Rubik’s Cube</Title>
        {guides.length > 1 && (
          <div class="levels" role="group" aria-label="Niveau">
            {guides.map(({ id, title }) => (
              <button key={id} type="button" aria-pressed={id === guide.id} onClick={() => dispatch({ t: 'level', id })}>
                {title}
              </button>
            ))}
          </div>
        )}
        <p>{guide.summary}</p>
        <div class="stack">
          {resume && 'step' in resume ? (
            <button type="button" class="main" onClick={() => dispatch({ t: 'resume' })}>
              Reprendre à l’étape {resume.step + 1}
            </button>
          ) : (
            <button type="button" class="main" onClick={() => dispatch({ t: 'start' })}>
              Commencer
            </button>
          )}
          <button type="button" class="second" onClick={() => dispatch({ t: 'lost' })}>
            J’ai déjà commencé mon cube
          </button>
        </div>
        <h2>Les {guide.steps.length} étapes</h2>
        <ol class="steps">
          {guide.steps.map((step, i) => {
            const { goal } = step.parts.at(-1)!;
            return (
              <li key={step.title}>
                <button type="button" onClick={() => dispatch({ t: 'goTo', step: i, part: 0 })}>
                  <CubeDrawing cube={goal.state} look={goal.look} label="" />
                  <span>{i + 1}.</span>
                  <b>{step.title}</b>
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" class="link" onClick={() => dispatch({ t: 'intro' })}>
          Revoir les bases
        </button>
      </main>
    </div>
  );
}
