// Le guide débutant : une méthode par couches, le centre jaune toujours en haut.
// Chaque état de cube est calculé, jamais saisi case par case.
import { type Color, type Cube, type Face, SOLVED, applyMoves, index, invert, paint, parse } from '../engine/cube';
import type { Case, Formula, Guide } from './types';

/* ---------- États ---------- */

const CENTERS: Cube = SOLVED.map((color, i) => (i % 9 === 4 ? color : 'X'));
const stickers = (piece: string) => [...piece].map((face) => [`${piece}.${face}`, index(piece, face as Face)] as const);

/** Un cube grisé où seules ces pièces sont à leur place, avec leurs couleurs. */
const keep = (...pieces: string[]): Cube =>
  paint(CENTERS, Object.fromEntries(pieces.flatMap(stickers).map(([address, i]) => [address, SOLVED[i]!])));
const mark = (cube: Cube, ...pieces: string[]): Cube =>
  paint(cube, Object.fromEntries(pieces.flatMap(stickers).map(([address]) => [address, 'K' as Color])));

const CROSS = ['DF', 'DR', 'DB', 'DL'];
const FLOOR1 = [...CROSS, 'DFR', 'DFL', 'DBR', 'DBL'];
const FLOOR2 = [...FLOOR1, 'FR', 'FL', 'BR', 'BL'];
const TOP_EDGES = ['UF', 'UR', 'UB', 'UL'];
const TOP_CORNERS = ['UFR', 'UBR', 'UBL', 'UFL'];

const daisy = paint(CENTERS, { 'UF.U': 'W', 'UR.U': 'W', 'UB.U': 'W', 'UL.U': 'W' });
const cross = keep(...CROSS);
const floor1 = keep(...FLOOR1);
const floor2 = keep(...FLOOR2);
const yellowCross = paint(floor2, { 'UF.U': 'Y', 'UR.U': 'Y', 'UB.U': 'Y', 'UL.U': 'Y' });
const aligned = keep(...FLOOR2, ...TOP_EDGES);
const placed = mark(aligned, ...TOP_CORNERS);

/** L'état qui mène au but quand on joue la formule ce nombre de fois. */
const before = (goal: Cube, f: Formula, times = 1): Cube =>
  applyMoves(goal, invert(Array.from({ length: times }, () => f.moves).flat()));

/* ---------- Conditions ---------- */

const color = (cube: Cube, address: string) => {
  const [piece, face] = address.split('.');
  return cube[index(piece!, face as Face)];
};
const free = (address: string) => (cube: Cube) => color(cube, address) !== 'W';
const has = (cube: Cube, piece: string, wanted: Color) => [...piece].some((f) => cube[index(piece, f as Face)] === wanted);
const isSolved = (cube: Cube, piece: string) =>
  [...piece].every((f) => cube[index(piece, f as Face)] === SOLVED[index(piece, f as Face)]);
/** Les trois couleurs du coin sont celles des trois faces qu'il touche, même s'il est mal tourné. */
const isPlaced = (cube: Cube, piece: string) =>
  [...piece].every((f) => has(cube, piece, SOLVED[index(piece, f as Face)]!));
const placedCorners = (cube: Cube) => TOP_CORNERS.filter((c) => isPlaced(cube, c)).join();

/* ---------- Formules ---------- */

const formula = (id: string, moves: string, tip?: string, angle: Formula['angle'] = 'right'): Formula => ({
  id,
  moves: parse(moves),
  angle,
  ...(tip ? { tip } : {}),
});

