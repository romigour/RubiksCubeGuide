// Le guide intermédiaire : des paires au lieu de deux étages séparés, puis quatre étapes d'une formule chacune.
import { type Cube, SOLVED, paint, parse } from '../engine/cube';
import { beginner } from './beginner';
import { LAST_MOVES, edgeCases } from './lastLayer';
import { pairs } from './pairs';
import { CENTERS, TOP_EDGES, act, before, cross, done, floor2, formula, yellowCross, yellowFace } from './states';
import type { Guide } from './types';
import { faceCase } from './yellowFace';

/** Le conseil quand le cube n'est pas fini, là où aucune étape ne demande de le garder immobile. */
export const NOT_FINISHED: Guide['broken'] = {
  first: [
    'Le plus souvent, un mouvement a été oublié, ou joué dans l’autre sens. Ça arrive à tout le monde.',
    'On reprend à l’étape 1. Tu connais déjà les gestes, ça ira plus vite.',
  ],
  again: [
    'Si tu as bien suivi chaque mouvement, ton cube a sans doute été remonté à l’envers un jour. Aucune méthode ne peut alors le finir.',
    'Démonte-le, remonte-le fini, puis mélange-le.',
  ],
};

/** Les bords du haut sont jaunes dessus, mais leur place ne compte pas encore. */
const looseEdges = (cube: Cube): Cube => paint(cube, Object.fromEntries(TOP_EDGES.map((e) => [`${e}.${e[1]}`, 'X'])));
const cornersPlaced = looseEdges(SOLVED);

const line = formula('cross-line', "F R U R' U' F'", 'Astuce : la face avant ouvre la formule, et c’est elle qui la referme.');
const angle = formula('cross-angle', "F U R U' R' F'", 'Astuce : la face avant ouvre la formule, et c’est elle qui la referme.');
const dot = formula('cross-dot', "F R U R' U' F' U2 F U R U' R' F'");
const oneSide = formula('corners-next', LAST_MOVES['corners-a']);
const noSide = formula('corners-across', LAST_MOVES['both-y']);

