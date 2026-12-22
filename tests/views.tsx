// Ouvre un écran après l'autre et vérifie ce qui doit être vrai partout.
import { cleanup, render, screen } from '@testing-library/preact';
import { App } from '../src/app';
import type { Entry, Guide } from '../src/content/types';
import type { AppState, View } from '../src/flow/flow';
import { NOTATION } from './strings';

/** Tous les chemins de questions d'une partie. */
const pathsIn = (entries: readonly Entry[]): string[][] =>
  entries.flatMap((e) => (typeof e === 'string' ? [] : [[e.id], ...pathsIn(e.entries).map((rest) => [e.id, ...rest])]));

/** Au moins une fois chaque écran, et chaque cas de chaque partie. */
export const everyView = (guide: Guide, allMoves = true): View[] => [
  { v: 'home' },
  { v: 'intro', page: 0 },
  { v: 'intro', page: 1 },
  { v: 'intro', page: 2 },
  { v: 'finished' },
  { v: 'broken', again: false },
  { v: 'broken', again: true },
  { v: 'lost', from: { v: 'home' } },
  ...guide.steps.flatMap((s, step) =>
    s.parts.flatMap((p, part): View[] => {
      const spot = { step, part };
      const cases: View = { v: 'cases', ...spot, turns: [] };
      return [
        { v: 'goal', ...spot },
        ...(p.prepare ? [{ v: 'prepare' as const, ...spot }] : []),
        ...(p.corners ? [{ v: 'grip' as const, ...spot }, { v: 'cases' as const, ...spot, turns: ['right' as const] }] : []),
        cases,
        { v: 'none', from: cases },
        ...pathsIn(p.entries ?? []).flatMap((path): View[] => [{ ...cases, path }, { v: 'none', from: { ...cases, path } }]),
        { v: 'lost', from: cases },
        { v: 'check', ...spot },
        ...p.cases.flatMap((c): View[] => {
          const turns = p.corners ? [c.id as 'right'] : [];
          const move = { v: 'move' as const, ...spot, caseId: c.id, rep: 0, index: 0, turns, topTurn: false };
          return [
            ...(c.place ? [{ v: 'place' as const, ...spot, caseId: c.id }] : []),
            ...(c.formula
              ? [
                  ...c.formula.moves.map((_, index) => ({ ...move, index })).filter((m) => allMoves || m.index === 0),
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

/** Un titre, des boutons nommés, aucune lettre de notation, une typographie propre. */
export function checkViews(guides: readonly Guide[], ready: AppState, views: readonly View[]) {
  for (const view of views)
    for (const justResumed of [false, true]) {
      render(<App guides={guides} initialState={{ ...ready, view, resume: 'step' in view ? view : null, justResumed }} />);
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
}
