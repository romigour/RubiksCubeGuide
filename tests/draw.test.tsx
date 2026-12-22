// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { beginner } from '../src/content/beginner';
import type { Look } from '../src/content/types';
import { CubeDrawing } from '../src/draw/CubeDrawing';
import { FormulaStrip, Picto } from '../src/draw/Picto';
import { STICKER } from '../src/draw/colors';
import { type Cube, type Move, SOLVED, index, parse } from '../src/engine/cube';

afterEach(cleanup);

const fills = (cube: Cube, look: Look) => {
  const { container } = render(<CubeDrawing cube={cube} look={look} label="essai" />);
  return [...container.querySelectorAll('[data-sticker]')].map((el) => el.getAttribute('fill'));
};
const parts = beginner.steps.flatMap((s) => s.parts);

test('à plat : les neuf cases du dessus, dans l’ordre', () => {
  for (const c of parts.find((p) => p.id === 'yellow-cross')!.cases)
    expect(fills(c.state, 'top'), c.id).toEqual(c.state.slice(0, 9).map((color) => STICKER[color]));
});

test('à plat avec les côtés : douze cases de plus, et la couleur des quatre centres', () => {
  const { container } = render(<CubeDrawing cube={SOLVED} look="topSides" label="essai" />);
  expect(container.querySelectorAll('[data-sticker]')).toHaveLength(21);
  expect([...container.querySelectorAll('[data-center]')].map((el) => el.getAttribute('fill')).sort()).toEqual(
    [STICKER.G, STICKER.B, STICKER.O, STICKER.R].sort(),
  );
});

test('à plat avec les côtés seulement : les mêmes cases, sans les centres', () => {
  const { container } = render(<CubeDrawing cube={SOLVED} look="topBand" label="essai" />);
  expect(container.querySelectorAll('[data-sticker]')).toHaveLength(21);
  expect(container.querySelectorAll('[data-center]')).toHaveLength(0);
});

test.each([
  ['right', ['U', 'F', 'R']],
  ['left', ['U', 'F', 'L']],
  ['below', ['F', 'R', 'D']],
] as const)('en volume, vu %s : 27 cases sur trois faces', (look, faces) => {
  const colors = fills(SOLVED, look);
  expect(colors).toHaveLength(27);
  const centre = { U: 'U', F: 'F', R: 'R', L: 'L', D: 'D' } as const;
  expect(new Set(colors)).toEqual(new Set(faces.map((f) => STICKER[SOLVED[index(centre[f], f)]!])));
});

test('en volume, une case changée se voit', () => {
  const marked = SOLVED.map((c, i) => (i === index('UFR', 'F') ? 'K' : c)) as Cube;
  expect(fills(marked, 'right').filter((f) => f === STICKER.K)).toHaveLength(1);
});

test('le dessin a un nom pour les lecteurs d’écran', () => {
  render(<CubeDrawing cube={SOLVED} look="top" label="Une ligne" />);
  expect(screen.getByRole('img', { name: 'Une ligne' })).toBeTruthy();
});

test('sans nom, un dessin est ignoré des lecteurs d’écran', () => {
  const { container } = render(<CubeDrawing cube={SOLVED} look="top" label="" />);
  const svg = container.querySelector('svg')!;
  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(svg.hasAttribute('role')).toBe(false);
});

const columns = (formula: string) => {
  const { container } = render(<FormulaStrip moves={parse(formula)} now={0} onShow={() => {}} />);
  return container.querySelector<HTMLElement>('.strip')!.style.getPropertyValue('--columns');
};
test('la formule tient sur une rangée jusqu’à six, puis sur des rangées de quatre', () => {
  expect(columns("F R U R' U' F'")).toBe('6');
  expect(columns("U R U' R' U' F' U F")).toBe('4');
});

test('chaque pictogramme se nomme et se touche', () => {
  const onShow = vi.fn();
  render(<FormulaStrip moves={parse("F R U R' U' F'")} now={1} onShow={onShow} />);
  const button = screen.getByRole('button', { name: 'Revoir le mouvement 2 : monte la face droite d’un quart de tour' });
  expect(button.getAttribute('aria-current')).toBe('step');
  fireEvent.click(screen.getByRole('button', { name: /mouvement 4/ }));
  expect(onShow).toHaveBeenCalledWith(3);
});

test('le ×2 se met du côté que la flèche laisse libre', () => {
  const left = (move: Move) => {
    const { container, unmount } = render(<Picto move={move} status="todo" />);
    const found = container.querySelector('.picto-twice')!.classList.contains('on-left');
    unmount();
    return found;
  };
  expect((['R2', 'r2', 'L2', 'l2', 'M2', 'U2'] as const).map(left)).toEqual([true, true, false, false, false, false]);
});

test('un demi-tour est marqué ×2, un quart de tour non', () => {
  expect(render(<Picto move="U2" status="todo" />).container.textContent).toBe('×2');
  cleanup();
  expect(render(<Picto move="U" status="todo" />).container.textContent).toBe('');
});

test('un sens et son contraire se dessinent en miroir', () => {
  const flip = (move: 'R' | "R'") => {
    const { container } = render(<Picto move={move} status="todo" />);
    const found = container.querySelector('g')!.getAttribute('transform');
    cleanup();
    return found;
  };
  expect(flip('R')).toBeNull();
  expect(flip("R'")).toBe('translate(0 48) scale(1 -1)');
});

test('le pictogramme cache la colonne du milieu, ou deux colonnes', () => {
  const cells = (move: Move) => {
    const count = render(<Picto move={move} status="todo" />).container.querySelectorAll('.picto-cell').length;
    cleanup();
    return count;
  };
  expect(cells('M')).toBe(6);
  expect(cells('r')).toBe(3);
  expect(cells("l'")).toBe(3);
});

test('au-delà de huit mouvements, des rangées de six', () => {
  expect(columns("F R U' R' U' R U R' F' R U R' U' R' F R F'")).toBe('6');
  expect(columns("U R U2 R' U R U' R' U")).toBe('6');
});
