// La progression, gardée sur le téléphone. Au moindre doute sur ce qui est lu, on repart de l'accueil.
import type { Guide } from '../content/types';
import { type AppState, CORNERS, type Progress, type View, initial, questionAt } from './flow';

export const KEY = 'cube-guide:v1';

const phone = () => window.localStorage;
const TURNS = ['top', 'right', 'front'];
const within = (value: unknown, from: number, to: number) => Number.isInteger(value) && Number(value) >= from && Number(value) <= to;

/** Vrai si cet écran existe bien dans ce guide, jusqu'au numéro du mouvement. */
function exists(guide: Guide, saved: unknown): saved is View {
  if (typeof saved !== 'object' || saved === null) return false;
  const view = saved as Record<string, unknown>;
  if (!within(view.step, 0, guide.steps.length - 1)) return false;
  const { parts } = guide.steps[view.step as number]!;
  if (!within(view.part, 0, parts.length - 1)) return false;
  const part = parts[view.part as number]!;
  const chosen = part.cases.find((c) => c.id === view.caseId);

  const path = view.path ?? [];
  const asked = Array.isArray(path) ? questionAt(part, path) : null;
  const reached = asked?.entries.includes(view.caseId as string) === true;

  const turns = view.turns as unknown[];
  const turnsFit = (min: number, max: number) =>
    Array.isArray(turns) &&
    turns.every((t) => TURNS.includes(t as string)) &&
    (part.corners ? within(turns.length, min, max) : turns.length === 0);

  switch (view.v) {
    case 'goal':
    case 'check':
      return true;
    case 'prepare':
      return part.prepare !== undefined;
    case 'grip':
      return part.corners !== undefined;
    case 'cases':
      return asked !== null && turnsFit(0, CORNERS - 1);
    case 'place':
      return reached && chosen?.place !== undefined;
    case 'move':
    case 'undo': {
      if (!chosen || !reached || !turnsFit(1, CORNERS) || (part.corners && turns.at(-1) !== chosen.id)) return false;
      if (view.topTurn === true) return part.corners !== undefined && view.v === 'move' && view.rep === 0 && view.index === 0;
      return (
        view.topTurn === false &&
        chosen.formula !== undefined &&
        within(view.rep, 0, chosen.times - 1) &&
        within(view.index, view.v === 'undo' ? 1 : 0, chosen.formula.moves.length - 1)
      );
    }
    default:
      return false;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const progressOf = (guide: Guide, saved: Record<string, unknown>): Progress => ({
  resume: exists(guide, saved.resume) ? saved.resume : null,
  brokenOnce: saved.brokenOnce === true,
});

/**
 * La dernière progression enregistrée. S'ouvre toujours sur l'accueil.
 * La première version de l'application n'avait qu'un guide : sans niveau enregistré, c'est donc le premier.
 */
export function load(guides: readonly Guide[], store: () => Storage = phone): AppState {
  try {
    const saved: unknown = JSON.parse(store().getItem(KEY) ?? 'null');
    if (!isObject(saved)) return initial;
    const others = isObject(saved.others) ? saved.others : {};
    const known = guides.find((g) => g.id === saved.level);
    const guide = known ?? guides[0]!;
    const mine = known || saved.level === undefined ? saved : others[guide.id];
    return {
      ...initial,
      ...progressOf(guide, isObject(mine) ? mine : {}),
      introSeen: saved.introSeen === true,
      level: guide.id,
      others: Object.fromEntries(
        guides.flatMap((g) => {
          const theirs = others[g.id];
          return g !== guide && isObject(theirs) ? [[g.id, progressOf(g, theirs)]] : [];
        }),
      ),
    };
  } catch {
    return initial;
  }
}

export function save({ level, resume, introSeen, brokenOnce, others }: AppState, store: () => Storage = phone): void {
  try {
    store().setItem(KEY, JSON.stringify({ level, resume, introSeen, brokenOnce, others }));
  } catch {
    // stockage plein ou interdit : l'application continue sans mémoire
  }
}
