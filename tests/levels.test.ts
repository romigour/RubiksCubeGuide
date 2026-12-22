// Les niveaux après le débutant : des centaines de cas, donc tout se vérifie par le calcul.
import { intermediate } from '../src/content/intermediate';
import { sentence } from '../src/content/phrases';
import type { Entry, Group, Guide, Part } from '../src/content/types';
import { fits } from '../src/detect/match';
import { type Color, type Cube, type Face, SOLVED, index, normalize, pivot, randomSource, scramble } from '../src/engine/cube';
import { cubeFor } from '../src/flow/cubeFor';
import { allChoices, pathTo, solveWithApp } from './pupil';
import { NOTATION, allStrings } from './strings';

const GUIDES: Guide[] = [intermediate];
const partsOf = (guide: Guide) => guide.steps.flatMap((s) => s.parts);
const entriesOf = (part: Part): readonly Entry[] => part.entries ?? part.cases.map((c) => c.id);
const groupsIn = (entries: readonly Entry[]): Group[] =>
  entries.flatMap((e) => (typeof e === 'string' ? [] : [e, ...groupsIn(e.entries)]));
const at = (cube: Cube, piece: string, face: string): Color => cube[index(piece, face as Face)]!;

const EDGES = ['UF', 'UR', 'UB', 'UL'];
const CORNERS = ['UFR', 'UBR', 'UBL', 'UFL'];

/** Ce que chaque carte affirme, revérifié ici sur le cube tenu par l'élève, sans regarder comment le guide est fait. */
const TRUE_OF: Record<string, (cube: Cube) => boolean> = {
  'white-top': (c) => at(c, 'UFR', 'U') === 'W',
  'white-right': (c) => at(c, 'UFR', 'R') === 'W',
  'white-front': (c) => at(c, 'UFR', 'F') === 'W',
};

describe.each(GUIDES.map((g) => [g.title, g] as const))('niveau %s', (_name, guide) => {
  test('1 000 cubes mélangés finis avec les écrans, chaque réponse est vraie, et tous les cas servent', () => {
    const random = randomSource(20261222);
    const used = new Set<string>();
    let played = 0;
    for (let i = 0; i < 1000; i++) {
      const result = solveWithApp(
        scramble(random),
        {
          onChoice: ({ case: c, held }, path, part) => {
            used.add(`${part.id}/${c.id}`);
            for (const id of path.slice(0, -1)) {
              expect(TRUE_OF[id], `carte sans preuve : ${id}`).toBeDefined();
              expect(TRUE_OF[id]!(normalize(held)), `${id} pour ${c.id}`).toBe(true);
            }
          },
          onMove: (real, view) => {
            if (view.index === 1 && !fits(real, cubeFor(guide, view).cube)) throw new Error(`cube montré faux : ${JSON.stringify(view)}`);
          },
        },
        guide,
      );
      expect(result.solved).toBe(true);
      played += result.played;
    }
    expect(played / 1000).toBeLessThan(110);
    expect(partsOf(guide).flatMap((p) => p.cases.map((c) => `${p.id}/${c.id}`)).filter((id) => !used.has(id))).toEqual([]);
  }, 60_000);

  test('le cube montré suit chaque mouvement, même quand on revient en arrière', () => {
    const random = randomSource(8);
    let lost = 0;
    for (let i = 0; i < 40; i++) {
      const result = solveWithApp(
        scramble(random),
        {
          getLost: () => random() < 0.04 && ++lost > 0,
          onMove: (real, view) => {
            if (!fits(real, cubeFor(guide, view).cube)) throw new Error(`cube montré faux : ${JSON.stringify(view)}`);
          },
        },
        guide,
      );
      expect(result.solved).toBe(true);
    }
    expect(lost).toBeGreaterThan(20);
  });

  test('un élève qui choisit au hasard parmi ce qu’il voit finit quand même', () => {
    const random = randomSource(9);
    for (let i = 0; i < 60; i++) {
      const choose = (cube: Cube, part: Part) => {
        const all = [...allChoices(cube, part)];
        return all[Math.floor(random() * all.length)]!;
      };
      expect(solveWithApp(scramble(random), { choose }, guide).solved).toBe(true);
    }
  });

  test('huit cartes au plus par question, et une seule façon d’arriver à chaque cas', () => {
    for (const part of partsOf(guide)) {
      const questions = [entriesOf(part), ...groupsIn(entriesOf(part)).map((g) => g.entries)];
      for (const entries of questions) {
        expect(entries.length, part.id).toBeGreaterThan(1);
        expect(entries.length, part.id).toBeLessThanOrEqual(8);
      }
      const cited = questions.flat().filter((e) => typeof e === 'string');
      expect([...cited].sort()).toEqual(part.cases.map((c) => c.id).sort());
      for (const c of part.cases) expect(pathTo(entriesOf(part), c.id)!.length, c.id).toBeLessThanOrEqual(3);
      expect(new Set(groupsIn(entriesOf(part)).map((g) => g.id)).size).toBe(groupsIn(entriesOf(part)).length);
    }
  });

  test('dans une question, chaque carte a son dessin et son nom', () => {
    for (const part of partsOf(guide))
      for (const entries of [entriesOf(part), ...groupsIn(entriesOf(part)).map((g) => g.entries)]) {
        const cards = entries.map((e) => (typeof e === 'string' ? part.cases.find((c) => c.id === e)! : e));
        const pictures = cards.map((c) => ('picture' in c ? c.picture.state : (c.seen ?? c.state)).join(''));
        expect(new Set(pictures).size, part.id).toBe(cards.length);
        expect(new Set(cards.map((c) => `${c.label}/${c.hint ?? ''}`)).size, part.id).toBe(cards.length);
      }
  });

  test('« Place ton cube » dit le bon quart de tour quand il faut pivoter', () => {
    const TURNS: Record<string, number> = { 'd’un quart de tour vers la gauche': 1, 'd’un demi-tour': 2, 'd’un quart de tour vers la droite': 3 };
    for (const c of partsOf(guide).flatMap((p) => p.cases)) {
      if (!c.seen) continue;
      const said = Object.entries(TURNS).filter(([text]) => c.place![0]!.includes(text));
      expect(said, c.id).toHaveLength(1);
      expect(normalize(pivot(c.seen, said[0]![1])), c.id).toEqual(c.state);
    }
  });

  test('des formules de 18 mouvements au plus, que l’on sait toutes dire', () => {
    for (const { formula } of partsOf(guide).flatMap((p) => p.cases)) {
      if (!formula) continue;
      expect(formula.moves.length, formula.id).toBeLessThanOrEqual(18);
      for (const move of formula.moves) expect(sentence(move)).toBeTruthy();
      formula.moves.forEach((move, i) => i && expect(move[0], formula.id).not.toBe(formula.moves[i - 1]![0]));
      for (const move of formula.moves)
        if (/[Mrl]/.test(move)) expect(guide.gestures.map((g) => g[0]), 'geste absent des bases').toContain(move[0]);
    }
  });

  test('les textes : pas de lettre de notation, typographie française, but en deux phrases', () => {
    const texts = allStrings(guide, ['id', 'moves', 'state', 'seen', 'angle', 'look', 'ground', 'free', 'gestures']);
    expect(texts.length).toBeGreaterThan(80);
    for (const text of texts) {
      expect(text).not.toMatch(NOTATION);
      expect(text).not.toContain("'");
      expect(text, 'espace insécable').not.toMatch(/ [!?:;»]|« /);
    }
    for (const p of partsOf(guide)) expect(p.goal.text.length, p.id).toBeLessThanOrEqual(2);
  });

  test('les repères vont de « rien » à « terminé »', () => {
    expect(guide.landmarks[0]).toMatchObject({ step: 0, part: 0 });
    expect(guide.landmarks.at(-1)).toMatchObject({ step: 'finished' });
    for (const l of guide.landmarks) if (l.step !== 'finished') expect(guide.steps[l.step]!.parts[l.part]).toBeDefined();
  });
});

