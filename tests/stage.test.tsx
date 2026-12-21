// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor } from '@testing-library/preact';
import { CubeStage } from '../src/cube3d/CubeStage';
import type { CubeScene } from '../src/cube3d/scene';
import { STICKER } from '../src/draw/colors';
import { type Move, SOLVED, applyMoves } from '../src/engine/cube';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fakeScene() {
  const calls: string[] = [];
  const scene: CubeScene = {
    set: (cube, move) => calls.push(`set ${move} ${cube.join('')}`),
    play: (times) => calls.push(`play ${times}`),
    half: () => calls.push('half'),
    redraw: () => calls.push('redraw'),
    resize: () => {},
    dispose: () => calls.push('dispose'),
  };
  return { calls, load: () => Promise.resolve(() => scene) };
}
const reduceMotion = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches, addEventListener() {}, removeEventListener() {} }));
const stage = (move: Move, load: () => Promise<() => CubeScene | null>, replay = 0, cube = SOLVED) => (
  <CubeStage cube={cube} move={move} angle="right" replay={replay} label="Le cube" load={load} />
);
/** Couleur de la case du dessus, devant à droite, sur le dessin nommé. */
const topRight = () => screen.getByRole('img', { name: 'Le cube' }).querySelectorAll('[data-sticker]')[8]?.getAttribute('fill');
const first = (calls: string[]) => calls.map((c) => c.split(' ').slice(0, 2).join(' '));

test('à l’arrivée, l’état est posé puis le mouvement joué deux fois', async () => {
  reduceMotion(false);
  const { calls, load } = fakeScene();
  render(stage('R', load));
  await waitFor(() => expect(first(calls)).toEqual(['set R', 'play 2']));
});

test('un nouveau mouvement repart du bon état, même en pleine animation', async () => {
  reduceMotion(false);
  const { calls, load } = fakeScene();
  const { rerender } = render(stage('R', load));
  await waitFor(() => expect(calls).toHaveLength(2));
  const after = applyMoves(SOLVED, ['R']);
  rerender(stage('U', load, 0, after));
  await waitFor(() => expect(calls).toHaveLength(4));
  expect(calls[2]).toBe(`set U ${after.join('')}`);
  expect(calls[3]).toBe('play 2');
});

test('« Revoir » repose l’état et rejoue une fois', async () => {
  reduceMotion(false);
  const { calls, load } = fakeScene();
  const { rerender } = render(stage('R', load));
  await waitFor(() => expect(calls).toHaveLength(2));
  rerender(stage('R', load, 1));
  await waitFor(() => expect(first(calls).slice(2)).toEqual(['set R', 'play 1']));
});

test('mouvement réduit : la couche à mi-chemin, et une lecture seulement à la demande', async () => {
  reduceMotion(true);
  const { calls, load } = fakeScene();
  const { rerender } = render(stage('R', load));
  await waitFor(() => expect(first(calls)).toEqual(['set R', 'half']));
  rerender(stage('R', load, 1));
  await waitFor(() => expect(first(calls).slice(2)).toEqual(['set R', 'play 1']));
});

test('au retour sur la page, la scène se redessine', async () => {
  reduceMotion(false);
  const { calls, load } = fakeScene();
  render(stage('R', load));
  await waitFor(() => expect(calls).toHaveLength(2));
  document.dispatchEvent(new Event('visibilitychange'));
  expect(calls.at(-1)).toBe('redraw');
});

test('sans 3D, un dessin du résultat remplace le cube', async () => {
  reduceMotion(false);
  render(stage('R', () => Promise.resolve(() => null)));
  await waitFor(() => expect(topRight()).toBe(STICKER.G)); // la face droite est montée
});

test('si la 3D ne se charge pas, le dessin la remplace aussi', async () => {
  reduceMotion(false);
  render(stage('R', () => Promise.reject(new Error('réseau'))));
  await waitFor(() => expect(topRight()).toBe(STICKER.G)); // la face droite est montée
});

test('en quittant l’écran, la scène est libérée', async () => {
  reduceMotion(false);
  const { calls, load } = fakeScene();
  const { unmount } = render(stage('R', load));
  await waitFor(() => expect(calls).toHaveLength(2));
  unmount();
  expect(calls.at(-1)).toBe('dispose');
});
