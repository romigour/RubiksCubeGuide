// Avant de commencer : trois pages courtes.
import { useState } from 'preact/hooks';
import { sentence } from '../content/phrases';
import { CubeStage } from '../cube3d/CubeStage';
import { CubeDrawing } from '../draw/CubeDrawing';
import { Picto } from '../draw/Picto';
import { type Cube, type Move, SOLVED, movesCenters } from '../engine/cube';
import { INTRO_PAGES } from '../flow/flow';
import { type Dispatch, Frame, Main, Title } from './Frame';

const CENTERS: Cube = SOLVED.map((color, i) => (i % 9 === 4 ? color : 'X'));

const PAGES = [
  {
    title: 'Les centres ne bougent jamais',
    // dès que la colonne du milieu tourne, ce titre serait faux
    titleWhenMoving: 'Les centres sont tes repères',
    text: ['Le centre donne la couleur de sa face.', 'Centre vert : ici, tout finira en vert.'],
    cube: CENTERS,
  },
  {
    title: 'Le jaune toujours en haut',
    text: [
      'Tiens ton cube le centre jaune en haut, du début à la fin. Pose le téléphone devant toi.',
      'Tes couleurs de côté peuvent être différentes de celles de l’écran, c’est normal.',
    ],
    cube: SOLVED,
  },
];

function Gestures({ gestures }: { gestures: readonly Move[] }) {
  const [rank, setRank] = useState(0);
  const [replay, setReplay] = useState(0);
  const move = gestures[rank]!;
  return (
    <>
      <CubeStage cube={SOLVED} move={move} angle="right" replay={replay} label={`Le cube animé : ${sentence(move)}`} />
      <main class="panel">
        <Title>Un dessin, un geste</Title>
        <div class="strip" style={{ '--columns': String(gestures.length % 5 ? 6 : 5) }}>
          {gestures.map((m, i) => (
            <button
              key={m}
              type="button"
              aria-label={sentence(m)}
              aria-pressed={i === rank}
              onClick={() => (i === rank ? setReplay((n) => n + 1) : setRank(i))}
            >
              <Picto move={m} status={i === rank ? 'now' : 'todo'} />
            </button>
          ))}
        </div>
        <p class="big">{sentence(move)}</p>
        <p>Touche chaque dessin pour voir son geste.</p>
      </main>
    </>
  );
}

export function Intro({ page, gestures, dispatch }: { page: number; gestures: readonly Move[]; dispatch: Dispatch }) {
  const sheet = PAGES[page];
  const centersMove = gestures.some(movesCenters);
  return (
    <Frame ground="white" title={`Les bases, ${page + 1} sur ${INTRO_PAGES}`} dispatch={dispatch} right={{ label: 'Passer', action: { t: 'skip' } }}>
      {sheet ? (
        <>
          <div class="scene">
            <CubeDrawing cube={sheet.cube} look="right" label="Un cube, jaune en haut" />
          </div>
          <main class="panel">
            <Title>{(centersMove && sheet.titleWhenMoving) || sheet.title}</Title>
            {sheet.text.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </main>
        </>
      ) : (
        <Gestures gestures={gestures} />
      )}
      <div class="actions under">
        <Main label={page + 1 < INTRO_PAGES ? 'Suivant' : 'J’ai compris'} onClick={() => dispatch({ t: 'next' })} />
      </div>
    </Frame>
  );
}
