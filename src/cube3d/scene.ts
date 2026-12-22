// Le cube en 3D. Rien ne tourne tout seul : on ne dessine que pendant un mouvement ou après un changement.
import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Shape,
  ShapeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { BLUE, INK, STICKER } from '../draw/colors';
import { type Color, type Cube, FACELETS, type Move } from '../engine/cube';
import { type Angle, arrowRibbon, layerOf } from './geometry';

export interface CubeScene {
  /** Pose un état et prépare un mouvement. Interrompt ce qui était en cours. */
  set(cube: Cube, move: Move, angle: Angle): void;
  play(times: 1 | 2): void;
  /** Montre la couche à mi-chemin, sans animation. */
  half(): void;
  redraw(): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const DISTANCE = 16;
const REACH = 2.5; // demi-taille de ce qui doit tenir à l'écran
const PAUSE = 500;
const QUARTER = 900;
const HALF = 1300;
const REST = 450;

function stickerShape(): ShapeGeometry {
  const [h, r] = [0.41, 0.09];
  const s = new Shape();
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h).quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r).quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h).quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r).quadraticCurveTo(-h, -h, -h + r, -h);
  return new ShapeGeometry(s, 4);
}

const smooth = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Crée la scène sur ce canevas, ou rend null si l'appareil n'a pas de 3D. */
export function createScene(canvas: HTMLCanvasElement): CubeScene | null {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(18, 1, 1, 40);
  const body = new MeshBasicMaterial({ color: INK });
  const colors = Object.fromEntries(
    Object.entries(STICKER).map(([name, color]) => [name, new MeshBasicMaterial({ color })]),
  ) as Record<Color, MeshBasicMaterial>;
  const box = new BoxGeometry(1, 1, 1);
  const shape = stickerShape();

  const still = new Group();
  const turning = new Group();
  scene.add(still, turning);
  const cubies = new Map<string, Group>();
  const stickers = FACELETS.map(({ pos, normal }) => {
    let cubie = cubies.get(pos.join());
    if (!cubie) {
      cubie = new Group();
      cubie.position.set(pos[0], pos[1], pos[2]);
      cubie.add(new Mesh(box, body));
      cubies.set(pos.join(), cubie);
      still.add(cubie);
    }
    const sticker = new Mesh(shape, colors.X);
    const direction = new Vector3(normal[0], normal[1], normal[2]);
    sticker.position.copy(direction).multiplyScalar(0.503);
    sticker.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), direction);
    cubie.add(sticker);
    return sticker;
  });

  // la flèche se peint par-dessus le cube, comme sur un dessin
  const flat = (color: string) => new MeshBasicMaterial({ color, side: DoubleSide, depthTest: false, transparent: true });
  const outline = new Mesh(new BufferGeometry(), flat('#ffffff'));
  const arrow = new Mesh(new BufferGeometry(), flat(BLUE));
  outline.renderOrder = 10;
  arrow.renderOrder = 11;
  outline.frustumCulled = arrow.frustumCulled = false;
  scene.add(outline, arrow);

  const shapeArrow = (mesh: Mesh, move: Move, angle: Angle, grow: number) => {
    const { points, triangles } = arrowRibbon(move, angle, grow);
    mesh.geometry.dispose();
    mesh.geometry = new BufferGeometry();
    mesh.geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    mesh.geometry.setIndex(triangles);
  };

  let layer = layerOf('U');
  let frame = 0;
  const redraw = () => renderer.render(scene, camera);
  const stop = () => cancelAnimationFrame(frame);
  const pose = (fraction: number) => {
    turning.rotation.set(0, 0, 0);
    turning.rotation[layer.axis] = layer.radians * fraction;
    redraw();
  };
  canvas.addEventListener('webglcontextrestored', redraw);

  return {
    set(cube, move, angle) {
      stop();
      layer = layerOf(move);
      stickers.forEach((sticker, i) => (sticker.material = colors[cube[i]!]));
      for (const cubie of cubies.values()) (layer.slices.includes(cubie.position[layer.axis]) ? turning : still).add(cubie);
      shapeArrow(outline, move, angle, 0.08);
      shapeArrow(arrow, move, angle, 0);
      const side = angle === 'right' ? 1 : -1;
      camera.position.set(
        side * DISTANCE * Math.sin(0.6) * Math.cos(0.5),
        DISTANCE * Math.sin(0.5),
        DISTANCE * Math.cos(0.6) * Math.cos(0.5),
      );
      camera.lookAt(0, 0, 0);
      pose(0);
    },
    play(times) {
      stop();
      const turn = Math.abs(layer.radians) > 2 ? HALF : QUARTER;
      const pass = PAUSE + turn + REST;
      let start: number | undefined;
      const tick = (now: number) => {
        start ??= now;
        const elapsed = now - start;
        const rank = Math.min(Math.floor(elapsed / pass), times - 1);
        const within = elapsed - rank * pass;
        pose(smooth(Math.min(Math.max((within - PAUSE) / turn, 0), 1)));
        if (elapsed < times * pass) frame = requestAnimationFrame(tick);
      };
      pose(0);
      frame = requestAnimationFrame(tick);
    },
    half() {
      stop();
      pose(Math.abs(layer.radians) > 2 ? 0.2 : 0.4);
    },
    redraw,
    resize(width, height) {
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = (2 * Math.atan(REACH / DISTANCE / Math.min(1, camera.aspect)) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      redraw();
    },
    dispose() {
      stop();
      canvas.removeEventListener('webglcontextrestored', redraw);
      for (const mesh of [outline, arrow]) {
        mesh.geometry.dispose();
        (mesh.material as MeshBasicMaterial).dispose();
      }
      for (const material of [body, ...Object.values(colors)]) material.dispose();
      box.dispose();
      shape.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
