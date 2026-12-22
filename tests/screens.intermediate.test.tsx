// @vitest-environment happy-dom
import { beginner } from '../src/content/beginner';
import { expert } from '../src/content/expert';
import { intermediate } from '../src/content/intermediate';
import { initial } from '../src/flow/flow';
import { checkViews, everyView } from './views';

vi.mock('../src/cube3d/scene', () => ({ createScene: () => null }));

const GUIDES = [beginner, intermediate, expert];

test('intermédiaire, tous les écrans : un titre, des boutons nommés, aucune lettre', () => {
  const views = everyView(intermediate, false);
  expect(views.length).toBeGreaterThan(100);
  checkViews(GUIDES, { ...initial, introSeen: true, level: 'intermediate' }, views);
}, 30_000);
