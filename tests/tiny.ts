// Un guide minuscule à questions en cascade, pour tester le parcours sans dépendre d'un vrai contenu.
import { beginner } from '../src/content/beginner';
import type { Guide } from '../src/content/types';

const cross = beginner.steps[3]!.parts[0]!;
const [dot, angle, line, done] = cross.cases;

export const tiny: Guide = {
  ...beginner,
  id: 'tiny',
  title: 'Minuscule',
  steps: [
    {
      title: 'Une étape',
      parts: [
        {
          ...cross,
          cases: [dot!, { ...angle!, ends: true }, line!, done!],
          entries: [
            'done',
            {
              id: 'branches',
              label: 'Deux branches',
              picture: { state: angle!.state, look: 'top' },
              question: 'Forment-elles un angle ?',
              entries: ['angle', { id: 'no', label: 'Non', picture: { state: line!.state, look: 'top' }, question: 'Alors ?', entries: ['line'] }],
            },
            'dot',
          ],
        },
      ],
    },
  ],
  landmarks: [],
};