export const intermediate: Guide = {
  id: 'intermediate',
  title: 'Intermédiaire',
  summary: 'Deux fois moins de mouvements, avec des paires et 16 formules. À faire quand le débutant est facile.',
  gestures: parse("R R' U U' F F' M M' r r'"),
  broken: NOT_FINISHED,
  steps: [
    beginner.steps[0]!,
    { title: 'Les paires', parts: [pairs] },
    {
      title: 'La croix jaune',
      parts: [
        {
          id: 'cross-once',
          title: 'La croix jaune',
          ground: 'yellow',
          goal: {
            text: ['On fait apparaître une croix jaune sur le dessus, en une seule formule.', 'Ne t’occupe pas encore des coins.'],
            state: yellowCross,
            look: 'right',
          },
          question: 'Regarde les bords jaunes du dessus. Fais pivoter ton cube pour retrouver un de ces dessins.',
          look: 'top',
          free: ['pivot'],
          cases: [
            act('dot', 'Un point', before(yellowCross, dot), dot, { hint: 'Les deux autres formules à la suite', ends: true }),
            act('angle', 'Un angle', before(yellowCross, angle), angle, { hint: 'Au fond et à gauche', ends: true }),
            act('line', 'Une ligne', before(yellowCross, line), line, { hint: 'De gauche à droite', ends: true }),
            done('La croix !', yellowCross),
          ],
          check: { text: 'Une croix jaune est bien visible sur le dessus.', state: yellowCross, look: 'top' },
          impossible: 'Si tu vois une seule branche jaune, ou trois, une pièce a été remontée à l’envers.',
        },
      ],
    },
    {
      title: 'Finir la face jaune',
      parts: [
        {
          id: 'face',
          title: 'Finir la face jaune',
          ground: 'yellow',
          goal: {
            text: ['On tourne les coins pour que tout le dessus soit jaune, en une seule formule.', 'Les centres bougent parfois en route. Ils reviennent à la fin.'],
            state: yellowFace,
            look: 'right',
          },
          question: 'Regarde le jaune des coins, dessus et sur les côtés. Fais pivoter ton cube pour retrouver un de ces dessins.',
          look: 'topBand',
          free: ['pivot'],
          cases: [
            done('Tout est jaune', yellowFace),
            faceCase(27, 'Un coin, devant à gauche'),
            faceCase(26, 'Un coin, au fond à droite'),
            faceCase(23, 'Deux coins devant'),
            faceCase(24, 'Deux coins à droite'),
            faceCase(25, 'Deux coins en diagonale'),
            faceCase(21, 'Aucun coin', { hint: 'Deux jaunes devant, deux derrière' }),
            faceCase(22, 'Aucun coin', { hint: 'Deux jaunes à gauche' }),
          ],
          check: { text: 'Le dessus est entièrement jaune.', state: yellowFace, look: 'right' },
          impossible: 'Si aucun dessin ne va, même en faisant pivoter le cube, un coin a été tourné sur lui-même.',
        },
      ],
    },
    {
      title: 'Placer les coins',
      parts: [
        {
          id: 'corners-place',
          title: 'Placer les coins',
          ground: 'yellow',
          goal: {
            text: ['On met les quatre coins du haut à leur place, en une seule formule.', 'Deux coins de la même couleur sur un côté, ce sont des phares.'],
            state: cornersPlaced,
            look: 'right',
          },
          question: 'Regarde les coins sur les quatre côtés du dessus. Sur combien de côtés vois-tu des phares ?',
          look: 'topSides',
          free: ['pivot', 'top'],
          cases: [
            done('Les quatre', cornersPlaced),
            act('one', 'Un seul', looseEdges(before(cornersPlaced, oneSide)), oneSide, {
              place: ['Tourne le dessus pour que les phares touchent le centre de leur couleur.', 'Tiens cette face à gauche.'],
              ends: true,
            }),
            act('none', 'Aucun', looseEdges(before(cornersPlaced, noSide)), noSide, {
              place: [
                'Tourne le dessus pour que le coin devant, à gauche, touche les centres de ses deux couleurs.',
                'Le coin au fond, à droite, est alors bon lui aussi.',
              ],
              ends: true,
            }),
          ],
          check: { text: 'Chaque côté du dessus a deux coins de la même couleur.', state: cornersPlaced, look: 'topSides' },
        },
      ],
    },
    {
      title: 'Placer les bords',
      parts: [
        {
          id: 'edges-place',
          title: 'Placer les bords',
          ground: 'yellow',
          goal: {
            text: ['Une dernière formule pour les bords, et le cube est fini.', 'Le centre jaune va bouger en route. Il revient à la fin.'],
            state: SOLVED,
            look: 'right',
          },
          prepare: {
            text: ['Tourne le dessus pour que chaque coin touche les centres de ses couleurs.'],
            state: cornersPlaced,
            look: 'topSides',
          },
          question: 'Combien de bords ne sont pas à leur place ? S’il y en a trois, tiens le bon au fond.',
          look: 'topSides',
          free: ['pivot', 'top'],
          cases: [done('Aucun, tout est fini', SOLVED), ...edgeCases],
          check: { text: 'Chaque face de ton cube a une seule couleur.', state: SOLVED, look: 'right' },
          impossible: 'Si deux bords seulement sont échangés, une pièce a été remontée à l’envers.',
        },
      ],
    },
  ],
  landmarks: [
    { id: 'nothing', label: 'Rien, il est mélangé', step: 0, part: 0, picture: { state: CENTERS, look: 'right' } },
    beginner.landmarks.find((l) => l.id === 'daisy')!,
    { id: 'cross', label: 'La croix blanche, dessous', step: 1, part: 0, picture: { state: cross, look: 'below' } },
    { id: 'floor2', label: 'Les deux étages du bas', step: 2, part: 0, picture: { state: floor2, look: 'right' } },
    { id: 'yellow-cross', label: 'La croix jaune', step: 3, part: 0, picture: { state: yellowCross, look: 'right' } },
    { id: 'yellow-face', label: 'Toute la face jaune', step: 4, part: 0, picture: { state: yellowFace, look: 'right' } },
    { id: 'corners', label: 'Les coins du haut à leur place', step: 5, part: 0, picture: { state: cornersPlaced, look: 'right' } },
    { id: 'finished', label: 'Tout est fini !', step: 'finished', part: 0, picture: { state: SOLVED, look: 'right' } },
  ],
};
