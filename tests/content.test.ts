import { beginner } from '../src/content/beginner';
import { sentence } from '../src/content/phrases';
import { fits, matches } from '../src/detect/match';
import { SOLVED, applyMoves, index, normalize, randomSource, scramble } from '../src/engine/cube';
import { formulaMoves, playPart } from './pupil';
import { NOTATION, allStrings } from './strings';

const parts = beginner.steps.flatMap((s) => s.parts);
const part = (id: string) => parts.find((p) => p.id === id)!;
const kase = (partId: string, id: string) => part(partId).cases.find((c) => c.id === id)!;
const after = (partId: string, id: string) => applyMoves(kase(partId, id).state, formulaMoves(kase(partId, id)));

test('7 étapes, 8 parties, 9 repères', () => {
  expect(beginner.steps).toHaveLength(7);
  expect(parts.map((p) => p.id)).toEqual(['daisy', 'cross', 'corners1', 'middle', 'yellow-cross', 'align', 'place', 'turn']);
  expect(beginner.landmarks).toHaveLength(9);
});

test('les cas de chaque partie, dans l’ordre du plan', () => {
  expect(Object.fromEntries(parts.map((p) => [p.id, p.cases.map((c) => `${c.id}×${c.times}`).join(' ')]))).toEqual({
    daisy: 'done×0 middle-right×1 middle-left×1 bottom-down×1 bottom-front×1 top-front×1',
    cross: 'petal×1 done×0',
    corners1: 'done×0 white-right×1 white-top×3 white-front×5 stuck×1',
    middle: 'done×0 goes-right×1 goes-left×1 stuck×1',
    'yellow-cross': 'dot×1 angle×1 line×1 done×0',
    align: 'done×0 neighbours×1 opposite×1',
    place: 'done×0 one×1 none×1',
    turn: 'top×0 right×2 front×4',
  });
});

test.each([
  ['middle-right', 'UR'],
  ['middle-left', 'UL'],
  ['bottom-down', 'UF'],
  ['bottom-front', 'UF'],
  ['top-front', 'UF'],
])('marguerite, %s : le pétale arrive en %s, blanc sur le dessus', (id, spot) => {
  expect(after('daisy', id)[index(spot, 'U')]).toBe('W');
});

test('chaque cas montre bien ce que dit son nom', () => {
  expect(kase('cross', 'petal').state[index('UF', 'U')]).toBe('W');
  expect(kase('cross', 'petal').state[index('UF', 'F')]).toBe('G');
  expect(kase('corners1', 'white-right').state[index('UFR', 'R')]).toBe('W');
  expect(kase('corners1', 'white-top').state[index('UFR', 'U')]).toBe('W');
  expect(kase('corners1', 'white-front').state[index('UFR', 'F')]).toBe('W');
  for (const id of ['goes-right', 'goes-left']) expect(kase('middle', id).state[index('UF', 'F')]).toBe('G');
  expect(kase('middle', 'goes-right').state[index('UF', 'U')]).toBe('O');
  expect(kase('middle', 'goes-left').state[index('UF', 'U')]).toBe('R');
  const good = (id: string) =>
    (['F', 'R', 'B', 'L'] as const).filter((f) => kase('align', id).state[index(`U${f}`, f)] === SOLVED[index(`U${f}`, f)]);
  expect(good('neighbours')).toEqual(['R', 'B']);
  expect(good('opposite')).toEqual(['F', 'B']);
});

test('les formules mènent au but', () => {
  expect(fits(after('cross', 'petal'), kase('cross', 'petal').state)).toBe(false);
  expect(after('cross', 'petal')[index('DF', 'D')]).toBe('W');
  for (const id of ['white-right', 'white-top', 'white-front']) {
    expect(after('corners1', id)[index('DFR', 'D')]).toBe('W');
    expect(fits(after('corners1', id), part('cross').check.state)).toBe(true);
  }
  expect(after('middle', 'goes-right')[index('FR', 'R')]).toBe('O');
  expect(after('middle', 'goes-left')[index('FL', 'L')]).toBe('R');
  expect(fits(after('yellow-cross', 'line'), kase('yellow-cross', 'done').state)).toBe(true);
  expect(fits(after('align', 'neighbours'), kase('align', 'done').state)).toBe(true);
  for (const id of ['right', 'front']) {
    expect(after('turn', id)[index('UFR', 'U')]).toBe('Y');
    expect(after('turn', id)[index('UFR', 'F')]).toBe('G');
    expect(after('turn', id)[index('UFR', 'R')]).toBe('O');
    // le bas se défait pendant l'étape 7, et ne revient qu'après le quatrième coin
    expect(fits(after('turn', id), kase('align', 'done').state)).toBe(false);
  }
});

