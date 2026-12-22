import { beginner } from '../src/content/beginner';
import { type Action, type AppState, type View, initial, questionAt, reduce } from '../src/flow/flow';
import { KEY, load, save } from '../src/flow/storage';
import { tiny } from './tiny';

const run = (state: AppState, ...actions: Action[]) => actions.reduce((s, a) => reduce(tiny, s, a), state);
const next: Action = { t: 'next' };
const back: Action = { t: 'back' };
const pick = (id: string): Action => ({ t: 'pick', id });
const ready: AppState = { ...initial, introSeen: true };
const cases = run(ready, { t: 'start' }, next);
const part = tiny.steps[0]!.parts[0]!;

/** Un stockage en mémoire, le même d'un appel à l'autre. */
const memory = (text?: string) => {
  const data = new Map(text === undefined ? [] : [[KEY, text]]);
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) } as unknown as Storage;
  return () => store;
};

test('une question dit ce qu’on demande, ses cartes, et les réponses déjà données', () => {
  expect(questionAt(part)).toMatchObject({ question: part.question, labels: [] });
  expect(questionAt(part)!.entries.map((e) => (typeof e === 'string' ? e : e.id))).toEqual(['done', 'branches', 'dot']);
  expect(questionAt(part, ['branches', 'no'])).toEqual({ question: 'Alors ?', entries: ['line'], labels: ['Deux branches', 'Non'] });
  expect(questionAt(part, ['ailleurs'])).toBeNull();
  // sans questions en cascade, tous les cas sont proposés
  const plain = beginner.steps[3]!.parts[0]!;
  expect(questionAt(plain)!.entries).toEqual(['dot', 'angle', 'line', 'done']);
});

test('une carte peut ouvrir une question plus précise ; retour revient d’une question à la fois', () => {
  const deep = run(cases, pick('branches'), pick('no'));
  expect(deep.view).toMatchObject({ v: 'cases', path: ['branches', 'no'] });
  expect(run(deep, back).view).toMatchObject({ v: 'cases', path: ['branches'] });
  expect(run(deep, back, back).view).toEqual(cases.view);
  expect(run(deep, back, back, back).view.v).toBe('goal');
});

test('on ne choisit que ce que la question propose', () => {
  expect(run(cases, pick('angle')).view).toEqual(cases.view);
  expect(run(cases, pick('dot')).view).toMatchObject({ v: 'move', caseId: 'dot' });
});

test('retour depuis le placement ou le premier mouvement : la même question', () => {
  const placed = run(cases, pick('branches'), pick('no'), pick('line'));
  expect(placed.view).toMatchObject({ v: 'place', caseId: 'line' });
  expect(run(placed, back).view).toMatchObject({ v: 'cases', path: ['branches', 'no'] });
  expect(run(placed, next, back, back).view).toMatchObject({ v: 'cases', path: ['branches', 'no'] });
});

test('après une formule, on repart de la première question', () => {
  const played = run(cases, pick('branches'), pick('no'), pick('line'), next, ...Array<Action>(6).fill(next));
  expect(played.view).toEqual(cases.view);
});

test('une formule qui finit la partie mène à la vérification ; la dernière vérification finit le cube', () => {
  const played = run(cases, pick('branches'), pick('angle'), next, ...Array<Action>(6).fill(next));
  expect(played.view).toEqual({ v: 'check', step: 0, part: 0 });
  expect(run(played, { t: 'no' }).view).toEqual(cases.view);
  const finished = run(played, next);
  expect(finished.view).toEqual({ v: 'finished' });
  expect(finished.resume).toBeNull();
});

test('« Aucun de ces dessins » en profondeur : regarder encore, ou revoir la réponse d’avant', () => {
  const none = run(cases, pick('branches'), pick('no'), { t: 'none' });
  expect(run(none, { t: 'keepGoing' }).view).toMatchObject({ v: 'cases', path: ['branches', 'no'] });
  expect(run(none, { t: 'up' }).view).toMatchObject({ v: 'cases', path: ['branches'] });
  expect(run(cases, { t: 'none' }, { t: 'up' }).view).toEqual(cases.view);
});

