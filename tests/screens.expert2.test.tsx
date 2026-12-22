// @vitest-environment happy-dom
import { beginner } from '../src/content/beginner';
import { expert } from '../src/content/expert';
import { intermediate } from '../src/content/intermediate';
import { initial } from '../src/flow/flow';
import { checkViews, everyView } from './views';

vi.mock('../src/cube3d/scene', () => ({ createScene: () => null }));

const GUIDES = [beginner, intermediate, expert];

test('expert, écrans impairs : un titre, des boutons nommés, aucune lettre', () => {
  const views = everyView(expert, false);
  expect(views.length).toBeGreaterThan(300);
  checkViews(GUIDES, { ...initial, introSeen: true, level: 'expert' }, views.filter((_, i) => i % 2 === 1));
}, 30_000);
