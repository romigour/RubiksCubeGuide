// Le parcours entre les écrans, sous forme de fonction pure : un état, une action, un nouvel état.
import type { Case, CornerTurn, Entry, Guide, Part } from '../content/types';
import type { Move } from '../engine/cube';

export interface Spot {
  step: number;
  part: number;
}

/** Les réponses déjà données, quand les cas sont rangés sous plusieurs questions. */
interface Asked {
  path?: readonly string[];
}

export type MoveView = Spot & Asked & {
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

export type CasesView = Spot & Asked & { v: 'cases'; turns: readonly CornerTurn[] };

export type View =
  | { v: 'home' }
  | { v: 'intro'; page: number }
  | (Spot & { v: 'goal' | 'grip' | 'prepare' | 'check' })
  | CasesView
  | (Spot & Asked & { v: 'place'; caseId: string })
  | MoveView
  | { v: 'lost' | 'none'; from: View }
  | { v: 'broken'; again: boolean }
  | { v: 'finished' };

/** Ce que chaque niveau garde pour lui. */
export interface Progress {
  resume: View | null;
  brokenOnce: boolean;
  /** Les bases ont été vues à ce niveau : chacun a ses gestes. */
  introSeen: boolean;
}

export interface AppState {
  /** Le niveau affiché, et ce que les autres ont gardé. */
  level: string;
  others: Readonly<Record<string, Progress>>;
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
        | 'up'
        | 'back';
    }
  | { t: 'pick' | 'level'; id: string }
  | { t: 'goTo'; step: number | 'finished'; part: number };

export const INTRO_PAGES = 3;
const GESTURES_PAGE = INTRO_PAGES - 1;
export const CORNERS = 4;

export const initial: AppState = {
  level: 'beginner',
  others: {},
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

export interface Question {
  greys?: string | undefined;
  question: string;
  entries: readonly Entry[];
  /** Les réponses données jusqu'ici. */
  labels: readonly string[];
}

/** La question posée après ces réponses, ou null si ce chemin n'existe pas. */
export function questionAt(part: Part, path: readonly string[] = []): Question | null {
  let asked: Question = { question: part.question, greys: part.greys, entries: part.entries ?? part.cases.map((c) => c.id), labels: [] };
  for (const id of path) {
    const group = asked.entries.find((e) => typeof e !== 'string' && e.id === id);
    if (!group || typeof group === 'string') return null;
    asked = { question: group.question, greys: group.greys, entries: group.entries, labels: [...asked.labels, group.label] };
  }
  return asked;
}

const answered = (path: readonly string[] | undefined): Asked => (path?.length ? { path } : {});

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

const firstMove = (spot: Spot & Asked, caseId: string, turns: readonly CornerTurn[] = [], topTurn = false): MoveView => ({
  v: 'move',
  ...spotOf(spot),
  ...answered(spot.path),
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
  if (caseOf(guide, view).ends) return { v: 'check', ...spotOf(view) };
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
      if (view.part + 1 < guide.steps[view.step]!.parts.length) return { v: 'goal', step: view.step, part: view.part + 1 };
      return view.step + 1 < guide.steps.length ? { v: 'goal', step: view.step + 1, part: 0 } : { v: 'finished' };
    case 'broken':
      return FIRST_GOAL;
    default:
      return view;
  }
}

function pick(guide: Guide, view: View, id: string): View {
  if (view.v !== 'cases') return view;
  const part = partOf(guide, view);
  const entry = questionAt(part, view.path)?.entries.find((e) => (typeof e === 'string' ? e : e.id) === id);
  if (entry === undefined) return view;
  if (typeof entry !== 'string') return { ...view, path: [...(view.path ?? []), id] };
  const chosen = part.cases.find((c) => c.id === id)!;
  if (part.corners) return firstMove(view, id, [...view.turns, id as CornerTurn], chosen.times === 0);
  if (chosen.done) return { v: 'check', ...spotOf(view) };
  return chosen.place ? { v: 'place', ...spotOf(view), ...answered(view.path), caseId: id } : firstMove(view, id);
}

/** La question d'avant, en oubliant la dernière réponse. */
const questionBefore = ({ path = [], ...view }: CasesView): CasesView => ({ ...view, ...answered(path.slice(0, -1)) });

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
      if (view.path?.length) return questionBefore(view);
      if (view.turns.length > 0) return { v: 'lost', from: view };
      return { v: partOf(guide, view).corners ? 'grip' : partOf(guide, view).prepare ? 'prepare' : 'goal', ...spotOf(view) };
    case 'place':
      return { v: 'cases', ...spotOf(view), ...answered(view.path), turns: [] };
    case 'check':
      return { v: 'cases', ...spotOf(view), turns: [] };
    case 'move':
      // coin déjà bon : rien n'a encore bougé, un appui par erreur doit pouvoir se rattraper
      if (view.topTurn && caseOf(guide, view).times === 0)
        return { v: 'cases', ...spotOf(view), turns: view.turns.slice(0, -1) };
      if (view.index > 0 || view.rep > 0 || view.topTurn) return { v: 'lost', from: view };
      return caseOf(guide, view).place
        ? { v: 'place', ...spotOf(view), ...answered(view.path), caseId: view.caseId }
        : { v: 'cases', ...spotOf(view), ...answered(view.path), turns: view.turns.slice(0, -1) };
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
      if (state.introSeen) return FIRST_GOAL;
      // qui vient d'un autre niveau connaît déjà les bases, mais pas les gestes de celui-ci
      return { v: 'intro', page: Object.values(state.others).some((o) => o.introSeen) ? GESTURES_PAGE : 0 };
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
    case 'up': {
      const asking = withoutOverlay(view);
      return asking.v === 'cases' ? questionBefore(asking) : asking;
    }
    case 'undo':
      return canUndo(view) && view.v === 'lost' ? { ...(view.from as MoveView), v: 'undo' } : view;
    case 'goTo':
      return action.step === 'finished' ? { v: 'finished' } : { v: 'goal', step: action.step, part: action.part };
    case 'restart':
      return FIRST_GOAL;
    case 'notFinished':
      return { v: 'broken', again: state.brokenOnce };
    case 'home':
    case 'level':
      return { v: 'home' };
    case 'back':
      return back(guide, view);
  }
}

/** Un autre niveau : on range la position de celui-ci et on reprend celle de l'autre, depuis l'accueil. */
function changeLevel(state: AppState, id: string): AppState {
  const { level, resume, introSeen, brokenOnce, others } = state;
  const fresh: Progress = { resume: null, introSeen: false, brokenOnce: false };
  const { [id]: mine = fresh, ...rest } = { ...others, [level]: { resume, introSeen, brokenOnce } };
  return { ...state, ...mine, level: id, others: rest, view: { v: 'home' }, justResumed: false };
}

export function reduce(guide: Guide, state: AppState, action: Action): AppState {
  if (action.t === 'level') return changeLevel(state, action.id);
  const view = nextView(guide, state, action);
  const { resume } = state;
  // Arriver sur le but d'une étape, c'est d'abord regarder : la position en cours reste reprenable. Au milieu d'une
  // formule elle est irremplaçable, elle ne cède la place que si l'élève avance ou recommence.
  const advancing = action.t === 'next' || action.t === 'restart';
  const looking = view.v === 'goal' && resume !== null && !advancing;
  return {
    ...state,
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