test('intermédiaire : 6 étapes, 24 cas de paires, 16 formules ensuite', () => {
  expect(intermediate.steps.map((s) => s.title)).toEqual([
    'La croix blanche',
    'Les paires',
    'La croix jaune',
    'Finir la face jaune',
    'Placer les coins',
    'Placer les bords',
  ]);
  const pairs = intermediate.steps[1]!.parts[0]!;
  expect(groupsIn(pairs.entries!).map((g) => g.entries.length)).toEqual([8, 8, 8]);
  const later = intermediate.steps.slice(2).flatMap((s) => s.parts.flatMap((p) => p.cases.flatMap((c) => c.formula?.id ?? [])));
  expect(new Set(later).size).toBe(16);
});

const solvedAt = (cube: Cube, pieces: string[]) => pieces.filter((p) => [...p].every((f) => at(cube, p, f) === at(SOLVED, p, f)));
/** Les côtés du dessus qui montrent deux coins de la même couleur. */
const headlights = (cube: Cube) =>
  (['F', 'R', 'B', 'L'] as const).filter((f) => {
    const [a, b] = CORNERS.filter((c) => c.includes(f)).map((c) => at(cube, c, f));
    return a === b;
  });

test('intermédiaire : ce que disent les cartes des étapes 5 et 6 est vrai', () => {
  const state = (step: number, id: string) => intermediate.steps[step]!.parts[0]!.cases.find((c) => c.id === id)!.state;
  expect(headlights(state(4, 'done'))).toEqual(['F', 'R', 'B', 'L']);
  expect(headlights(state(4, 'one'))).toEqual(['L']);
  expect(solvedAt(state(4, 'one'), CORNERS)).toEqual(['UBL', 'UFL']); // les phares touchent leur centre, à gauche
  expect(headlights(state(4, 'none'))).toEqual([]);
  expect(solvedAt(state(4, 'none'), CORNERS)).toEqual(['UBR', 'UFL']);
  for (const id of ['edges-right', 'edges-left']) expect(solvedAt(state(5, id), EDGES)).toEqual(['UB']);
  expect(at(state(5, 'edges-right'), 'UF', 'F')).toBe(SOLVED[index('R', 'R')]);
  expect(at(state(5, 'edges-left'), 'UF', 'F')).toBe(SOLVED[index('L', 'L')]);
  expect(EDGES.map((e) => at(state(5, 'edges-facing'), e, e[1]!))).toEqual(['B', 'R', 'G', 'O']);
  expect([at(state(5, 'edges-next'), 'UF', 'F'), at(state(5, 'edges-next'), 'UL', 'L')]).toEqual(['R', 'G']);
});