const petalRight = formula('petal-right', 'R');
const petalLeft = formula('petal-left', "L'", undefined, 'left');
const petalFloor = formula('petal-floor', 'F2');
const petalFront = formula('petal-front', "F' U' R U");
const petalTop = formula('petal-top', "F U' R U");
const drop = formula('drop', 'F2');
const elevator = formula('elevator', "R U R' U'", 'Astuce : dis « monte, tourne, descends, tourne » à voix haute, ça aide à retenir.');
const slideRight = formula('slide-right', "U R U' R' U' F' U F");
const slideLeft = formula('slide-left', "U' L' U L U F U' F'", undefined, 'left');
const yellow = formula('yellow', "F R U R' U' F'", 'Astuce : la face avant ouvre la formule, et c’est elle qui la referme.');
const align = formula('align', "R U R' U R U2 R' U");
const swap = formula('swap', "U R U' L' U R' U' L");
const twist = formula('twist', "R' D' R D", 'Astuce : la face droite et le dessous jouent chacun leur tour.');

/* ---------- Cas ---------- */

const act = (id: string, label: string, state: Cube, f: Formula, more: Partial<Case> = {}): Case => ({
  id,
  label,
  state,
  formula: f,
  times: 1,
  ...more,
});
const done = (label: string, state: Cube, more: Partial<Case> = {}): Case => ({
  id: 'done',
  label,
  state,
  times: 0,
  done: true,
  ...more,
});

