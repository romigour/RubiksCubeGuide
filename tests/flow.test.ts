import { beginner } from '../src/content/beginner';
import { type Action, type AppState, type View, canGoBack, canUndo, initial, reduce } from '../src/flow/flow';

const run = (state: AppState, ...actions: Action[]) => actions.reduce((s, a) => reduce(beginner, s, a), state);
const next: Action = { t: 'next' };
const at = (step: number, part = 0): AppState => run({ ...initial, introSeen: true }, { t: 'goTo', step, part });
const pick = (id: string): Action => ({ t: 'pick', id });
const times = (n: number, a: Action) => Array<Action>(n).fill(a);

test('la première fois, l’introduction ; ensuite, le but directement', () => {
  expect(run(initial, { t: 'start' }).view).toEqual({ v: 'intro', page: 0 });
  const after = run(initial, { t: 'start' }, ...times(3, next));
  expect(after.view).toEqual({ v: 'goal', step: 0, part: 0 });
  expect(after.introSeen).toBe(true);
  expect(run(after, { t: 'home' }, { t: 'start' }).view).toEqual({ v: 'goal', step: 0, part: 0 });
});

test('étape 4 de bout en bout', () => {
  let s = run(at(3), next);
  expect(s.view).toEqual({ v: 'cases', step: 3, part: 0, turns: [] });
  s = run(s, pick('line'));
  expect(s.view).toMatchObject({ v: 'place', caseId: 'line' });
  s = run(s, next);
  expect(s.view).toMatchObject({ v: 'move', index: 0, rep: 0 });
  s = run(s, ...times(5, next));
  expect(s.view).toMatchObject({ v: 'move', index: 5 });
  s = run(s, next);
  expect(s.view.v).toBe('cases');
  s = run(s, pick('done'));
  expect(s.view.v).toBe('check');
  expect(run(s, { t: 'no' }).view.v).toBe('cases');
  expect(run(s, next).view).toEqual({ v: 'goal', step: 4, part: 0 });
});

test('« Un point » n’a pas d’écran de placement', () => {
  expect(run(at(3), next, pick('dot')).view).toMatchObject({ v: 'move', index: 0 });
});

test('la préparation revient à chaque tour, et la formule se répète', () => {
  let s = run(at(1), next);
  expect(s.view.v).toBe('prepare');
  s = run(s, next, pick('white-top'), ...times(4, next));
  expect(s.view).toMatchObject({ v: 'move', rep: 1, index: 0 });
  s = run(s, ...times(8, next));
  expect(s.view.v).toBe('prepare');
});

test('étape 7 : une prise en main, quatre coins, jamais de placement ni de préparation', () => {
  const seen: string[] = [];
  let s = run(at(6), next);
  expect(s.view.v).toBe('grip');
  s = run(s, next);
  for (const id of ['top', 'right', 'front', 'top']) {
    expect(s.view.v).toBe('cases');
    s = run(s, pick(id));
    while (s.view.v === 'move') {
      seen.push(s.view.topTurn ? 'dessus' : 'formule');
      s = run(s, next);
    }
  }
  expect(s.view).toEqual({ v: 'finished' });
  expect(seen.filter((x) => x === 'dessus')).toHaveLength(4);
  expect(seen.filter((x) => x === 'formule')).toHaveLength(4 * 2 + 4 * 4);
  expect(s.resume).toBeNull();
});

test('perdu : les neuf repères ouvrent la bonne partie', () => {
  const opened = beginner.landmarks.map((l) => {
    const view = run(at(3), { t: 'lost' }, { t: 'goTo', step: l.step, part: l.part }).view;
    return 'step' in view ? beginner.steps[view.step]!.parts[view.part]!.id : view.v;
  });
  expect(opened).toEqual(['daisy', 'cross', 'corners1', 'middle', 'yellow-cross', 'align', 'place', 'turn', 'finished']);
});

