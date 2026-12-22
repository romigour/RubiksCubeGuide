// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { App } from '../src/app';
import { beginner } from '../src/content/beginner';
import { expert } from '../src/content/expert';
import { intermediate } from '../src/content/intermediate';
import { type Action, type AppState, initial, reduce } from '../src/flow/flow';
import { load, save } from '../src/flow/storage';
import { pathTo } from './pupil';

vi.mock('../src/cube3d/scene', () => ({ createScene: () => null }));

const GUIDES = [beginner, intermediate, expert];
let now = 1000;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const ready: AppState = { ...initial, introSeen: true };
const open = (state: AppState = ready) => {
  let latest = state;
  render(<App guides={GUIDES} initialState={state} onState={(s) => (latest = s)} />);
  return () => latest;
};
const tap = (name: string | RegExp) => {
  now += 1000;
  fireEvent.click(screen.getByRole('button', { name }));
};
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
const pressed = () => screen.getAllByRole('button', { pressed: true }).map((b) => b.textContent);
const inside = (guide: typeof expert, ...actions: Action[]) =>
  actions.reduce((s, a) => reduce(guide, s, a), { ...ready, level: guide.id } as AppState);

test('l’accueil propose les trois niveaux, et la liste des étapes suit', () => {
  open();
  expect(pressed()).toEqual(['Débutant']);
  expect(screen.getByText('Les 7 étapes')).toBeTruthy();
  tap('Intermédiaire');
  expect(pressed()).toEqual(['Intermédiaire']);
  expect(screen.getByText('Les 6 étapes')).toBeTruthy();
  expect(screen.getByText(intermediate.summary)).toBeTruthy();
  tap('Expert');
  expect(screen.getByText('Les 4 étapes')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Commencer' })).toBeTruthy();
});

test('chaque niveau garde sa progression, et l’application rouvre sur le dernier choisi', () => {
  const state = open(inside(beginner, { t: 'goTo', step: 3, part: 0 }, { t: 'next' }, { t: 'home' }));
  expect(screen.getByRole('button', { name: 'Reprendre à l’étape 4' })).toBeTruthy();
  tap('Expert');
  tap('Commencer');
  expect(heading()).toBe('Un dessin, un geste');
  tap('J’ai compris');
  tap('C’est parti');
  save(state());
  cleanup();
  open(load(GUIDES));
  expect(pressed()).toEqual(['Expert']);
  expect(screen.getByRole('button', { name: 'Reprendre à l’étape 1' })).toBeTruthy();
  tap('Débutant');
  tap('Reprendre à l’étape 4');
  expect(heading()).toBe('La croix jaune');
});

test('expert, face jaune : trois questions, la réponse rappelée, puis pivoter et jouer', () => {
  open(inside(expert, { t: 'goTo', step: 2, part: 0 }, { t: 'next' }));
  expect(document.querySelectorAll('.card')).toHaveLength(5);
  tap(/Un angle/);
  expect(screen.getByText(/Combien de coins sont jaunes/)).toBeTruthy();
  expect(screen.getByText('Tu as choisi « Un angle ».')).toBeTruthy();
  tap(/Deux, du même côté/);
  expect(screen.getByText('Tu as choisi « Un angle », puis « Deux, du même côté ».')).toBeTruthy();
  expect(document.querySelectorAll('.card')).toHaveLength(8);
  tap('Retour');
  expect(screen.getByText(/Combien de coins sont jaunes/)).toBeTruthy();
  tap(/Deux, du même côté/);
  const part = expert.steps[2]!.parts[0]!;
  const path = (id: string) => pathTo(part.entries!, id)!.at(-2);
  const rank = part.cases.filter((c) => c.formula && path(c.id) === 'angle-beside').findIndex((c) => c.seen);
  tap(`Dessin ${rank + 1}`);
  expect(heading()).toBe('Place ton cube');
  expect(screen.getByText(/Fais pivoter tout le cube/)).toBeTruthy();
  // du jaune sur les côtés, sur un fond jaune : il faut une carte blanche dessous
  expect(document.querySelector('.ground-yellow .scene.sheet svg')).toBeTruthy();
  tap('C’est prêt');
  for (let i = 0; i < 18 && screen.queryByRole('button', { name: 'C’est fait !' }); i++) tap('C’est fait !');
  expect(heading()).toBe('Vérifie');
  tap('C’est bon');
  expect(heading()).toBe('Le dernier étage');
});

test('une fois le dernier étage vérifié, le cube est fini', () => {
  open(inside(expert, { t: 'goTo', step: 3, part: 0 }, { t: 'next' }));
  tap(/Tout est fini/);
  tap('C’est bon');
  expect(heading()).toBe('Bravo !');
});

test('« Aucun de ces dessins » dans une question profonde : on peut revoir la réponse d’avant', () => {
  open(inside(expert, { t: 'goTo', step: 2, part: 0 }, { t: 'next' }));
  tap('Aucun de ces dessins');
  expect(screen.queryByRole('button', { name: 'Revoir ma réponse d’avant' })).toBeNull();
  tap('Je regarde encore');
  tap(/Une ligne/);
  tap(/Un seul/);
  tap('Aucun de ces dessins');
  tap('Revoir ma réponse d’avant');
  expect(screen.getByText('Tu as choisi « Une ligne ».')).toBeTruthy();
});

test('une carte se dessine comme on tient le cube pour répondre, pas comme on le tiendra ensuite', () => {
  open(inside(expert, { t: 'goTo', step: 2, part: 0 }, { t: 'next' }, { t: 'pick', id: 'shape-angle' }, { t: 'pick', id: 'angle-one' }));
  for (const card of document.querySelectorAll('.card')) {
    const fills = [...card.querySelectorAll('[data-sticker]')].map((el) => el.getAttribute('fill'));
    const top = fills.slice(-9); // le dessus se peint en dernier : au fond et à gauche, jaune
    expect([top[1], top[3], top[4]]).toEqual(['#ffcf0d', '#ffcf0d', '#ffcf0d']);
  }
});

test('les bases montrent les gestes du niveau', () => {
  const gestures = (level: string) => {
    open({ ...ready, level, view: { v: 'intro', page: 2 } });
    const names = [...document.querySelectorAll('.strip button')].map((b) => b.getAttribute('aria-label'));
    cleanup();
    return names;
  };
  expect(gestures('beginner')).toHaveLength(6);
  expect(gestures('beginner').join()).not.toContain('colonne');
  expect(gestures('intermediate')).toHaveLength(10);
  expect(gestures('expert').join()).toContain('Monte les deux colonnes de gauche');
});

test('« Les centres ne bougent jamais » n’est dit que là où c’est vrai', () => {
  const title = (level: string) => {
    open({ ...ready, level, view: { v: 'intro', page: 0 } });
    const said = heading();
    cleanup();
    return said;
  };
  expect(title('beginner')).toBe('Les centres ne bougent jamais');
  expect(title('intermediate')).toBe('Les centres sont tes repères');
  expect(title('expert')).toBe('Les centres sont tes repères');
});

test('l’expert annonce le vrai nombre de formules', () => {
  const formulas = new Set(expert.steps.flatMap((s) => s.parts.flatMap((p) => p.cases.flatMap((c) => (c.formula ? [c.formula.moves.join()] : [])))));
  const said = Number(expert.summary.match(/\d+/)![0]);
  expect(formulas.size).toBeGreaterThanOrEqual(said);
  expect(formulas.size).toBeLessThan(said + 20);
});

test('quand les centres bougent, l’écran prévient', () => {
  open(inside(intermediate, { t: 'goTo', step: 5, part: 0 }, { t: 'next' }, { t: 'next' }, { t: 'pick', id: 'edges-facing' }));
  expect(screen.getByText(/Les centres bougent/)).toBeTruthy();
  tap('C’est fait !');
  expect(screen.queryByText(/Les centres bougent/)).toBeNull();
});
