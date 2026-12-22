// Le guide expert : une croix sans détour, toutes les paires, puis une formule par étage de couleur.
import { SOLVED, paint, parse } from '../engine/cube';
import { NOT_FINISHED } from './intermediate';
import { lastCases, lastEntries } from './lastLayer';
import { allPairs } from './pairs';
import { CENTERS, CORNERS_LATER, act, before, color, cross, done, floor2, formula, has, keep, yellowFace } from './states';
import type { Guide, Part } from './types';
import { faceCases, faceEntries } from './yellowFace';

const drop = formula('drop', 'F2');
const tuck = formula('tuck', "R' F R");
const downRight = formula('down-right', "R'");
const downLeft = formula('down-left', 'L', undefined, 'left');
const liftRight = formula('lift-right', "R U R'");
const liftLeft = formula('lift-left', "L' U' L", undefined, 'left');
const leave = formula('leave', "F' R U R'");

const directCross: Part = {
  id: 'direct-cross',
  title: 'La croix blanche',
  ground: 'white',
  goal: {
    text: ['Chaque bord blanc descend directement à sa place, sans passer par la marguerite.', 'Chaque branche de la croix touche le centre de sa couleur.'],
    state: cross,
    look: 'below',
  },
  question: 'Cherche un bord blanc qui n’est pas encore à sa place, d’abord en haut. Où est-il ?',
  look: 'right',
  free: ['pivot', 'top'],
  cases: [
    done('La croix est finie', cross, { look: 'below' }),
    act('mid-right-match', 'Oui, bord à droite', before(keep('DR'), downRight), downRight),
    act('mid-left-match', 'Oui, bord à gauche', before(keep('DL'), downLeft), downLeft),
    act('top-up', 'En haut, blanc dessus', before(keep('DF'), drop), drop, {
      place: ['Tourne le dessus pour que la couleur de côté de ce bord touche le même centre.', 'Tiens cette face devant toi.'],
    }),
    act('top-side', 'En haut, blanc sur le côté', before(keep('DF'), tuck), tuck, {
      place: ['Regarde la couleur du dessus de ce bord, et tiens la face de cette couleur devant toi.', 'Tourne le dessus pour amener le bord à droite.'],
    }),
    act('mid-right-other', 'Non, bord à droite', paint(CENTERS, { 'FR.F': 'W', 'FR.R': 'K' }), liftRight, {
      when: (cube) => color(cube, 'FR.R') !== 'O',
    }),
    act('mid-left-other', 'Non, bord à gauche', paint(CENTERS, { 'FL.F': 'W', 'FL.L': 'K' }), liftLeft, {
      when: (cube) => color(cube, 'FL.L') !== 'R',
    }),
    act('bottom-front', 'En bas, blanc sur le côté', paint(CENTERS, { 'DF.F': 'W', 'DF.D': 'K' }), leave, {
      place: ['Tiens ce blanc devant toi, en bas.', 'La formule va faire remonter le bord.'],
    }),
    act('bottom-other', 'En bas, blanc vers le sol', paint(CENTERS, { 'DF.D': 'W', 'DF.F': 'K' }), drop, {
      look: 'below',
      hint: 'Mais pas sous sa couleur',
      // un bord blanc au-dessus prendrait sa place : on reviendrait au même point
      when: (cube) => color(cube, 'DF.F') !== 'G' && !has(cube, 'UF', 'W'),
      place: ['Tiens ce bord devant toi, en bas.', 'Tourne le dessus pour avoir, devant en haut, un bord sans blanc.', 'Le mouvement va faire remonter le tien.'],
    }),
  ],
  entries: [
    'done',
    'top-up',
    'top-side',
    {
      id: 'edge-middle',
      label: 'Au milieu',
      picture: { state: paint(CENTERS, { 'FR.F': 'W', 'FR.R': 'K' }), look: 'right' },
      question: 'Tiens le blanc devant toi. L’autre couleur du bord touche-t-elle le même centre ?',
      entries: ['mid-right-match', 'mid-left-match', 'mid-right-other', 'mid-left-other'],
    },
    'bottom-front',
    'bottom-other',
  ],
  check: {
    text: 'Regarde sous ton cube : la croix est blanche, et chaque branche a la couleur du centre à côté d’elle.',
    state: cross,
    look: 'below',
  },
};

export const expert: Guide = {
  id: 'expert',
  title: 'Expert',
  summary: 'La plus courte des trois méthodes, en quatre étapes. À apprendre petit à petit : il y a près de 120 formules.',
  gestures: parse("R R' U U' F F' M M' r r' l l'"),
  broken: NOT_FINISHED,
  steps: [
    { title: 'La croix blanche', parts: [directCross] },
    { title: 'Les paires', parts: [allPairs] },
    {
      title: 'La face jaune',
      parts: [
        {
          id: 'whole-face',
          title: 'La face jaune',
          ground: 'yellow',
          goal: {
            text: ['Tout le dessus devient jaune en une seule formule.', 'Les centres bougent parfois en route. Ils reviennent à la fin.'],
            state: yellowFace,
            look: 'right',
          },
          question: 'Regarde seulement les bords jaunes du dessus, pas les coins. Que forment-ils ?',
          greys: CORNERS_LATER,
          look: 'topBand',
          free: ['pivot'],
          cases: [done('Tout est jaune', yellowFace), ...faceCases],
          entries: ['done', ...faceEntries],
          check: { text: 'Le dessus est entièrement jaune.', state: yellowFace, look: 'right' },
          impossible: 'Si tu vois une seule branche jaune, ou trois, une pièce a été remontée à l’envers. Si aucun dessin ne va, même en faisant pivoter le cube, un coin a été tourné sur lui-même.',
        },
      ],
    },
    {
      title: 'Le dernier étage',
      parts: [
        {
          id: 'last-layer',
          title: 'Le dernier étage',
          ground: 'yellow',
          goal: {
            text: ['Une dernière formule remet tout l’étage du haut, et le cube est fini.', 'Deux coins de la même couleur sur un côté, ce sont des phares.'],
            state: SOLVED,
            look: 'right',
          },
          question: 'Regarde les coins sur les quatre côtés du dessus. Sur combien de côtés vois-tu des phares ?',
          look: 'topSides',
          free: ['pivot', 'top'],
          cases: [done('Tout est fini', SOLVED, { hint: 'Il reste au plus à tourner le dessus' }), ...lastCases],
          entries: ['done', ...lastEntries],
          check: { text: 'Tourne le dessus s’il le faut : chaque face de ton cube a une seule couleur.', state: SOLVED, look: 'right' },
          impossible: 'Si deux pièces seulement sont échangées, le cube a été remonté à l’envers.',
        },
      ],
    },
  ],
  landmarks: [
    { id: 'nothing', label: 'Rien, il est mélangé', step: 0, part: 0, picture: { state: CENTERS, look: 'right' } },
    { id: 'cross', label: 'La croix blanche, dessous', step: 1, part: 0, picture: { state: cross, look: 'below' } },
    { id: 'floor2', label: 'Les deux étages du bas', step: 2, part: 0, picture: { state: floor2, look: 'right' } },
    { id: 'yellow-face', label: 'Toute la face jaune', step: 3, part: 0, picture: { state: yellowFace, look: 'right' } },
    { id: 'finished', label: 'Tout est fini !', step: 'finished', part: 0, picture: { state: SOLVED, look: 'right' } },
  ],
};
