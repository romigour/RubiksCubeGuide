// L'élève littéral : il ne regarde que les mots. Une carte dont le texte dit vrai doit mener à la bonne formule.
import { expert } from '../src/content/expert';
import { intermediate } from '../src/content/intermediate';
import type { Case, Entry, Group, Guide, Part } from '../src/content/types';
import { matches } from '../src/detect/match';
import { type Color, type Cube, type Face, SOLVED, applyMoves, index, normalize, pivot, randomSource, scramble } from '../src/engine/cube';
import { type Choice, allChoices, formulaMoves, hold, playPart } from './pupil';

const at = (cube: Cube, piece: string, face: string): Color => cube[index(piece, face as Face)]!;
const colors = (cube: Cube, piece: string) => [...piece].map((f) => at(cube, piece, f)).sort().join('');
const placed = (cube: Cube, piece: string) => [...piece].every((f) => at(cube, piece, f) === at(SOLVED, piece, f));
const EDGES = ['UF', 'UR', 'UB', 'UL'];
const CORNERS = ['UFR', 'UBR', 'UBL', 'UFL'];
const MIDDLE = ['FR', 'FL', 'BR', 'BL'];
const BOTTOM = ['DFR', 'DFL', 'DBR', 'DBL'];
const turned = (cube: Cube) => [0, 1, 2, 3].map((t) => applyMoves(cube, Array(t).fill('U')));
const pivoted = (cube: Cube) => [0, 1, 2, 3].map((p) => normalize(pivot(cube, p)));

/** Coins jaunes dessus, puis combien de cases jaunes sur chaque côté. */
const yellow = (top: string, sides: Record<string, number>) => (cube: Cube) => {
  const seen = CORNERS.filter((c) => at(cube, c, 'U') === 'Y').join();
  const count = (f: string) => CORNERS.filter((c) => c.includes(f) && at(cube, c, f) === 'Y').length;
  return seen === top && Object.entries(sides).every(([f, n]) => count(f) === n);
};
const goodEdges = (edges: string) => (cube: Cube) => EDGES.filter((e) => placed(cube, e)).join() === edges;
const shows = (edges: Record<string, Color>) => (cube: Cube) => Object.entries(edges).every(([e, c]) => at(cube, e, e[1]!) === c);
const all = (...says: ((cube: Cube) => boolean)[]) => (cube: Cube) => says.every((s) => s(cube));

const cornerUp = (c: Cube) => colors(c, 'UFR') === 'GOW';
const edgeUp = (c: Cube) => EDGES.some((e) => colors(c, e) === 'GO');
const edgeIn = (c: Cube, places: string[]) => places.some((e) => colors(c, e) === 'GO');
const bothUp = (face: string) => (c: Cube) => cornerUp(c) && edgeUp(c) && at(c, 'UFR', face) === 'W';

