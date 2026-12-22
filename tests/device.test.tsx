// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { App } from '../src/app';
import { beginner } from '../src/content/beginner';
import { useBackButton } from '../src/device/backButton';
import { useWakeLock } from '../src/device/wakeLock';
import { type Action, type AppState, type View, initial, reduce } from '../src/flow/flow';
import { KEY, load, save } from '../src/flow/storage';

vi.mock('../src/cube3d/scene', () => ({ createScene: () => null }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const run = (state: AppState, ...actions: Action[]) => actions.reduce((s, a) => reduce(beginner, s, a), state);
const next: Action = { t: 'next' };
const at = (step: number, part = 0) => run({ ...initial, introSeen: true }, { t: 'goTo', step, part });
const reopen = (state: AppState) => {
  save(state);
  return load([beginner]);
};

describe('progression', () => {
  test('fermer en pleine formule puis « Reprendre » : même mouvement, avec le rappel', () => {
    const moving = run(at(3), next, { t: 'pick', id: 'dot' }, next, next);
    const opened = reopen(moving);
    expect(opened.view).toEqual({ v: 'home' });
    render(<App guides={[beginner]} initialState={opened} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre à l’étape 4' }));
    expect(screen.getByText('3 sur 6')).toBeTruthy();
    expect(screen.getByText(/Dernier mouvement fait/)).toBeTruthy();
  });

  test('chaque écran de travail se retrouve à l’identique', () => {
    const views: View[] = [];
    const visit = (state: AppState) => {
      if ('step' in state.view) views.push(state.view);
      return state;
    };
    for (const [step, s] of beginner.steps.entries())
      for (const [part, p] of s.parts.entries()) {
        let state = visit(at(step, part));
        while (state.view.v !== 'cases') state = visit(run(state, next));
        for (const c of p.cases) {
          let playing = visit(run(state, { t: 'pick', id: c.id }));
          if (playing.view.v === 'move') visit(run(playing, next, { t: 'lost' }, { t: 'undo' }));
          for (let i = 0; i < 40 && ['place', 'move'].includes(playing.view.v); i++) playing = visit(run(playing, next));
        }
      }
    expect(views.length).toBeGreaterThan(150);
    for (const view of views) expect(reopen({ ...at(0), view, resume: view }).resume, JSON.stringify(view)).toEqual(view);
  });

  const broken = (view: object) => JSON.stringify({ resume: view, introSeen: true, brokenOnce: false });
  const move = { v: 'move', step: 3, part: 0, caseId: 'dot', rep: 0, index: 0, turns: [], topTurn: false };
  test.each([
    '{',
    'null',
    '[]',
    '3',
    '{"v":9}',
    broken({ v: 'move', step: 99 }),
    broken({ ...move, step: -1 }),
    broken({ ...move, step: 1.5 }),
    broken({ ...move, part: 1 }),
    broken({ ...move, caseId: 'disparu' }),
    broken({ ...move, caseId: 'done' }),
    broken({ ...move, rep: 1 }),
    broken({ ...move, index: 6 }),
    broken({ ...move, index: '2' }),
    broken({ ...move, v: 'undo' }),
    broken({ ...move, turns: undefined }),
    broken({ ...move, topTurn: true }),
    broken({ ...move, step: 6, caseId: 'right', turns: ['front'] }),
    broken({ v: 'cases', step: 6, part: 0, turns: ['top', 'top', 'top', 'top'] }),
    broken({ v: 'cases', step: 3, part: 0, turns: ['top'] }),
    broken({ v: 'grip', step: 0, part: 0 }),
    broken({ v: 'prepare', step: 0, part: 0 }),
    broken({ v: 'place', step: 3, part: 0, caseId: 'dot' }),
    broken({ v: 'lost', from: move }),
    broken({ v: 'danse', step: 0, part: 0 }),
  ])('progression illisible %s : accueil normal', (text) => {
    localStorage.setItem(KEY, text);
    const state = load([beginner]);
    expect(state.view).toEqual({ v: 'home' });
    expect(state.resume).toBeNull();
    render(<App guides={[beginner]} initialState={state} />);
    expect(screen.getByRole('button', { name: 'Commencer' })).toBeTruthy();
  });

  test('une position illisible ne fait pas revoir l’introduction', () => {
    localStorage.setItem(KEY, broken({ v: 'move', step: 99 }));
    expect(load([beginner]).introSeen).toBe(true);
  });

  test('stockage interdit : l’application marche sans mémoire', () => {
    const forbidden = () => {
      throw new DOMException('interdit', 'SecurityError');
    };
    const store = { getItem: forbidden, setItem: forbidden } as unknown as Storage;
    expect(load([beginner], () => store)).toEqual(initial);
    expect(load([beginner], forbidden)).toEqual(initial);
    expect(() => save(at(3), () => store)).not.toThrow();
    expect(() => save(at(3), forbidden)).not.toThrow();
  });
});

/** Un historique de navigateur : revenir avant la première entrée, c'est quitter l'application. */
class FakeHistory {
  entries: unknown[] = [null];
  at = 0;
  left = false;
  get state() {
    return this.entries[this.at];
  }
  pushState(state: unknown) {
    this.entries = [...this.entries.slice(0, this.at + 1), state];
    this.at++;
  }
  go(by: number) {
    if (this.at + by < 0) this.left = true;
    else {
      this.at += by;
      window.dispatchEvent(new Event('popstate'));
    }
  }
}

describe('bouton retour du téléphone', () => {
  const Screens = ({ depth, onBack }: { depth: number; onBack: () => void }) => {
    useBackButton(depth > 0, onBack);
    return null;
  };
  /** Une application de quelques écrans empilés, et son bouton retour. */
  const start = (depth: number, history = new FakeHistory()) => {
    vi.stubGlobal('history', history);
    const app = { depth };
    const draw = () => <Screens depth={app.depth} onBack={() => ((app.depth -= 1), view.rerender(draw()))} />;
    const view = render(draw());
    const go = (to: number) => {
      app.depth = to;
      act(() => view.rerender(draw()));
      fireEvent.click(window.document.body);
    };
    const back = () => act(() => history.go(-1));
    return { app, history, go, back };
  };

  test('écran précédent à chaque appui, puis sortie depuis l’accueil', () => {
    const { app, history, go, back } = start(0);
    go(1);
    go(2);
    back();
    expect(app.depth).toBe(1);
    back();
    expect(app.depth).toBe(0);
    expect(history.left).toBe(false);
    back();
    expect(history.left).toBe(true);
  });

  test('plusieurs retours de suite sans toucher l’écran, même longtemps', () => {
    const { app, history, go, back } = start(0);
    go(12);
    for (let i = 0; i < 12; i++) back();
    expect(app.depth).toBe(0);
    expect(history.left).toBe(false);
  });

  test('revenu à l’accueil par la flèche de l’écran, un seul retour suffit pour sortir', () => {
    const { history, go, back } = start(0);
    go(3);
    go(0);
    expect(history.at).toBe(0);
    back();
    expect(history.left).toBe(true);
  });

  test('l’historique ne grossit pas au fil des appuis', () => {
    const { history, go } = start(0);
    for (let i = 1; i < 60; i++) go(i);
    expect(history.entries.length).toBeLessThan(10);
  });

  test('page rechargée au milieu : l’accueil repart d’un historique propre', () => {
    const { history, go } = start(0);
    go(2);
    cleanup();
    const again = start(0, history);
    expect(history.at).toBe(0);
    again.back();
    expect(history.left).toBe(true);
  });
});

describe('écran allumé', () => {
  const Awake = ({ active }: { active: boolean }) => (useWakeLock(active), null);
  const flush = () => act(async () => void (await Promise.resolve()));
  const phone = () => {
    const locks: { release: ReturnType<typeof vi.fn> }[] = [];
    const request = vi.fn(async () => {
      const lock = { release: vi.fn(async () => {}) };
      locks.push(lock);
      return lock;
    });
    vi.stubGlobal('navigator', { wakeLock: { request } });
    return { locks, request };
  };

  test('demandé pendant une étape, rendu ensuite', async () => {
    const { locks, request } = phone();
    const { rerender } = render(<Awake active={false} />);
    await flush();
    expect(request).not.toHaveBeenCalled();
    rerender(<Awake active />);
    await flush();
    expect(request).toHaveBeenCalledWith('screen');
    rerender(<Awake active={false} />);
    await flush();
    expect(locks[0]!.release).toHaveBeenCalled();
  });

  test('redemandé au retour sur la page', async () => {
    const { request } = phone();
    render(<Awake active />);
    await flush();
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
  });

  test('absent ou refusé : rien ne casse', async () => {
    vi.stubGlobal('navigator', {});
    render(<Awake active />);
    await flush();
    cleanup();
    vi.stubGlobal('navigator', { wakeLock: { request: () => Promise.reject(new Error('refusé')) } });
    render(<Awake active />);
    await flush();
  });
});
