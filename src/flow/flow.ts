// Le parcours entre les écrans, sous forme de fonction pure : un état, une action, un nouvel état.
import type { Case, CornerTurn, Guide, Part } from '../content/types';
import type { Move } from '../engine/cube';

export interface Spot {
  step: number;
  part: number;
}

export type MoveView = Spot & {
  /** undo : on défait les mouvements déjà joués de la répétition en cours. */
  v: 'move' | 'undo';
  caseId: string;
  rep: number;
  /** Nombre de mouvements déjà joués dans cette répétition. */
  index: number;
  /** Étape 7 : le jaune de chaque coin déjà regardé. */
  turns: readonly CornerTurn[];
  /** Étape 7 : le quart de tour du dessus qui amène le coin suivant. */
  topTurn: boolean;
};

export type View =
  | { v: 'home' }
  | { v: 'intro'; page: number }
  | (Spot & { v: 'goal' | 'grip' | 'prepare' | 'check' })
  | (Spot & { v: 'cases'; turns: readonly CornerTurn[] })
  | (Spot & { v: 'place'; caseId: string })
  | MoveView
  | { v: 'lost' | 'none'; from: View }
  | { v: 'broken'; again: boolean }
  | { v: 'finished' };

export interface AppState {
  view: View;
  /** Dernier écran de travail, pour reprendre exactement là. */
  resume: View | null;
  justResumed: boolean;
  introSeen: boolean;
  brokenOnce: boolean;
}

export type Action =
  | {
      t:
        | 'start'
        | 'resume'
        | 'next'
        | 'no'
        | 'lost'
        | 'none'
        | 'keepGoing'
        | 'undo'
        | 'restart'
        | 'notFinished'
        | 'home'
        | 'intro'
        | 'skip'
        | 'back';
    }
  | { t: 'pick'; id: string }
  | { t: 'goTo'; step: number | 'finished'; part: number };

export const INTRO_PAGES = 3;
export const CORNERS = 4;

export const initial: AppState = {
  view: { v: 'home' },
  resume: null,
  justResumed: false,
  introSeen: false,
  brokenOnce: false,
};

const FIRST_GOAL: View = { v: 'goal', step: 0, part: 0 };

export const partOf = (guide: Guide, spot: Spot): Part => guide.steps[spot.step]!.parts[spot.part]!;
export const caseOf = (guide: Guide, view: Spot & { caseId: string }): Case =>
  partOf(guide, view).cases.find((c) => c.id === view.caseId)!;

/** La formule affichée par un écran de mouvement. */
export function movesOf(guide: Guide, view: MoveView): readonly Move[] {
  return view.topTurn ? ['U'] : caseOf(guide, view).formula!.moves;
}

/** Vrai quand on peut proposer de revenir au début de la formule. */
export function canUndo(view: View): boolean {
  return view.v === 'lost' && (view.from.v === 'move' || view.from.v === 'undo') && view.from.index > 0;
}

export const canGoBack = (state: AppState): boolean => state.view.v !== 'home';

/** Vrai sur les écrans où l'on travaille son cube, ceux que l'on peut reprendre. */
export const isWork = (view: View): boolean => 'step' in view;
const spotOf = ({ step, part }: Spot): Spot => ({ step, part });

/** Ce qui précède le choix d'un cas : la préparation si la partie en a une. */
const lookAgain = (guide: Guide, spot: Spot): View =>
  partOf(guide, spot).prepare
    ? { v: 'prepare', ...spotOf(spot) }
    : { v: 'cases', ...spotOf(spot), turns: [] };

const firstMove = (spot: Spot, caseId: string, turns: readonly CornerTurn[] = [], topTurn = false): MoveView => ({
  v: 'move',
  ...spotOf(spot),
  caseId,
  rep: 0,
  index: 0,
  turns,
  topTurn,
});

function nextMove(guide: Guide, view: MoveView): View {
  if (view.v === 'undo') return view.index > 1 ? { ...view, index: view.index - 1 } : { ...view, v: 'move', index: 0 };
  if (view.index + 1 < movesOf(guide, view).length) return { ...view, index: view.index + 1 };
  if (view.topTurn)
    return view.turns.length >= CORNERS ? { v: 'finished' } : { v: 'cases', ...spotOf(view), turns: view.turns };
  if (view.rep + 1 < caseOf(guide, view).times) return { ...view, rep: view.rep + 1, index: 0 };
  return partOf(guide, view).corners ? firstMove(view, view.caseId, view.turns, true) : lookAgain(guide, view);
}

function next(guide: Guide, view: View): View {
  switch (view.v) {
    case 'goal':
      return partOf(guide, view).corners ? { v: 'grip', ...spotOf(view) } : lookAgain(guide, view);
    case 'grip':
    case 'prepare':
      return { v: 'cases', ...spotOf(view), turns: [] };
    case 'place':
      return firstMove(view, view.caseId);
    case 'move':
    case 'undo':
      return nextMove(guide, view);
    case 'check':
      return view.part + 1 < guide.steps[view.step]!.parts.length
        ? { v: 'goal', step: view.step, part: view.part + 1 }
        : { v: 'goal', step: view.step + 1, part: 0 };
    case 'broken':
      return FIRST_GOAL;
    default:
      return view;
  }
}