/** Ce que veulent dire les mots de chaque carte, écrit sans regarder les dessins. Un texte changé doit être retraduit ici. */
const SAYS: Record<string, (cube: Cube) => boolean> = {
  // la face jaune, quand la croix est faite
  'Tout est jaune/': yellow(CORNERS.join(), {}),
  'Un coin, devant à gauche/Les autres jaunes : devant, à droite, au fond': yellow('UFL', { F: 1, R: 1, B: 1, L: 0 }),
  'Un coin, au fond à droite/Les autres jaunes : devant, à droite, à gauche': yellow('UBR', { F: 1, R: 1, B: 0, L: 1 }),
  'Deux coins devant/Les deux autres jaunes au fond': yellow('UFR,UFL', { B: 2 }),
  'Deux coins à droite/Un autre jaune devant, un au fond': yellow('UFR,UBR', { F: 1, B: 1 }),
  'Deux coins en diagonale/Les autres jaunes : devant et à gauche': all((c) => ['UFR,UBL', 'UBR,UFL'].some((d) => yellow(d, { F: 1, L: 1 })(c))),
  'Aucun coin/Deux jaunes devant, deux au fond': yellow('', { F: 2, B: 2 }),
  'Aucun coin/Deux jaunes à gauche, un devant, un au fond': yellow('', { L: 2, F: 1, B: 1 }),
  // le dernier étage sans phares
  'Les bords de devant et de droite/': goodEdges('UF,UR'),
  'Les bords de devant et du fond/': goodEdges('UF,UB'),
  'Les bords de droite et de gauche/': goodEdges('UR,UL'),
  'Aucun bord/Devant : la couleur de gauche. À gauche : celle de droite.': all(goodEdges(''), shows({ UF: 'R', UL: 'O' })),
  'Aucun bord/Devant : la couleur de droite. À gauche : celle de devant.': all(goodEdges(''), shows({ UF: 'O', UL: 'G' })),
  // les bords seuls
  'Tout est fini/Il reste au plus à tourner le dessus': (c) => turned(c).some((t) => placed(t, 'UF') && placed(t, 'UR') && placed(t, 'UB')),
  'Aucun, tout est fini/': (c) => EDGES.every((e) => placed(c, e)),
  'Trois bords/Celui de devant a la couleur de droite': all(goodEdges('UB'), shows({ UF: 'O' })),
  'Trois bords/Celui de devant a la couleur de gauche': all(goodEdges('UB'), shows({ UF: 'R' })),
  'Quatre bords/Chacun a la couleur d’en face': shows({ UF: 'B', UB: 'G', UR: 'R', UL: 'O' }),
  'Quatre bords/Celui de devant et celui de gauche sont échangés': all(goodEdges(''), shows({ UF: 'R', UL: 'G' })),
  // les paires : l'élève tient devant à droite la place de la paire choisie, et son coin au-dessus s'il est en haut
  'Les deux étages sont finis/': (c) => [...MIDDLE, ...BOTTOM].every((p) => placed(c, p)),
  'Blanc sur le dessus/Coin et bord en haut': bothUp('U'),
  'Blanc à droite/Coin et bord en haut': bothUp('R'),
  'Blanc devant/Coin et bord en haut': bothUp('F'),
  'Son bord est coincé au milieu/': (c) => cornerUp(c) && edgeIn(c, MIDDLE),
  'Plus de coin blanc en haut/Mais une paire n’est pas finie': (c) => CORNERS.every((p) => !colors(c, p).includes('W')) && !(placed(c, 'FR') && placed(c, 'DFR')),
  'Le bord est déjà à sa place/Le coin est au-dessus': (c) => cornerUp(c) && edgeIn(c, ['FR']),
  'Le coin est déjà à sa place/Son bord est en haut, ou juste au-dessus de lui': (c) => colors(c, 'DFR') === 'GOW' && (edgeUp(c) || edgeIn(c, ['FR'])),
  'Le bord est à une autre place/': (c) => edgeIn(c, ['FL', 'BR', 'BL']),
  'Le coin est en bas, à une autre place/': (c) => ['DFL', 'DBR', 'DBL'].some((p) => colors(c, p) === 'GOW'),
};

const cardOf = (part: Part, entry: Entry): Case | Group => (typeof entry === 'string' ? part.cases.find((c) => c.id === entry)! : entry);
const casesUnder = (part: Part, entry: Entry): Case[] =>
  typeof entry === 'string' ? [part.cases.find((c) => c.id === entry)!] : entry.entries.flatMap((e) => casesUnder(part, e));
/** Les cartes dont les mots sont vrais pour ce cube tenu ainsi. */
const trueCards = (part: Part, entries: readonly Entry[], held: Cube) =>
  entries.filter((entry) => {
    const { label, hint = '' } = cardOf(part, entry);
    const text = `${label}/${hint}`.replace(/\u00a0/g, ' ');
    expect(SAYS[text], `texte sans traduction : ${text}`).toBeDefined();
    return SAYS[text]!(held);
  });
/** Vrai si toucher cette carte mène à une formule prévue pour ce cube : tel quel, ou une fois placé comme demandé. */
const works = (part: Part, entry: Entry, held: Cube) => {
  const under = casesUnder(part, entry);
  return under.some((c) => matches(held, c)) || [...allChoices(held, part)].some(({ case: c }) => c.place && !c.seen && under.includes(c));
};
const partAt = (guide: Guide, step: number) => guide.steps[step]!.parts[0]!;
const groupAt = (part: Part, id: string) => part.entries!.find((e) => typeof e !== 'string' && e.id === id) as Group;
const entriesOf = (part: Part): readonly Entry[] => part.entries ?? part.cases.map((c) => c.id);

