// La zone du cube animé. La 3D se charge à la demande ; un dessin la remplace en attendant, ou à défaut.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CubeDrawing } from '../draw/CubeDrawing';
import { type Cube, type Move, applyMoves } from '../engine/cube';
import type { Angle } from './geometry';
import type { CubeScene } from './scene';

type Create = (canvas: HTMLCanvasElement) => CubeScene | null;

interface Props {
  /** L'état avant le mouvement. */
  cube: Cube;
  move: Move;
  angle: Angle;
  /** Change de valeur à chaque appui sur « Revoir ». */
  replay: number;
  label: string;
  load?: () => Promise<Create>;
}

const loadScene = () => import('./scene').then((m) => m.createScene);
const prefersLessMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function CubeStage({ cube, move, angle, replay, label, load = loadScene }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<CubeScene | null>(null);
  const [failed, setFailed] = useState(false);
  const lastReplay = useRef(replay);
  const state = cube.join('');

  useEffect(() => {
    let live: CubeScene | null = null;
    let gone = false;
    let observer: ResizeObserver | undefined;
    const redraw = () => {
      if (!document.hidden) live?.redraw();
    };
    load()
      .then((create) => {
        const element = canvas.current;
        if (gone || !element) return;
        live = create(element);
        if (!live) return setFailed(true);
        const fit = () => live?.resize(element.clientWidth, element.clientHeight);
        fit();
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(fit);
          observer.observe(element);
        }
        setScene(live);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    document.addEventListener('visibilitychange', redraw);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', redraw);
      observer?.disconnect();
      live?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!scene) return;
    const asked = replay !== lastReplay.current;
    lastReplay.current = replay;
    scene.set(cube, move, angle);
    if (asked) scene.play(1);
    else if (prefersLessMotion()) scene.half();
    else scene.play(2);
  }, [scene, state, move, angle, replay]);

  return (
    <div class="stage">
      <canvas ref={canvas} class={scene ? '' : 'waiting'} {...(scene ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
      {!scene && <CubeDrawing cube={failed ? applyMoves(cube, [move]) : cube} look={angle} label={label} />}
    </div>
  );
}
