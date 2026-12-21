// L'élève simulé : il tient un vrai cube et ne connaît que ce que le guide lui montre.
import { beginner } from '../src/content/beginner';
import type { Case, Part } from '../src/content/types';
import { matches, yellowSpot } from '../src/detect/match';
import { type Cube, type Move, SOLVED, applyMoves, normalize, pivot } from '../src/engine/cube';
import { cubeFor } from '../src/flow/cubeFor';
import { type Action, type AppState, type MoveView, initial, reduce } from '../src/flow/flow';

export interface Choice {
  case: Case;
  /** Le vrai cube, tenu comme le cas le demande. */
  held: Cube;
}

/** Cherche, parmi les gestes permis par la partie, une position où le cube ressemble à un cas. */
export function chooseCase(cube: Cube, part: Part): Choice {
  if (part.corners) {
    const spot = yellowSpot(cube);
    return { case: part.cases.find((c) => c.id === spot)!, held: cube };
  }
  const pivots = part.free.includes('pivot') ? [0, 1, 2, 3] : [0];
  const tops = part.free.includes('top') ? [0, 1, 2, 3] : [0];
  for (const c of part.cases)
    for (const p of pivots)
      for (const t of tops) {
        const held = applyMoves(pivot(cube, p), Array(t).fill('U'));
        if (matches(held, c)) return { case: c, held };
      }
  throw new Error(`Aucun cas de « ${part.title} » ne ressemble au cube`);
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
    cube = applyMoves(choice.held, formulaMoves(choice.case));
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
}

/** L'élève suit l'application, écran après écran, jusqu'aux félicitations. */
export function solveWithApp(moves: readonly Move[], watch: Watch = {}) {
  let cube = applyMoves(SOLVED, moves);
  let state = reduce(beginner, { ...initial, introSeen: true }, { t: 'start' });
  const go = (action: Action) => (state = reduce(beginner, state, action));
  let played = 0;
  let formulaStart = cube;
  for (let screens = 1; screens < 1500; screens++) {
    if (watch.onScreen) state = watch.onScreen(state);
    const view = state.view;
    switch (view.v) {
      case 'finished':
        return { solved: normalize(cube).join() === SOLVED.join(), screens, played };
      case 'cases': {
        const part = beginner.steps[view.step]!.parts[view.part]!;
        const choice = chooseCase(cube, part);
        cube = choice.held;
        go({ t: 'pick', id: choice.case.id });
        break;
      }
      case 'move':
      case 'undo': {
        if (view.v === 'move' && view.index === 0) formulaStart = cube;
        if (view.v === 'move' && view.index > 0 && watch.getLost?.(view)) {
          go({ t: 'lost' });
          go({ t: 'undo' });
          break;
        }
        watch.onMove?.(cube, view);
        cube = applyMoves(cube, [cubeFor(beginner, view).move]);
        played++;
        go({ t: 'next' });
        if (view.v === 'undo' && state.view.v === 'move' && cube.join() !== formulaStart.join())
          throw new Error('Le retour en arrière n’a pas rendu le cube du début de la formule');
        break;
      }
      case 'goal':
      case 'grip':
      case 'prepare':
      case 'place':
      case 'check':
        go({ t: 'next' });
        break;
      default:
        throw new Error(`Écran inattendu : ${view.v}`);
    }
  }
  throw new Error('Plus de 1 500 écrans');
}