/** Chaque cas, tenu de chaque façon : au plus une carte dit vrai, et c'est la bonne. Renvoie les tenues où aucune ne va. */
function check(part: Part, entries: readonly Entry[], holds: (c: Case) => Cube[]) {
  const silent: string[] = [];
  for (const c of entries.flatMap((e) => casesUnder(part, e))) {
    let found = 0;
    holds(c).forEach((held, i) => {
      const cards = trueCards(part, entries, held);
      expect(cards.length, `${c.id}, tenue ${i} : ${cards.map((e) => cardOf(part, e).label).join(' et ')}`).toBeLessThanOrEqual(1);
      for (const card of cards) expect(works(part, card, held), `${c.id}, tenue ${i} : « ${cardOf(part, card).label} » ment`).toBe(true);
      if (cards.length) found++;
      else silent.push(`${c.id}/${i}`);
    });
    expect(found, c.id).toBeGreaterThan(0);
  }
  return silent;
}

test.each([
  ['intermédiaire', partAt(intermediate, 3), entriesOf(partAt(intermediate, 3))],
  ['expert', partAt(expert, 2), groupAt(partAt(expert, 2), 'shape-cross').entries],
] as const)('face jaune, %s : de quelque côté qu’on le tienne, une carte vraie est la bonne', (_name, part, entries) => {
  check(part, entries, (c) => pivoted(c.state));
});

test('dernier étage sans phares : une carte vraie est la bonne, quelle que soit la façon de tenir', () => {
  const part = partAt(expert, 3);
  // la question demande que le coin devant, à gauche, touche ses deux couleurs
  check(part, groupAt(part, 'lights-none').entries, (c) => pivoted(c.state).flatMap(turned).filter((held) => placed(held, 'UFL')));
});

test('les bords seuls : la question dit comment tenir le cube dans tous les cas', () => {
  const last = partAt(expert, 3);
  for (const [part, entries, question] of [
    [partAt(intermediate, 5), entriesOf(partAt(intermediate, 5)), partAt(intermediate, 5).question],
    [last, groupAt(last, 'lights-four').entries, groupAt(last, 'lights-four').question],
  ] as const) {
    // trois bords à placer : le bon se tient au fond
    const asked = (c: Case) => pivoted(c.state).filter((held) => EDGES.filter((e) => placed(held, e)).length !== 1 || placed(held, 'UB'));
    const silent = check(part, entries, asked);
    expect(new Set(silent.map((s) => s.split('/')[0]))).toEqual(new Set(['edges-next']));
    expect(question).toMatch(/Trois.*au fond.*Quatre.*pivoter.*d’un quart de tour/);
  }
});


const crossed = (moves: ReturnType<typeof scramble>) =>
  intermediate.steps[0]!.parts.reduce((cube, part) => playPart(cube, part), applyMoves(SOLVED, moves));

test.each([intermediate, expert])('paires : pour chaque paire qu’on peut choisir, au moins une carte dit vrai, et aucune ne ment', (guide) => {
  const random = randomSource(31);
  const part = partAt(guide, 1);
  for (let i = 0; i < 150; i++) {
    const start = crossed(scramble(random));
    for (const facing of pivoted(start)) {
      if (placed(facing, 'FR') && placed(facing, 'DFR')) continue;
      const up = turned(facing).find(cornerUp);
      // à l'intermédiaire, on cherche un coin en haut ; il n'y a autre chose à faire que s'il n'y en a plus
      if (guide === intermediate && !up && CORNERS.some((c) => colors(facing, c).includes('W'))) continue;
      const held = up ?? facing;
      const cards = trueCards(part, entriesOf(part), held);
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) expect(works(part, card, held), `« ${cardOf(part, card).label} » ment`).toBe(true);
    }
  }
});

