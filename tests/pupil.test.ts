import { beginner } from '../src/content/beginner';
import { fits } from '../src/detect/match';
import { normalize, randomSource, scramble } from '../src/engine/cube';
import { cubeFor } from '../src/flow/cubeFor';
import { solveWithApp } from './pupil';

test('1 000 cubes mélangés sont tous résolus en suivant les écrans', () => {
  const random = randomSource(20261221);
  let played = 0;
  for (let i = 0; i < 1000; i++) {
    const result = solveWithApp(scramble(random));
    expect(result.solved).toBe(true);
    played += result.played;
  }
  expect(played / 1000).toBeLessThan(260);
}, 30_000);

test('un cube déjà fini passe aussi', () => {
  expect(solveWithApp([]).solved).toBe(true);
});

test('le cube montré est toujours celui de l’élève', () => {
  const random = randomSource(3);
  for (let i = 0; i < 200; i++)
    solveWithApp(scramble(random), {
      onMove: (real, view) => {
        expect(fits(normalize(real), cubeFor(beginner, view).cube), JSON.stringify(view)).toBe(true);
      },
    });
}, 30_000);

test('à l’étape 7, le coin suivi a toujours ses vraies couleurs', () => {
  const random = randomSource(4);
  let seen = 0;
  for (let i = 0; i < 50; i++)
    solveWithApp(scramble(random), {
      onMove: (_real, view) => {
        if (view.step !== 6 || view.index !== 0 || view.rep !== 0) return;
        seen++;
        const { cube } = cubeFor(beginner, view);
        expect([cube[8], cube[9], cube[20]]).not.toContain('X'); // les trois cases devant à droite
      },
    });
  expect(seen).toBeGreaterThan(200);
});

test('s’embrouiller en pleine formule : retour au début, puis cube fini', () => {
  const random = randomSource(5);
  let lost = 0;
  for (let i = 0; i < 100; i++) {
    const result = solveWithApp(scramble(random), { getLost: () => random() < 0.02 && ++lost > 0 });
    expect(result.solved).toBe(true);
  }
  expect(lost).toBeGreaterThan(50);
});

test('fermer et rouvrir à chaque écran ne change rien', () => {
  const random = randomSource(6);
  for (let i = 0; i < 20; i++) {
    const moves = scramble(random);
    const normal = solveWithApp(moves);
    const reopened = solveWithApp(moves, { onScreen: (state) => JSON.parse(JSON.stringify(state)) });
    expect(reopened).toEqual(normal);
  }
});
