import { SOLVED, applyMoves, index, invert, normalize, paint, parse, pivot, randomSource, scramble } from '../src/engine/cube';

const times = (text: string, n: number) => Array.from({ length: n }, () => parse(text)).flat();

test('ordre des formules connues', () => {
  expect(applyMoves(SOLVED, times("R U R' U'", 6))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, times('R U', 105))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, times('R U', 104))).not.toEqual(SOLVED);
});

test('sens des mouvements : la face avant est verte, le dessus jaune', () => {
  expect(applyMoves(SOLVED, ['R'])[index('UL', 'U')]).toBe('Y'); // la gauche ne bouge pas
  expect(applyMoves(SOLVED, ['R'])[index('UFR', 'U')]).toBe('G'); // la droite monte
  expect(applyMoves(SOLVED, ['U'])[index('UFL', 'L')]).toBe('G'); // le devant part à gauche
  expect(applyMoves(SOLVED, ['F'])[index('UFR', 'R')]).toBe('Y'); // le haut part à droite
  expect(applyMoves(SOLVED, ['D'])[index('DFR', 'R')]).toBe('G'); // le devant part à droite
  expect(applyMoves(SOLVED, ['L'])[index('DFL', 'D')]).toBe('G'); // la gauche descend
});

test('inverse, demi-tour, pivot', () => {
  const s = scramble(randomSource(1));
  expect(s).toHaveLength(30);
  expect(applyMoves(applyMoves(SOLVED, s), invert(s))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, ['R2'])).toEqual(applyMoves(SOLVED, ['R', 'R']));
  expect(pivot(SOLVED, 1)[index('UF', 'F')]).toBe('O'); // comme le dessus : la droite vient devant
  expect(normalize(pivot(SOLVED, 1))).toEqual(SOLVED);
  expect(pivot(SOLVED, 4)).toEqual(SOLVED);
});

test('lecture des faces, de gauche à droite et de haut en bas', () => {
  expect(index('UBL', 'U')).toBe(0);
  expect(index('UFR', 'U')).toBe(8);
  expect(index('UFR', 'R')).toBe(9);
  expect(index('UFL', 'F')).toBe(18);
  expect(index('DFL', 'D')).toBe(27);
  expect(index('UBL', 'L')).toBe(36);
  expect(index('UBR', 'B')).toBe(45);
  expect(index('RFU', 'R')).toBe(index('UFR', 'R')); // l'ordre des lettres ne compte pas
});

test('peindre des cases ne touche pas au cube de départ', () => {
  const painted = paint(SOLVED, { 'UFR.R': 'X' });
  expect(painted[index('UFR', 'R')]).toBe('X');
  expect(SOLVED[index('UFR', 'R')]).toBe('O');
});

test('deux colonnes ensemble : la face et la colonne du milieu', () => {
  expect(applyMoves(SOLVED, parse('r'))).toEqual(applyMoves(SOLVED, parse("R M'")));
  expect(applyMoves(SOLVED, parse('l'))).toEqual(applyMoves(SOLVED, parse('L M')));
  expect(applyMoves(SOLVED, parse('M'))).not.toEqual(SOLVED);
  expect(applyMoves(SOLVED, parse('M M2 M'))).toEqual(SOLVED);
  expect(applyMoves(applyMoves(SOLVED, parse("r U M' l2")), invert(parse("r U M' l2")))).toEqual(SOLVED);
});
