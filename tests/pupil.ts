// L'élève simulé : il tient un vrai cube et ne connaît que ce que le guide lui montre.
import { beginner } from '../src/content/beginner';
import type { Case, Entry, Guide, Part } from '../src/content/types';
import { fits, matches, yellowSpot } from '../src/detect/match';
import { type Cube, type Move, SOLVED, applyMoves, normalize, pivot } from '../src/engine/cube';
import { cubeFor } from '../src/flow/cubeFor';
import { type Action, type AppState, type MoveView, caseOf, initial, reduce } from '../src/flow/flow';

export interface Choice {
  case: Case;
  /** Le vrai cube, tenu comme sur le dessin du cas. */
  held: Cube;
}

/** Cherche, parmi les gestes permis par la partie, les positions où le cube ressemble à un cas. */
export function* allChoices(cube: Cube, part: Part): Generator<Choice> {
  const pivots = part.free.includes('pivot') ? [0, 1, 2, 3] : [0];
  const tops = part.free.includes('top') ? [0, 1, 2, 3] : [0];
  for (const c of part.cases)
    for (const p of pivots)
      for (const t of tops) {
        const held = applyMoves(pivot(cube, p), Array(t).fill('U'));
        if (matches(held, c)) yield { case: c, held };
      }
}

export function chooseCase(cube: Cube, part: Part): Choice {
  if (part.corners) {
    const spot = yellowSpot(cube);
    return { case: part.cases.find((c) => c.id === spot)!, held: cube };
  }
  for (const choice of allChoices(cube, part)) return choice;
  throw new Error(`Aucun cas de « ${part.title} » ne ressemble au cube`);
}

/** Les cartes à toucher pour arriver à ce cas, l'une après l'autre. */
export function pathTo(entries: readonly Entry[], id: string): string[] | null {
  for (const entry of entries) {
    if (entry === id) return [id];
    const deeper = typeof entry === 'string' ? null : pathTo(entry.entries, id);
    if (deeper) return [(entry as { id: string }).id, ...deeper];
  }
  return null;
}

/** Fait pivoter le cube jusqu'à le tenir comme la formule le demande. */
export function hold(cube: Cube, c: Case): Cube {
  const found = [0, 1, 2, 3].map((p) => pivot(cube, p)).find((held) => fits(normalize(held), c.state));
  if (!found) throw new Error(`Impossible de tenir le cube comme « ${c.label} »`);
  return found;
}

export const formulaMoves = (c: Case) => Array.from({ length: c.times }, () => c.formula!.moves).flat();

/** Joue une partie entière, sans passer par les écrans. Appelle onChoice à chaque cas choisi. */
export function playPart(start: Cube, part: Part, onChoice: (choice: Choice) => void = () => {}): Cube {
  let cube = start;
  if (part.corners) {
    for (let i = 0; i < 4; i++) {
      const choice = chooseCase(cube, part);
      onChoice(choice);
      cube = applyMoves(cube, [...formulaMoves(choice.case), 'U']);
    }
    return cube;
  }
  for (let turn = 0; turn < 40; turn++) {
    const choice = chooseCase(cube, part);
    onChoice(choice);
    if (choice.case.done) return choice.held;
    cube = applyMoves(hold(choice.held, choice.case), formulaMoves(choice.case));
    if (choice.case.ends) return cube;
  }
  throw new Error(`« ${part.title} » tourne en rond`);
}

export interface Watch {
  /** Appelé à chaque mouvement montré, avant que l'élève ne le joue. */
  onMove?: (real: Cube, view: MoveView) => void;
  /** Appelé à chaque écran ; peut remplacer l'état, comme une fermeture suivie d'une reprise. */
  onScreen?: (state: AppState) => AppState;
  /** Vrai : l'élève s'embrouille et revient au début de la formule. */
  getLost?: (view: MoveView) => boolean;
  /** Appelé à chaque cas choisi, avec les cartes touchées pour y arriver. */
  onChoice?: (choice: Choice, path: readonly string[], part: Part) => void;
  /** Remplace le choix de l'élève, par exemple par un moins bon. */
  choose?: (cube: Cube, part: Part) => Choice;
}

/** L'élève suit l'application, écran après écran, jusqu'aux félicitations. */
export function solveWithApp(moves: readonly Move[], watch: Watch = {}, guide: Guide = beginner) {
  let cube = applyMoves(SOLVED, moves);
  let state = reduce(guide, { ...initial, introSeen: true }, { t: 'start' });
  const go = (action: Action) => (state = reduce(guide, state, action));
  let played = 0;
  let formulaStart = cube;
  for (let screens = 1; screens < 1500; screens++) {
    if (watch.onScreen) state = watch.onScreen(state);
    const view = state.view;
    switch (view.v) {
      case 'finished':
        return { solved: normalize(cube).join() === SOLVED.join(), screens, played };
      case 'cases': {
        const part = guide.steps[view.step]!.parts[view.part]!;
        const choice = (watch.choose ?? chooseCase)(cube, part);
        const path = pathTo(part.entries ?? part.cases.map((c) => c.id), choice.case.id)!;
        watch.onChoice?.(choice, path, part);
        // les couleurs prennent ici le nom de celles de l'écran ; ensuite, une formule peut déplacer les centres
        cube = normalize(choice.held);
        for (const id of path) go({ t: 'pick', id });
        break;
      }
      case 'place':
        cube = normalize(hold(cube, caseOf(guide, view)));
        go({ t: 'next' });
        break;
      case 'move':
      case 'undo': {
        if (view.v === 'move' && view.index === 0) formulaStart = cube;
        if (view.v === 'move' && view.index > 0 && watch.getLost?.(view)) {
          go({ t: 'lost' });
          go({ t: 'undo' });
          break;
        }
        watch.onMove?.(cube, view);
        cube = applyMoves(cube, [cubeFor(guide, view).move]);
        played++;
        go({ t: 'next' });
        if (view.v === 'undo' && state.view.v === 'move' && cube.join() !== formulaStart.join())
          throw new Error('Le retour en arrière n’a pas rendu le cube du début de la formule');
        break;
      }
      case 'goal':
      case 'grip':
      case 'prepare':
      case 'check':
        go({ t: 'next' });
        break;
      default:
        throw new Error(`Écran inattendu : ${view.v}`);
    }
  }
  throw new Error('Plus de 1 500 écrans');
}