test.each([intermediate, expert])('paires : en gardant la même paire, aucun choix ne tourne en rond', (guide) => {
  const random = randomSource(32);
  const part = partAt(guide, 1);
  const isSolved = (cube: Cube, pair: string) => {
    const facing = [0, 1, 2, 3].map((p) => pivot(cube, p)).find((h) => [at(h, 'F', 'F'), at(h, 'R', 'R')].sort().join('') === pair)!;
    return placed(normalize(facing), 'FR') && placed(normalize(facing), 'DFR');
  };
  /** Les cas de cette paire-là : sa place est devant à droite, ou la pièce coincée est l'une des siennes. */
  const ofPair = ({ case: c, held }: Choice, pair: string) => {
    if (c.done) return false;
    if (c.id === 'edge-stuck') return colors(held, 'FR') === pair;
    if (c.id === 'corner-stuck') return colors(held, 'DFR').replace('W', '') === pair;
    return [at(held, 'F', 'F'), at(held, 'R', 'R')].sort().join('') === pair;
  };
  let worst = 0;
  const explore = (cube: Cube, pair: string, turns: number) => {
    worst = Math.max(worst, turns);
    if (turns > 5) throw new Error(`la paire ${pair} n’est toujours pas finie après ${turns} formules`);
    if (isSolved(cube, pair)) return;
    const seen = new Set<string>();
    for (const choice of allChoices(cube, part)) {
      if (!ofPair(choice, pair)) continue;
      const after = applyMoves(hold(choice.held, choice.case), formulaMoves(choice.case));
      const key = pivoted(after).map((c) => c.join('')).sort()[0]!;
      if (seen.has(key)) continue;
      seen.add(key);
      explore(after, pair, turns + 1);
    }
    // à l'intermédiaire, une paire coincée attend qu'il n'y ait plus de coin blanc en haut
    if (guide === expert) expect(seen.size).toBeGreaterThan(0);
  };
  for (let i = 0; i < 25; i++) for (const pair of ['GO', 'BO', 'BR', 'GR']) explore(crossed(scramble(random)), pair, 0);
  expect(worst).toBeGreaterThan(1);
  for (const c of part.cases.filter((one) => one.id.endsWith('stuck'))) expect(c.place!.join(' '), c.id).toContain('même paire');
});

test('croix de l’expert : quel que soit l’ordre où l’on traite les bords, on finit', () => {
  const part = partAt(expert, 0);
  const kinds = [['top-up', 'top-side'], ['mid-right-match', 'mid-left-match', 'mid-right-other', 'mid-left-other'], ['bottom-front'], ['bottom-other']];
  const orders = kinds.flatMap((a) => kinds.flatMap((b) => kinds.flatMap((c) => kinds.map((d) => [a, b, c, d])))).filter((o) => new Set(o).size === 4);
  expect(orders).toHaveLength(24);
  const random = randomSource(33);
  const starts = Array.from({ length: 40 }, () => applyMoves(SOLVED, scramble(random)));
  for (const order of orders)
    for (const start of starts) {
      let cube = start;
      for (let turn = 0; ; turn++) {
        const choices = [...allChoices(cube, part)];
        if (choices.some((c) => c.case.done)) break;
        const next = order.flatMap((kind) => choices.filter((c) => kind.includes(c.case.id)))[0]!;
        if (turn > 25) throw new Error(`en boucle : ${order.map((k) => k[0]).join(' > ')}, sur ${next.case.id}`);
        cube = applyMoves(hold(next.held, next.case), formulaMoves(next.case));
      }
    }
  expect(part.question).toContain('d’abord en haut');
});

test('la légende des cases grises ne contredit pas la question', () => {
  const face = partAt(expert, 2);
  const groups = (entries: readonly Entry[]): Group[] => entries.flatMap((e) => (typeof e === 'string' ? [] : [e, ...groups(e.entries)]));
  const notYellow = 'En gris : tout ce qui n’est pas jaune.';
  const corners = 'Les coins gris ne comptent pas encore.';
  const clean = (text?: string) => text?.replace(/\u00a0/g, ' ');
  for (const g of groups(face.entries!)) expect(clean(g.greys), g.id).toBe(notYellow);
  expect(clean(partAt(intermediate, 3).greys)).toBe(notYellow);
  expect([clean(face.greys), clean(partAt(intermediate, 2).greys)]).toEqual([corners, corners]);
});

test('expert : un coin tourné est expliqué, et la fin dit de tourner le dessus', () => {
  expect(partAt(expert, 2).impossible).toContain('un coin a été tourné sur lui-même');
  expect(partAt(expert, 3).check.text).toMatch(/^Tourne le dessus/);
});