export const beginner: Guide = {
  id: 'beginner',
  title: 'Débutant',
  summary: 'Une méthode simple, un mouvement à la fois.',
  gestures: parse("R R' U U' F F'"),
  broken: {
    first: [
      'Le plus souvent, le cube a pivoté dans la main pendant la dernière étape. Ça arrive à tout le monde.',
      'On reprend à l’étape 1. Tu connais déjà les gestes, ça ira plus vite.',
    ],
    again: [
      'Si le cube n’a pas pivoté cette fois, il a sans doute été remonté à l’envers un jour. Aucune méthode ne peut alors le finir.',
      'Démonte-le, remonte-le fini, puis mélange-le.',
    ],
  },
  steps: [
    {
      title: 'La croix blanche',
      parts: [
        {
          id: 'daisy',
          title: 'La marguerite',
          ground: 'white',
          goal: {
            text: [
              'On commence par une fleur : quatre pétales blancs autour du centre jaune.',
              'Ne regarde que les bords, les pièces qui ont deux couleurs.',
            ],
            state: daisy,
            look: 'right',
          },
          question: 'Cherche un bord blanc. Fais pivoter ton cube jusqu’à voir un de ces dessins.',
          look: 'right',
          free: ['pivot', 'top'],
          cases: [
            done('Quatre pétales !', daisy),
            act('middle-right', 'Au milieu, à droite', paint(CENTERS, { 'FR.F': 'W' }), petalRight, {
              when: free('UR.U'),
              place: ['Garde ce blanc devant toi.', 'Tourne le dessus pour qu’il n’y ait pas de pétale à droite.'],
            }),
            act('middle-left', 'Au milieu, à gauche', paint(CENTERS, { 'FL.F': 'W' }), petalLeft, {
              when: free('UL.U'),
              place: ['Garde ce blanc devant toi.', 'Tourne le dessus pour qu’il n’y ait pas de pétale à gauche.'],
            }),
            act('bottom-down', 'En bas, blanc vers le sol', paint(CENTERS, { 'DF.D': 'W' }), petalFloor, {
              look: 'below',
              when: free('UF.U'),
              place: ['Garde cette pièce devant toi.', 'Tourne le dessus pour qu’il n’y ait pas de pétale devant.'],
            }),
            act('bottom-front', 'En bas, blanc face à toi', paint(CENTERS, { 'DF.F': 'W' }), petalFront, {
              when: free('UF.U'),
              place: ['Garde ce blanc devant toi.', 'Tourne le dessus pour qu’il n’y ait pas de pétale devant.'],
            }),
            act('top-front', 'En haut, blanc face à toi', paint(CENTERS, { 'UF.F': 'W' }), petalTop),
          ],
          check: { text: 'Le centre jaune a quatre pétales blancs autour de lui.', state: daisy, look: 'right' },
        },
        {
          id: 'cross',
          title: 'La croix blanche',
          ground: 'white',
          goal: {
            text: [
              'Les pétales descendent un par un pour former une croix blanche en dessous.',
              'Chaque branche doit avoir la couleur du centre à côté d’elle.',
            ],
            state: cross,
            look: 'below',
          },
          prepare: {
            search: true,
            text: [
              'Choisis un pétale et regarde la couleur sur son côté.',
              'Tourne le dessus jusqu’à ce que cette couleur touche le centre de la même couleur.',
              'Tiens cette face devant toi.',
            ],
            state: before(keep('DF'), drop),
            look: 'right',
          },
          question: 'Où en es-tu ?',
          look: 'right',
          free: ['pivot', 'top'],
          cases: [
            act('petal', 'Un pétale est prêt à descendre', before(keep('DF'), drop), drop),
            done('Il n’y a plus de pétale', cross),
          ],
          check: {
            text: 'Regarde sous ton cube : la croix est blanche, et chaque branche a la couleur du centre à côté d’elle.',
            state: cross,
            look: 'below',
          },
        },
      ],
    },
    {
      title: 'Les coins blancs',
      parts: [
        {
          id: 'corners1',
          title: 'Les coins blancs',
          ground: 'white',
          goal: {
            text: ['On termine le premier étage avec les quatre coins blancs.', 'Un coin, c’est une pièce à trois couleurs.'],
            state: floor1,
            look: 'below',
          },
          prepare: {
            search: true,
            text: [
              'Cherche en haut un coin qui a du blanc, et regarde ses deux autres couleurs.',
              'Tourne le dessus pour l’amener entre les deux centres de ces couleurs.',
              'Tiens ce coin devant toi, à droite.',
            ],
            state: before(keep(...CROSS, 'DFR'), elevator, 3),
            look: 'right',
          },
          question: 'Où est le blanc de ce coin ?',
          look: 'right',
          free: ['pivot', 'top'],
          cases: [
            done('Le premier étage est fini', floor1),
            act('white-right', 'À droite', before(keep(...CROSS, 'DFR'), elevator, 1), elevator),
            act('white-top', 'Sur le dessus', before(keep(...CROSS, 'DFR'), elevator, 3), elevator, { times: 3 }),
            act('white-front', 'Devant', before(keep(...CROSS, 'DFR'), elevator, 5), elevator, { times: 5 }),
            act('stuck', 'Plus de coin blanc en haut', mark(cross, 'DFR'), elevator, {
              hint: 'Mais un coin du bas est mal mis',
              when: (cube) => !TOP_CORNERS.some((c) => has(cube, c, 'W')) && !isSolved(cube, 'DFR'),
              place: ['Tiens le coin mal mis devant toi, en bas à droite.', 'La formule va le faire remonter.'],
            }),
          ],
          check: {
            text: 'Le dessous est tout blanc, et la rangée du bas a la bonne couleur sur chaque face.',
            state: floor1,
            look: 'below',
          },
        },
      ],
    },
    {
      title: 'La couronne du milieu',
      parts: [
        {
          id: 'middle',
          title: 'La couronne du milieu',
          ground: 'green',
          goal: {
            text: ['On glisse quatre bords dans la rangée du milieu.', 'Le premier étage restera intact.'],
            state: floor2,
            look: 'right',
          },
          prepare: {
            search: true,
            text: [
              'Cherche en haut un bord qui n’a pas de jaune.',
              'Tourne le dessus jusqu’à ce que sa couleur de côté touche le centre de la même couleur.',
              'Tiens cette face devant toi.',
            ],
            state: before(keep(...FLOOR1, 'FR'), slideRight),
            look: 'right',
          },
          question: 'Regarde sa couleur du dessus. De quel côté doit-il aller ?',
          look: 'right',
          free: ['pivot', 'top'],
          cases: [
            done('Les deux étages sont finis', floor2),
            act('goes-right', 'Il va à droite', before(keep(...FLOOR1, 'FR'), slideRight), slideRight, {
              hint: 'C’est la couleur de la face droite',
            }),
            act('goes-left', 'Il va à gauche', before(keep(...FLOOR1, 'FL'), slideLeft), slideLeft, {
              hint: 'C’est la couleur de la face gauche',
            }),
            act('stuck', 'Tous les bords du haut ont du jaune', mark(floor1, 'FR'), slideRight, {
              hint: 'Mais un bord du milieu est mal mis',
              when: (cube) => TOP_EDGES.every((e) => has(cube, e, 'Y')) && !isSolved(cube, 'FR'),
              place: ['Tiens le bord mal mis devant toi, à droite.', 'La formule va le faire remonter.'],
            }),
          ],
          check: { text: 'Les deux rangées du bas ont la bonne couleur sur les quatre faces.', state: floor2, look: 'right' },
        },
      ],
    },
    {
      title: 'La croix jaune',
      parts: [
        {
          id: 'yellow-cross',
          title: 'La croix jaune',
          ground: 'yellow',
          goal: {
            text: ['On fait apparaître une croix jaune sur le dessus.', 'Ne t’occupe pas encore des coins.'],
            state: yellowCross,
            look: 'right',
          },
          question: 'Regarde le dessus de ton cube et touche le dessin qui lui ressemble.',
          look: 'top',
          free: ['pivot'],
          cases: [
            act('dot', 'Un point', paint(floor2, { 'UF.F': 'Y', 'UR.R': 'Y', 'UB.B': 'Y', 'UL.L': 'Y' }), yellow),
            act('angle', 'Un angle', paint(floor2, { 'UB.U': 'Y', 'UL.U': 'Y', 'UF.F': 'Y', 'UR.R': 'Y' }), yellow, {
              place: ['Fais pivoter ton cube pour avoir les deux branches au fond et à gauche.'],
            }),
            act('line', 'Une ligne', paint(floor2, { 'UL.U': 'Y', 'UR.U': 'Y', 'UF.F': 'Y', 'UB.B': 'Y' }), yellow, {
              place: ['Tiens la ligne à l’horizontale, de gauche à droite.'],
            }),
            done('La croix !', yellowCross),
          ],
          check: { text: 'Une croix jaune est bien visible sur le dessus.', state: yellowCross, look: 'top' },
          impossible: 'Si tu vois une seule branche jaune, ou trois, une pièce a été remontée à l’envers.',
        },
      ],
    },
    {
      title: 'Aligner la croix jaune',
      parts: [
        {
          id: 'align',
          title: 'Aligner la croix jaune',
          ground: 'yellow',
          goal: {
            text: ['Chaque branche de la croix a aussi une couleur sur son côté.', 'On veut qu’elle touche le centre de la même couleur.'],
            state: aligned,
            look: 'right',
          },
          prepare: {
            text: ['Tourne le dessus jusqu’à ce qu’au moins deux branches touchent leur couleur.', 'C’est toujours possible.'],
            state: before(aligned, align),
            look: 'topSides',
          },
          question: 'Quelles branches touchent leur couleur ?',
          look: 'topSides',
          free: ['pivot', 'top'],
          cases: [
            done('Les quatre', aligned),
            act('neighbours', 'Deux voisines', before(aligned, align), align, {
              place: ['Fais pivoter tout le cube, sans tourner le dessus.', 'Mets les deux bonnes branches au fond et à droite.'],
            }),
            act('opposite', 'Deux face à face', paint(aligned, { 'UR.R': 'R', 'UL.L': 'O' }), align, {
              place: ['Fais pivoter tout le cube, sans tourner le dessus.', 'Mets une des deux bonnes branches devant toi.'],
            }),
          ],
          check: {
            text: 'Les quatre branches jaunes touchent chacune le centre de leur couleur.',
            state: aligned,
            look: 'topSides',
          },
        },
      ],
    },
    {
      title: 'Placer les coins jaunes',
      parts: [
        {
          id: 'place',
          title: 'Placer les coins jaunes',
          ground: 'yellow',
          goal: {
            text: ['On amène chaque coin du haut à sa place, entre les faces de ses couleurs.', 'Peu importe s’il est mal tourné : on s’en occupe juste après.'],
            state: placed,
            look: 'right',
          },
          question: 'Combien de coins sont déjà à leur place ? Un coin est à sa place si ses trois couleurs sont celles des trois faces qu’il touche.',
          look: 'topSides',
          free: ['pivot'],
          cases: [
            done('Les quatre', placed, { when: (cube) => placedCorners(cube) === TOP_CORNERS.join() }),
            act('one', 'Un seul', mark(aligned, 'UFR'), swap, {
              when: (cube) => placedCorners(cube) === 'UFR',
              place: ['Fais pivoter le cube pour mettre ce coin devant toi, à droite.'],
            }),
            act('none', 'Aucun', aligned, swap, { when: (cube) => placedCorners(cube) === '' }),
          ],
          check: {
            text: 'Chaque coin du haut a les trois couleurs des faces qu’il touche, même s’il est mal tourné.',
            state: placed,
            look: 'topSides',
          },
          impossible: 'Si deux coins exactement sont à leur place, une pièce a été remontée à l’envers.',
        },
      ],
    },
    {
      title: 'Tourner les coins jaunes',
      parts: [
        {
          id: 'turn',
          title: 'Tourner les coins jaunes',
          ground: 'yellow',
          goal: {
            text: ['Dernière étape : on tourne les quatre coins pour finir le cube.', 'On s’occupe toujours du coin devant à droite.'],
            state: SOLVED,
            look: 'right',
          },
          question: 'Où est le jaune du coin devant à droite ?',
          look: 'right',
          free: [],
          cases: [
            { id: 'top', label: 'Sur le dessus', hint: 'Il est déjà bon', state: keep(...FLOOR2, ...TOP_EDGES, 'UFR'), times: 0 },
            act('right', 'À droite', paint(aligned, { 'UFR.R': 'Y', 'UFR.U': 'G', 'UFR.F': 'O' }), twist, { times: 2 }),
            act('front', 'Devant', paint(aligned, { 'UFR.F': 'Y', 'UFR.U': 'O', 'UFR.R': 'G' }), twist, { times: 4 }),
          ],
          check: { text: 'Ton cube est fini.', state: SOLVED, look: 'right' },
          corners: {
            grip: [
              'Choisis une face et tiens-la devant toi, le jaune toujours en haut.',
              'Garde cette même face devant toi jusqu’à la fin de l’étape.',
            ],
            warnings: {
              grip: [
                'Le bas de ton cube va sembler se défaire, c’est normal.',
                'Entre deux coins, ne fais tourner que le dessus, garde le cube dans la même position.',
              ],
              cases: 'Ne fais pas pivoter ton cube : garde la même face devant toi.',
              formula: 'Le bas semble se défaire, c’est normal. Garde la même face devant toi.',
              topTurn: 'Ne fais tourner que le dessus, garde le cube dans la même position.',
            },
          },
        },
      ],
    },
  ],
  landmarks: [
    { id: 'nothing', label: 'Rien, il est mélangé', step: 0, part: 0, picture: { state: CENTERS, look: 'right' } },
    { id: 'daisy', label: 'La marguerite', step: 0, part: 1, picture: { state: daisy, look: 'right' } },
    { id: 'cross', label: 'La croix blanche, dessous', step: 1, part: 0, picture: { state: cross, look: 'below' } },
    { id: 'floor1', label: 'Le premier étage', step: 2, part: 0, picture: { state: floor1, look: 'right' } },
    { id: 'floor2', label: 'Les deux étages du bas', step: 3, part: 0, picture: { state: floor2, look: 'right' } },
    { id: 'yellow-cross', label: 'La croix jaune', step: 4, part: 0, picture: { state: yellowCross, look: 'right' } },
    { id: 'aligned', label: 'La croix jaune alignée', step: 5, part: 0, picture: { state: aligned, look: 'right' } },
    { id: 'placed', label: 'Les coins du haut à leur place', step: 6, part: 0, picture: { state: placed, look: 'right' } },
    { id: 'finished', label: 'Tout est fini !', step: 'finished', part: 0, picture: { state: SOLVED, look: 'right' } },
  ],
};