test('perdu en pleine formule : reprendre, ou défaire les mouvements déjà faits', () => {
  const moving = run(at(3), next, pick('dot'), next, next, next);
  const lost = run(moving, { t: 'lost' });
  expect(canUndo(lost.view)).toBe(true);
  expect(run(lost, { t: 'keepGoing' }).view).toEqual(moving.view);
  let s = run(lost, { t: 'undo' });
  expect(s.view).toMatchObject({ v: 'undo', index: 3 });
  s = run(s, next, next);
  expect(s.view).toMatchObject({ v: 'undo', index: 1 });
  s = run(s, next);
  expect(s.view).toMatchObject({ v: 'move', index: 0, rep: 0 });
  expect(canUndo(run(s, { t: 'lost' }).view)).toBe(false);
});

test('perdu pendant un retour en arrière : on reprend là où on en était', () => {
  const undoing = run(at(3), next, pick('dot'), next, next, next, { t: 'lost' }, { t: 'undo' }, next);
  const lost = run(undoing, { t: 'lost' });
  expect(run(lost, { t: 'keepGoing' }).view).toEqual(undoing.view);
});

test('« Perdu ? » ne s’empile pas, même depuis « Aucun de ces dessins »', () => {
  const cases = run(at(3), next);
  const s = run(cases, { t: 'none' }, { t: 'lost' }, { t: 'lost' });
  expect(s.view).toEqual({ v: 'lost', from: cases.view });
});

test('retour : l’écran d’avant', () => {
  const back: Action = { t: 'back' };
  const v = (s: AppState) => s.view.v;
  expect(canGoBack(initial)).toBe(false);
  expect(v(run(at(1), back))).toBe('home');
  expect(v(run(at(1), next, back))).toBe('goal');
  expect(v(run(at(1), next, next, back))).toBe('prepare');
  expect(v(run(at(3), next, back))).toBe('goal');
  expect(v(run(at(3), next, pick('line'), back))).toBe('cases');
  expect(v(run(at(3), next, pick('line'), next, back))).toBe('place');
  expect(v(run(at(3), next, pick('dot'), back))).toBe('cases');
  expect(v(run(at(3), next, pick('done'), back))).toBe('cases');
  expect(v(run(at(6), next, back))).toBe('goal');
  expect(run(at(6), next, next, pick('right'), back).view).toEqual({ v: 'cases', step: 6, part: 0, turns: [] });
});

test('retour ne quitte jamais un mouvement commencé sans passer par « Perdu ? »', () => {
  const back: Action = { t: 'back' };
  expect(run(at(3), next, pick('dot'), next, back).view.v).toBe('lost');
  expect(run(at(1), next, next, pick('white-top'), ...times(4, next), back).view.v).toBe('lost');
  // étape 7, une fois le premier coin tourné, plus aucun écran ne recule sans prévenir
  expect(run(at(6), next, next, pick('top'), next, back).view.v).toBe('lost');
  expect(run(at(6), next, next, pick('right'), ...times(8, next), back).view.v).toBe('lost');
});

test('reprendre : exactement là où on s’était arrêté', () => {
  const moving = run(at(3), next, pick('dot'), next, next);
  const home = run(moving, { t: 'home' });
  expect(home.view).toEqual({ v: 'home' });
  const again = run(home, { t: 'resume' });
  expect(again.view).toEqual(moving.view);
  expect(again.justResumed).toBe(true);
  expect(run(again, next).justResumed).toBe(false);
  expect(run(moving, { t: 'lost' }, { t: 'home' }, { t: 'resume' }).view).toEqual(moving.view);
});

test('cube non fini : d’abord le pivot, puis le cube remonté', () => {
  const finished = run(at(0), { t: 'goTo', step: 'finished', part: 0 });
  const first = run(finished, { t: 'notFinished' });
  expect(first.view).toEqual({ v: 'broken', again: false });
  expect(run(first, next).view).toEqual({ v: 'goal', step: 0, part: 0 });
  const second = run(first, next, { t: 'goTo', step: 'finished', part: 0 }, { t: 'notFinished' });
  expect(second.view).toEqual({ v: 'broken', again: true });
  expect(run(finished, { t: 'notFinished' }, { t: 'back' }, { t: 'restart' }).brokenOnce).toBe(false);
});

test('une action sans objet ne change rien', () => {
  const s = run(at(3), next);
  for (const a of [next, { t: 'pick', id: 'inconnu' }, { t: 'undo' }, { t: 'keepGoing' }, { t: 'no' }] as Action[])
    expect(run(s, a).view).toEqual(s.view as View);
});

