import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Guide } from './content/types';
import { useBackButton } from './device/backButton';
import { useWakeLock } from './device/wakeLock';
import { type Action, type AppState, canGoBack, initial, reduce } from './flow/flow';
import { Cases } from './screens/Cases';
import { Explain } from './screens/Explain';
import { Broken, Finished } from './screens/Finished';
import type { Dispatch } from './screens/Frame';
import { Home } from './screens/Home';
import { Intro } from './screens/Intro';
import { Lost, NoneOfThese } from './screens/Lost';
import { MoveScreen } from './screens/MoveScreen';

/** Deux appuis plus rapprochés que ça n'en font qu'un : sinon un mouvement sauterait sans que l'élève le voie. */
const DOUBLE_TAP = 350;

/** Les écrans où le téléphone peut s'éteindre : on n'y a pas les mains prises. */
const RESTING = ['home', 'intro', 'finished'];

interface ScreenProps {
  guides: readonly Guide[];
  guide: Guide;
  state: AppState;
  dispatch: Dispatch;
  once: (run: () => void) => void;
}

function Screen({ guides, guide, state, dispatch, once }: ScreenProps) {
  const { view } = state;
  switch (view.v) {
    case 'home':
      return <Home guides={guides} guide={guide} state={state} dispatch={dispatch} />;
    case 'intro':
      return <Intro page={view.page} gestures={guide.gestures} dispatch={dispatch} />;
    case 'goal':
    case 'grip':
    case 'prepare':
    case 'place':
    case 'check':
      return <Explain guide={guide} view={view} dispatch={dispatch} />;
    case 'cases':
      return <Cases guide={guide} view={view} justResumed={state.justResumed} dispatch={dispatch} />;
    case 'move':
    case 'undo':
      return <MoveScreen guide={guide} view={view} justResumed={state.justResumed} dispatch={dispatch} once={once} />;
    case 'lost':
      return <Lost guide={guide} view={view} dispatch={dispatch} />;
    case 'none':
      return <NoneOfThese guide={guide} view={view} dispatch={dispatch} />;
    case 'broken':
      return <Broken text={view.again ? guide.broken.again : guide.broken.first} again={view.again} dispatch={dispatch} />;
    case 'finished':
      return <Finished dispatch={dispatch} />;
  }
}

interface Props {
  guides: readonly Guide[];
  initialState?: AppState;
  onState?: (state: AppState) => void;
}

export function App({ guides, initialState = initial, onState }: Props) {
  const [state, setState] = useState(initialState);
  const guideOf = (s: AppState) => guides.find((g) => g.id === s.level) ?? guides[0]!;
  const lastTap = useRef(-Infinity);
  const root = useRef<HTMLDivElement>(null);
  const arrived = useRef(false);

  const once = useCallback((run: () => void) => {
    const now = performance.now();
    if (now - lastTap.current < DOUBLE_TAP) return;
    lastTap.current = now;
    run();
  }, []);
  const dispatch = useCallback((action: Action) => once(() => setState((s) => reduce(guideOf(s), s, action))), [guides]);

  useEffect(() => onState?.(state), [state]);
  useBackButton(canGoBack(state), () => dispatch({ t: 'back' }));
  useWakeLock(!RESTING.includes(state.view.v));
  useEffect(() => {
    if (arrived.current) {
      window.scrollTo(0, 0);
      root.current?.querySelector('h1')?.focus({ preventScroll: true });
    }
    arrived.current = true;
  }, [state.view]);

  return (
    <div ref={root}>
      <Screen guides={guides} guide={guideOf(state)} state={state} dispatch={dispatch} once={once} />
    </div>
  );
}