function pick(guide: Guide, view: View, id: string): View {
  if (view.v !== 'cases') return view;
  const part = partOf(guide, view);
  const chosen = part.cases.find((c) => c.id === id);
  if (!chosen) return view;
  if (part.corners) return firstMove(view, id, [...view.turns, id as CornerTurn], chosen.times === 0);
  if (chosen.done) return { v: 'check', ...spotOf(view) };
  return chosen.place ? { v: 'place', ...spotOf(view), caseId: id } : firstMove(view, id);
}

/** L'écran d'avant. Un mouvement commencé ne se quitte pas : le vrai cube n'a pas reculé, lui. */
function back(guide: Guide, view: View): View {
  switch (view.v) {
    case 'home':
      return view;
    case 'intro':
      return view.page > 0 ? { v: 'intro', page: view.page - 1 } : { v: 'home' };
    case 'goal':
    case 'finished':
      return { v: 'home' };
    case 'grip':
    case 'prepare':
      return { v: 'goal', ...spotOf(view) };
    case 'cases':
      if (view.turns.length > 0) return { v: 'lost', from: view };
      return { v: partOf(guide, view).corners ? 'grip' : partOf(guide, view).prepare ? 'prepare' : 'goal', ...spotOf(view) };
    case 'place':
    case 'check':
      return { v: 'cases', ...spotOf(view), turns: [] };
    case 'move':
      // coin déjà bon : rien n'a encore bougé, un appui par erreur doit pouvoir se rattraper
      if (view.topTurn && caseOf(guide, view).times === 0)
        return { v: 'cases', ...spotOf(view), turns: view.turns.slice(0, -1) };
      if (view.index > 0 || view.rep > 0 || view.topTurn) return { v: 'lost', from: view };
      return caseOf(guide, view).place
        ? { v: 'place', ...spotOf(view), caseId: view.caseId }
        : { v: 'cases', ...spotOf(view), turns: view.turns.slice(0, -1) };
    case 'undo':
      return { v: 'lost', from: view };
    case 'lost':
    case 'none':
      return view.from;
    case 'broken':
      return { v: 'finished' };
  }
}

/** La première fois, l'introduction mène au guide ; relue plus tard, elle ramène à l'accueil. */
const afterIntro = (state: AppState): View => (state.introSeen || state.resume ? { v: 'home' } : FIRST_GOAL);

const withoutOverlay = (view: View): View => (view.v === 'lost' || view.v === 'none' ? view.from : view);

function nextView(guide: Guide, state: AppState, action: Action): View {
  const { view } = state;
  switch (action.t) {
    case 'start':
      return state.introSeen ? FIRST_GOAL : { v: 'intro', page: 0 };
    case 'intro':
      return { v: 'intro', page: 0 };
    case 'resume':
      return state.resume ?? view;
    case 'next':
      if (view.v !== 'intro') return next(guide, view);
      return view.page + 1 < INTRO_PAGES ? { v: 'intro', page: view.page + 1 } : afterIntro(state);
    case 'skip':
      return view.v === 'intro' ? afterIntro(state) : view;
    case 'pick':
      return pick(guide, view, action.id);
    case 'no':
      return view.v === 'check' ? lookAgain(guide, view) : view;
    case 'lost':
      return { v: 'lost', from: withoutOverlay(view) };
    case 'none':
      return view.v === 'cases' ? { v: 'none', from: view } : view;
    case 'keepGoing':
      return withoutOverlay(view);
    case 'undo':
      return canUndo(view) && view.v === 'lost' ? { ...(view.from as MoveView), v: 'undo' } : view;
    case 'goTo':
      return action.step === 'finished' ? { v: 'finished' } : { v: 'goal', step: action.step, part: action.part };
    case 'restart':
      return FIRST_GOAL;
    case 'notFinished':
      return { v: 'broken', again: state.brokenOnce };
    case 'home':
      return { v: 'home' };
    case 'back':
      return back(guide, view);
  }
}

export function reduce(guide: Guide, state: AppState, action: Action): AppState {
  const view = nextView(guide, state, action);
  const { resume } = state;
  // Arriver sur le but d'une étape, c'est d'abord regarder : la position en cours reste reprenable. Au milieu d'une
  // formule elle est irremplaçable, elle ne cède la place que si l'élève avance ou recommence.
  const advancing = action.t === 'next' || action.t === 'restart';
  const looking = view.v === 'goal' && resume !== null && !advancing;
  return {
    view,
    resume: isWork(view) && !looking ? view : view.v === 'finished' && advancing ? null : resume,
    justResumed: action.t === 'resume' && isWork(view),
    introSeen: state.introSeen || (state.view.v === 'intro' && view.v !== 'intro' && action.t !== 'back'),
    // compte un essai complet de plus, pas un simple passage sur l'écran « pas fini »
    brokenOnce:
      action.t === 'restart' || action.t === 'start'
        ? false
        : state.brokenOnce || (state.view.v === 'broken' && action.t === 'next'),
  };
}
