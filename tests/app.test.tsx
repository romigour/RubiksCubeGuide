// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { App } from '../src/app';
import { beginner } from '../src/content/beginner';
import { STICKER } from '../src/draw/colors';
import { type Cube, type Move, applyMoves } from '../src/engine/cube';
import { type Action, type AppState, type View, initial, reduce } from '../src/flow/flow';
import { NOTATION } from './strings';

const shown: { cube: Cube; move: Move }[] = [];
vi.mock('../src/cube3d/scene', () => ({
  createScene: () => ({
    set: (cube: Cube, move: Move) => shown.push({ cube, move }),
    play() {},
    half() {},
    redraw() {},
    resize() {},
    dispose() {},
  }),
}));

let now = 1000;
beforeEach(() => {
  shown.length = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ready: AppState = { ...initial, introSeen: true };
const after = (...actions: Action[]) => actions.reduce((s, a) => reduce(beginner, s, a), ready);
const open = (state: AppState = ready) => {
  let latest = state;
  render(<App guides={[beginner]} initialState={state} onState={(s) => (latest = s)} />);
  return { view: () => latest.view };
};
/** Un appui posé, bien séparé du précédent. */
const tap = (name: string | RegExp) => {
  now += 1000;
  fireEvent.click(screen.getByRole('button', { name }));
};
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
const step4: Action[] = [{ t: 'goTo', step: 3, part: 0 }, { t: 'next' }];

test('étape 4 de bout en bout', () => {
  open(after(step4[0]!));
  expect(heading()).toBe('La croix jaune');
  tap('C’est parti');
  tap(/Une ligne/);
  expect(heading()).toBe('Place ton cube');
  tap('C’est prêt');
  expect(heading()).toBe('Tourne la face avant d’un quart de tour vers la droite');
  for (let i = 1; i <= 6; i++) {
    expect(screen.getByText(`${i} sur 6`)).toBeTruthy();
    tap('C’est fait !');
  }
  tap(/La croix\s!/);
  expect(heading()).toBe('Vérifie');
  tap('C’est bon');
  expect(heading()).toBe('Aligner la croix jaune');
});

test('double appui : un seul mouvement avance', () => {
  open(after(...step4, { t: 'pick', id: 'dot' }));
  tap('C’est fait !');
  now += 200;
  fireEvent.click(screen.getByRole('button', { name: 'C’est fait !' }));
  expect(screen.getByText('2 sur 6')).toBeTruthy();
  tap('C’est fait !');
  expect(screen.getByText('3 sur 6')).toBeTruthy();
});

test('double appui sur l’écran d’avant : le premier mouvement n’est pas sauté', () => {
  open(after(...step4, { t: 'pick', id: 'line' }));
  tap('C’est prêt');
  now += 100;
  fireEvent.click(screen.getByRole('button', { name: 'C’est fait !' }));
  expect(screen.getByText('1 sur 6')).toBeTruthy();
});

test('un pictogramme montre son mouvement sans changer la progression', async () => {
  const state = after(...step4, { t: 'pick', id: 'dot' }, { t: 'next' });
  const app = open(state);
  await waitFor(() => expect(shown).toHaveLength(1));
  tap(/mouvement 4/);
  expect(heading()).toBe('Descends la face droite d’un quart de tour');
  expect(app.view()).toEqual(state.view);
  expect(screen.queryByRole('button', { name: 'C’est fait !' })).toBeNull();
  const start = beginner.steps[3]!.parts[0]!.cases[0]!.state;
  await waitFor(() => expect(shown.at(-1)).toEqual({ cube: applyMoves(start, ['F', 'R', 'U']), move: "R'" }));
  tap('Revenir au mouvement en cours');
  expect(heading()).toBe('Monte la face droite d’un quart de tour');
  expect(screen.getByRole('button', { name: 'C’est fait !' })).toBeTruthy();
});

test('« Perdu ? » en pleine formule propose de reprendre ou de revenir au début', () => {
  open(after(...step4, { t: 'pick', id: 'dot' }, { t: 'next' }, { t: 'next' }));
  tap('Perdu ?');
  tap('Reprendre où j’en étais');
  expect(screen.getByText('3 sur 6')).toBeTruthy();
  tap('Perdu ?');
  tap('Revenir au début de la formule');
  expect(screen.getByText('On revient en arrière')).toBeTruthy();
  expect(heading()).toBe('Descends la face droite d’un quart de tour');
  tap('C’est fait !');
  expect(heading()).toBe('Tourne la face avant d’un quart de tour vers la gauche');
  tap('C’est fait !');
  expect(screen.getByText('1 sur 6')).toBeTruthy();
});

test('« Perdu ? » depuis un choix de cas ne propose pas de défaire une formule', () => {
  open(after(...step4));
  tap('Perdu ?');
  expect(screen.queryByRole('button', { name: 'Revenir au début de la formule' })).toBeNull();
  tap(/Les deux étages du bas/);
  expect(heading()).toBe('La croix jaune');
});

test('à la reprise, le dernier mouvement fait est rappelé', () => {
  open(after(...step4, { t: 'pick', id: 'dot' }, { t: 'next' }, { t: 'home' }));
  tap('Reprendre à l’étape 4');
  expect(screen.getByText('Dernier mouvement fait : tourne la face avant d’un quart de tour vers la droite.')).toBeTruthy();
  tap('C’est fait !');
  expect(screen.queryByText(/Dernier mouvement fait/)).toBeNull();
});

test('étape 7 : le rang du coin et les avertissements restent visibles', () => {
  open(after({ t: 'goTo', step: 6, part: 0 }, { t: 'next' }));
  const normal = /Le bas .* se défaire, c’est normal/;
  const still = /garde (le cube dans la même position|la même face devant toi)/i;
  expect(screen.getByText(normal)).toBeTruthy();
  expect(screen.getByText(/Entre deux coins, ne fais tourner que le dessus/)).toBeTruthy();
  tap('Je le tiens bien');
  expect(heading()).toBe('Coin 1 sur 4');
  expect(screen.getByText(still)).toBeTruthy();
  tap(/À droite/);
  expect(screen.getByText('Coin 1 sur 4')).toBeTruthy();
  expect(screen.getByText(/fois 1 sur 2/)).toBeTruthy();
  expect(screen.getByText(normal)).toBeTruthy();
  expect(screen.getByText(still)).toBeTruthy();
  for (let i = 0; i < 8; i++) tap('C’est fait !');
  expect(screen.getByText(still)).toBeTruthy();
  tap('C’est fait !');
  expect(heading()).toBe('Coin 2 sur 4');
  expect(screen.getByText(still)).toBeTruthy();
});

test('un cube mal remonté est expliqué derrière « Aucun de ces dessins », aux étapes 4 et 6 seulement', () => {
  const explained = beginner.steps.map((_, step) => {
    const goal = after({ t: 'goTo', step, part: 0 });
    open({ ...goal, view: { v: 'none', from: { v: 'cases', step, part: 0, turns: [] } } });
    const found = screen.queryByText(/remontée à l’envers/) !== null;
    cleanup();
    return found;
  });
  expect(explained).toEqual([false, false, false, true, false, true, false]);
});

test('cube non fini : le pivot d’abord, le démontage seulement si ça recommence', () => {
  open(after({ t: 'goTo', step: 'finished', part: 0 }));
  tap('Mon cube n’est pas fini');
  expect(document.body.textContent).toContain('pivoté');
  expect(document.body.textContent).not.toMatch(/démont/i);
  cleanup();
  open({ ...ready, view: { v: 'broken', again: true }, brokenOnce: true });
  expect(document.body.textContent).toMatch(/démont/i);
});

test('marguerite : chaque dessin montre au moins une case blanche', () => {
  open(after({ t: 'goTo', step: 0, part: 0 }, { t: 'next' }));
  const cards = [...document.querySelectorAll('.card')];
  expect(cards).toHaveLength(6);
  for (const card of cards) expect(card.querySelectorAll(`[data-sticker][fill="${STICKER.W}"]`).length, card.textContent!).toBeGreaterThan(0);
});

test('« Prépare » : quand il n’y a plus de pièce à chercher, un bouton le dit et mène aux cas', () => {
  for (const [step, part] of [[0, 1], [1, 0], [2, 0]] as const) {
    open(after({ t: 'goTo', step, part }, { t: 'next' }));
    expect(heading()).toBe('Prépare ton cube');
    tap('Je n’en trouve pas');
    expect(document.querySelector('.cards')).toBeTruthy();
    cleanup();
  }
  open(after({ t: 'goTo', step: 4, part: 0 }, { t: 'next' }));
  expect(screen.queryByRole('button', { name: 'Je n’en trouve pas' })).toBeNull();
});

test('les cases à ignorer sont dites grises, jamais « claires » : le blanc compte', () => {
  open(after({ t: 'goTo', step: 0, part: 0 }, { t: 'next' }));
  expect(screen.getByText('Les cases grises ne comptent pas.')).toBeTruthy();
  expect(document.body.textContent).not.toContain('cases claires');
});

test('double appui sur « Revenir au mouvement en cours » : aucun mouvement ne saute', () => {
  open(after(...step4, { t: 'pick', id: 'dot' }));
  tap(/mouvement 4/);
  tap('Revenir au mouvement en cours');
  now += 150;
  fireEvent.click(screen.getByRole('button', { name: 'C’est fait !' }));
  expect(screen.getByText('1 sur 6')).toBeTruthy();
});

test('depuis « Perdu ? », on peut rejoindre l’accueil sans perdre sa place', () => {
  const app = open(after(...step4, { t: 'pick', id: 'dot' }, { t: 'next' }));
  tap('Perdu ?');
  tap('Aller à l’accueil');
  expect(app.view()).toEqual({ v: 'home' });
  tap('Reprendre à l’étape 4');
  expect(screen.getByText('2 sur 6')).toBeTruthy();
});

test('étape 7 : à la reprise entre deux coins, le quart de tour du dessus est rappelé', () => {
  const second = after({ t: 'goTo', step: 6, part: 0 }, { t: 'next' }, { t: 'next' }, { t: 'pick', id: 'top' }, { t: 'next' });
  const reminder = 'Dernier mouvement fait : tourne le dessus d’un quart de tour vers la gauche.';
  for (const state of [second, reduce(beginner, second, { t: 'pick', id: 'right' }), reduce(beginner, second, { t: 'pick', id: 'top' })]) {
    open(reduce(beginner, state, { t: 'home' }));
    tap('Reprendre à l’étape 7');
    expect(screen.getByText(reminder)).toBeTruthy();
    cleanup();
  }
});

/** Au moins une fois chaque écran, et chaque cas de chaque partie. */
const everyView: View[] = [
  { v: 'home' },
  { v: 'intro', page: 0 },
  { v: 'intro', page: 1 },
  { v: 'intro', page: 2 },
  { v: 'finished' },
  { v: 'broken', again: false },
  { v: 'broken', again: true },
  { v: 'lost', from: { v: 'home' } },
  ...beginner.steps.flatMap((s, step) =>
    s.parts.flatMap((p, part): View[] => {
      const spot = { step, part };
      const cases: View = { v: 'cases', ...spot, turns: [] };
      return [
        { v: 'goal', ...spot },
        ...(p.prepare ? [{ v: 'prepare' as const, ...spot }] : []),
        ...(p.corners ? [{ v: 'grip' as const, ...spot }, { v: 'cases' as const, ...spot, turns: ['right' as const] }] : []),
        cases,
        { v: 'none', from: cases },
        { v: 'lost', from: cases },
        { v: 'check', ...spot },
        ...p.cases.flatMap((c): View[] => {
          const turns = p.corners ? [c.id as 'right'] : [];
          const move = { v: 'move' as const, ...spot, caseId: c.id, rep: 0, index: 0, turns, topTurn: false };
          return [
            ...(c.place ? [{ v: 'place' as const, ...spot, caseId: c.id }] : []),
            ...(c.formula
              ? [
                  ...c.formula.moves.map((_, index) => ({ ...move, index })),
                  { ...move, v: 'undo' as const, index: c.formula.moves.length - 1 || 1 },
                  { v: 'lost' as const, from: { ...move, index: 1 } },
                ]
              : []),
            ...(p.corners ? [{ ...move, topTurn: true }] : []),
          ];
        }),
      ];
    }),
  ),
];

test('sur tous les écrans : un titre, des boutons nommés, aucune lettre de notation', () => {
  expect(everyView.length).toBeGreaterThan(150);
  for (const view of everyView)
    for (const justResumed of [false, true]) {
      render(<App guides={[beginner]} initialState={{ ...ready, view, resume: 'step' in view ? view : null, justResumed }} />);
      const where = JSON.stringify(view);
      expect(screen.getAllByRole('heading', { level: 1 }), where).toHaveLength(1);
      for (const button of screen.getAllByRole('button'))
        expect((button.getAttribute('aria-label') ?? button.textContent ?? '').trim(), where).not.toBe('');
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '');
      document.querySelectorAll('[aria-label]').forEach((el) => texts.push(el.getAttribute('aria-label')!));
      for (const text of texts) {
        expect(text, where).not.toMatch(NOTATION);
        expect(text, where).not.toContain("'");
        expect(text, where).not.toMatch(/ [!?:;»]|« /); // jamais de « ! » seul à la ligne
        expect(text, where).not.toMatch(/undefined|null|NaN|\[object/);
      }
      cleanup();
    }
}, 30_000);

test('le titre reçoit le focus à chaque changement d’écran', async () => {
  open(after(step4[0]!));
  tap('C’est parti');
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })));
});