test('revoir ou passer l’introduction ne touche pas à la partie en cours', () => {
  const moving = run(at(3), next, pick('dot'), next);
  const intro = run(moving, { t: 'home' }, { t: 'intro' });
  for (const s of [run(intro, ...times(3, next)), run(intro, { t: 'skip' })]) {
    expect(s.view).toEqual({ v: 'home' });
    expect(run(s, { t: 'resume' }).view).toEqual(moving.view);
  }
  const firstTime = run(initial, { t: 'start' }, { t: 'skip' });
  expect(firstTime.view).toEqual({ v: 'goal', step: 0, part: 0 });
  expect(firstTime.introSeen).toBe(true);
});

test('jeter un œil à une étape depuis l’accueil garde la partie en cours, y travailler la remplace', () => {
  const moving = run(at(3), next, pick('dot'), next);
  const looking = run(moving, { t: 'home' }, { t: 'goTo', step: 5, part: 0 });
  expect(looking.view).toMatchObject({ v: 'goal', step: 5 });
  expect(run(looking, { t: 'back' }, { t: 'resume' }).view).toEqual(moving.view);
  expect(run(looking, next).resume).toMatchObject({ v: 'cases', step: 5 });
});

test('étape 7 : un appui par erreur sur « Sur le dessus » se rattrape avec Retour', () => {
  const back: Action = { t: 'back' };
  const first = run(at(6), next, next);
  expect(run(first, pick('top'), back).view).toEqual(first.view);
  const second = run(first, pick('top'), next);
  expect(run(second, pick('top'), back).view).toEqual(second.view);
  // après une vraie formule, le cube a bougé : Retour prévient
  expect(run(first, pick('right'), ...times(8, next), back).view.v).toBe('lost');
});

test('regarder ailleurs n’efface jamais la position au milieu d’une formule', () => {
  const back: Action = { t: 'back' };
  const lost: Action = { t: 'lost' };
  const moving = run(at(3), next, pick('dot'), next);
  const look: Action = { t: 'goTo', step: 5, part: 0 };
  const fromHome = run(moving, { t: 'home' }, look);
  const paths = {
    'accueil, étape, Perdu, Reprendre': run(fromHome, lost, { t: 'keepGoing' }, back),
    'accueil, étape, Perdu, Retour': run(fromHome, lost, back, back),
    'Perdu, dessin, Retour': run(moving, lost, look, back),
    'Perdu, « Tout est fini », Retour': run(moving, lost, { t: 'goTo', step: 'finished', part: 0 }, back),
    'première fois par « J’ai déjà commencé », puis les bases': run({ ...moving, introSeen: false }, { t: 'home' }, { t: 'intro' }, { t: 'skip' }),
  };
  for (const [path, state] of Object.entries(paths)) {
    expect(state.view, path).toEqual({ v: 'home' });
    expect(run(state, { t: 'resume' }).view, path).toEqual(moving.view);
  }
  // dès qu'on se met au travail, la nouvelle position compte
  expect(run(moving, lost, look, next).resume).toMatchObject({ v: 'cases', step: 5 });
});

test('un cube fini en suivant le guide ne laisse rien à reprendre', () => {
  const done = run(at(6), next, next, ...Array(4).fill([pick('top'), next]).flat());
  expect(done.view).toEqual({ v: 'finished' });
  expect(done.resume).toBeNull();
});

test('le conseil de démonter le cube attend un deuxième essai complet', () => {
  const back: Action = { t: 'back' };
  const notFinished: Action = { t: 'notFinished' };
  const finished = run(at(0), { t: 'goTo', step: 'finished', part: 0 });
  // revenir en arrière puis retoucher le bouton n'est pas un nouvel essai
  expect(run(finished, notFinished, back, notFinished).view).toEqual({ v: 'broken', again: false });
  // un nouveau départ depuis l'accueil remet le compteur à zéro
  const retried = run(finished, notFinished, next);
  expect(retried.brokenOnce).toBe(true);
  expect(run({ ...retried, resume: null }, { t: 'home' }, { t: 'start' }).brokenOnce).toBe(false);
});