test('chaque niveau garde sa position', () => {
  const moving = run(cases, pick('dot'), next, next);
  const elsewhere = run(moving, { t: 'home' }, { t: 'level', id: 'tiny' });
  expect(elsewhere).toMatchObject({ level: 'tiny', view: { v: 'home' }, resume: null, introSeen: false, brokenOnce: false });
  const working = run(elsewhere, { t: 'start' }, next, next);
  const returned = run(working, { t: 'level', id: 'beginner' });
  expect(returned.resume).toEqual(moving.view);
  expect(run(returned, { t: 'level', id: 'tiny' }).resume).toEqual(working.view);
  expect(run(returned, { t: 'level', id: 'beginner' }).resume).toEqual(moving.view);
});

test('un nouveau niveau montre d’abord ses gestes, une seule fois', () => {
  const elsewhere = run(ready, { t: 'level', id: 'tiny' });
  const gestures = run(elsewhere, { t: 'start' });
  expect(gestures.view).toEqual({ v: 'intro', page: 2 });
  for (const leave of [next, { t: 'skip' } as Action]) {
    const started = run(gestures, leave);
    expect(started.view).toEqual({ v: 'goal', step: 0, part: 0 });
    expect(run(started, { t: 'home' }, { t: 'start' }).view).toEqual({ v: 'goal', step: 0, part: 0 });
    const store = memory();
    save(run(started, { t: 'level', id: 'beginner' }), store);
    const opened = load([beginner, tiny], store);
    expect(run(opened, { t: 'start' }).view).toEqual({ v: 'goal', step: 0, part: 0 });
    expect(run(opened, { t: 'level', id: 'tiny' }, { t: 'start' }).view).toEqual({ v: 'goal', step: 0, part: 0 });
  }
  // quelqu'un qui commence directement par ce niveau lit toutes les bases
  expect(run(initial, { t: 'level', id: 'tiny' }, { t: 'start' }).view).toEqual({ v: 'intro', page: 0 });
});

test('tout se retrouve à la réouverture : le niveau, sa position et celle des autres', () => {
  const store = memory();
  const inBeginner = [{ t: 'goTo', step: 3, part: 0 }, next, pick('dot'), next].reduce((s, a) => reduce(beginner, s, a as Action), ready);
  const there = run(inBeginner, { t: 'level', id: 'tiny' }, { t: 'start' }, next, next, pick('branches'), pick('no'));
  save(there, store);
  const opened = load([beginner, tiny], store);
  expect(opened).toMatchObject({ level: 'tiny', view: { v: 'home' }, resume: there.view, introSeen: true });
  expect(run(opened, { t: 'level', id: 'beginner' }).resume).toEqual(inBeginner.view);
});

test('la progression enregistrée par la première version se reprend au débutant', () => {
  const view = { v: 'move', step: 3, part: 0, caseId: 'dot', rep: 0, index: 2, turns: [], topTurn: false };
  const opened = load([beginner, tiny], memory(JSON.stringify({ resume: view, introSeen: true, brokenOnce: true })));
  expect(opened).toMatchObject({ level: 'beginner', resume: view, introSeen: true, brokenOnce: true });
  const looking = { v: 'cases', step: 3, part: 0, turns: [] };
  expect(load([beginner], memory(JSON.stringify({ resume: looking, introSeen: true }))).resume).toEqual(looking);
});

test('un niveau ou une question inconnus ne bloquent rien', () => {
  const saved = (resume: unknown, more: object = {}) => load([beginner, tiny], memory(JSON.stringify({ resume, introSeen: true, level: 'tiny', ...more })));
  const asked = { v: 'cases', step: 0, part: 0, turns: [], path: ['branches'] };
  expect(saved(asked).resume).toEqual(asked);
  expect(saved({ ...asked, path: ['ailleurs'] }).resume).toBeNull();
  expect(saved({ ...asked, path: 'branches' }).resume).toBeNull();
  expect(saved({ v: 'place', step: 0, part: 0, caseId: 'line', path: ['branches'] }).resume).toBeNull();
  expect(saved(asked, { level: 'disparu' })).toMatchObject({ level: 'beginner', resume: null });
  expect(saved(asked, { others: 7 }).others).toEqual({});
  expect(saved(asked, { others: { beginner: { resume: { v: 'move', step: 99 } }, disparu: { resume: asked } } }).others).toEqual({
    beginner: { resume: null, introSeen: false, brokenOnce: false },
  });
});

test('changer de niveau ramène toujours à l’accueil', () => {
  const view: View = run(cases, pick('dot'), next, { t: 'level', id: 'autre' }).view;
  expect(view).toEqual({ v: 'home' });
});
