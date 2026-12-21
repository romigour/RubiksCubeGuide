import { useEffect } from 'preact/hooks';

/** Garde l'écran allumé tant que c'est utile : les mains sont prises par le cube. Sans effet si le téléphone refuse. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let over = false;
    let lock: WakeLockSentinel | undefined;
    const ask = async () => {
      if (document.hidden) return;
      try {
        const got = await navigator.wakeLock.request('screen');
        if (over) await got.release();
        else lock = got;
      } catch {
        // refusé, par exemple en économie d'énergie
      }
    };
    void ask();
    // le téléphone reprend le verrou dès que la page est cachée
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, [active]);
}
