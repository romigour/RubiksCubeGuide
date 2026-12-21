import type { ComponentChildren } from 'preact';
import type { Part } from '../content/types';
import { lower, sentence } from '../content/phrases';
import type { Move } from '../engine/cube';
import type { Action } from '../flow/flow';

export type Dispatch = (action: Action) => void;

interface Props {
  ground: Part['ground'];
  title: string;
  dispatch: Dispatch;
  /** Le bouton de droite. Par défaut : « Perdu ? ». */
  right?: { label: string; action: Action } | null;
  children: ComponentChildren;
}

const LOST = { label: 'Perdu ?', action: { t: 'lost' } } as const;

/** Le cadre de tous les écrans sauf l'accueil : fond de l'étape, retour, titre, « Perdu ? ». */
export function Frame({ ground, title, dispatch, right = LOST, children }: Props) {
  return (
    <div class={`ground ground-${ground}`}>
      <div class="column">
        <header class="bar">
          <button type="button" class="round dark" aria-label="Retour" onClick={() => dispatch({ t: 'back' })}>
            <svg viewBox="0 0 24 24" class="icon" aria-hidden="true">
              <path d="M14.5 5.5 L8 12 L14.5 18.5" />
            </svg>
          </button>
          <p class="bar-title">{title}</p>
          {right ? (
            <button type="button" class="pill" onClick={() => dispatch(right.action)}>
              {right.label}
            </button>
          ) : (
            <span class="pill-room" />
          )}
        </header>
        {children}
      </div>
    </div>
  );
}

/** Le titre d'un écran. Il reçoit le focus à l'arrivée, pour les lecteurs d'écran. */
export const Title = ({ children }: { children: ComponentChildren }) => (
  <h1 class="title" tabIndex={-1}>
    {children}
  </h1>
);

/** À la reprise : ce que l'élève a joué en dernier, pour savoir où en est son vrai cube. */
export const LastMove = ({ move }: { move: Move }) => <p class="tip">Dernier mouvement fait : {lower(sentence(move))}.</p>;

export const Main = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" class="main" onClick={onClick}>
    {label}
  </button>
);