test('dans une partie, deux cas n’ont jamais le même dessin', () => {
  for (const p of parts) expect(new Set(p.cases.map((c) => c.state.join(''))).size, p.id).toBe(p.cases.length);
});

test('sur de vrais cubes, un seul cas correspond, et tous les cas servent', () => {
  const random = randomSource(7);
  const used = new Set<string>();
  for (let i = 0; i < 300; i++) {
    let cube = applyMoves(SOLVED, scramble(random));
    for (const p of parts)
      cube = playPart(cube, p, ({ case: c, held }) => {
        used.add(`${p.id}/${c.id}`);
        if (p.id === 'daisy' || p.corners) return; // plusieurs blancs peuvent convenir ; l'étape 7 a son propre repérage
        expect(p.cases.filter((other) => matches(held, other)).map((o) => o.id)).toEqual([c.id]);
      });
    expect(normalize(cube)).toEqual(SOLVED);
  }
  expect(used.size).toBe(parts.flatMap((p) => p.cases).length);
});

test('phrases des mouvements', () => {
  expect(sentence('R')).toBe('Monte la face droite d’un quart de tour');
  expect(sentence("R'")).toBe('Descends la face droite d’un quart de tour');
  expect(sentence("L'")).toBe('Monte la face gauche d’un quart de tour');
  expect(sentence('L')).toBe('Descends la face gauche d’un quart de tour');
  expect(sentence('U')).toBe('Tourne le dessus d’un quart de tour vers la gauche');
  expect(sentence("U'")).toBe('Tourne le dessus d’un quart de tour vers la droite');
  expect(sentence('D')).toBe('Tourne le dessous d’un quart de tour vers la droite');
  expect(sentence("D'")).toBe('Tourne le dessous d’un quart de tour vers la gauche');
  expect(sentence('F')).toBe('Tourne la face avant d’un quart de tour vers la droite');
  expect(sentence("F'")).toBe('Tourne la face avant d’un quart de tour vers la gauche');
  expect(sentence('F2')).toBe('Tourne la face avant d’un demi-tour');
  expect(sentence('U2')).toBe('Tourne le dessus d’un demi-tour');
});

test('phrases des nouveaux gestes', () => {
  expect(sentence("M'")).toBe('Monte la colonne du milieu d’un quart de tour');
  expect(sentence('M')).toBe('Descends la colonne du milieu d’un quart de tour');
  expect(sentence('M2')).toBe('Tourne la colonne du milieu d’un demi-tour');
  expect(sentence('r')).toBe('Monte les deux colonnes de droite d’un quart de tour');
  expect(sentence("r'")).toBe('Descends les deux colonnes de droite d’un quart de tour');
  expect(sentence('r2')).toBe('Tourne les deux colonnes de droite d’un demi-tour');
  expect(sentence("l'")).toBe('Monte les deux colonnes de gauche d’un quart de tour');
  expect(sentence('l')).toBe('Descends les deux colonnes de gauche d’un quart de tour');
  expect(sentence('l2')).toBe('Tourne les deux colonnes de gauche d’un demi-tour');
});

test('aucune lettre de notation, et des apostrophes typographiques', () => {
  const texts = allStrings(beginner, ['id', 'moves', 'state', 'angle', 'look', 'ground', 'free', 'gestures']);
  expect(texts.length).toBeGreaterThan(80);
  for (const text of texts) {
    expect(text).not.toMatch(NOTATION);
    expect(text).not.toContain("'");
  }
  expect('Joue R’ puis F').toMatch(NOTATION);
  expect('L’angle').not.toMatch(NOTATION);
});

test('le but tient en deux phrases au plus', () => {
  for (const p of parts) expect(p.goal.text.length, p.id).toBeLessThanOrEqual(2);
});
