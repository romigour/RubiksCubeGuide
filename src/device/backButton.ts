// Le bouton retour du téléphone : écran précédent, et sortie seulement depuis l'accueil.
//
// Chaque retour consomme une entrée d'historique. On en garde donc quelques-unes d'avance, remises à niveau à
// chaque appui sur l'écran : Chrome ignore celles qu'une page ajoute sans que l'utilisateur l'ait touchée.
import { useEffect, useRef } from 'preact/hooks';

const RESERVE = 5;

/** Nombre d'entrées d'avance à la position actuelle de l'historique. */
const ahead = (): number => (history.state as { ahead?: number } | null)?.ahead ?? 0;

function refill() {
  for (let n = ahead() + 1; n <= RESERVE; n++) history.pushState({ ahead: n }, '');
}

export function useBackButton(canGoBack: boolean, onBack: () => void): void {
  const now = useRef({ canGoBack, onBack, ahead: 0 });
  Object.assign(now.current, { canGoBack, onBack });

  useEffect(() => {
    if (canGoBack) refill();
    else if (ahead() > 0) {
      now.current.ahead = 0; // ce retour-là vient de nous, pas de l'utilisateur
      history.go(-ahead());
    }
    now.current.ahead = canGoBack ? RESERVE : 0;
  }, [canGoBack]);

  useEffect(() => {
    const popped = () => {
      const current = now.current;
      const back = ahead() < current.ahead;
      current.ahead = ahead();
      if (!current.canGoBack) return;
      if (current.ahead === 0) {
        refill();
        current.ahead = RESERVE;
      }
      if (back) current.onBack();
    };
    const touched = () => {
      if (!now.current.canGoBack) return;
      refill();
      now.current.ahead = RESERVE;
    };
    window.addEventListener('popstate', popped);
    window.addEventListener('click', touched);
    return () => {
      window.removeEventListener('popstate', popped);
      window.removeEventListener('click', touched);
    };
  }, []);
}
