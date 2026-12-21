# Guide débutant (version 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une PWA pour téléphone qui guide pas à pas la résolution d'un vrai Rubik's Cube, sans notation en lettres.

**Architecture:** un moteur pur (cube = 54 cases, mouvements = permutations) sert de base à tout. Le guide est une donnée : chaque cas porte l'état du cube qu'il représente, et ce même état sert au dessin, à la reconnaissance et à l'animation. Le parcours est un réducteur pur, testé par un « élève simulé » qui résout 1 000 cubes en ne suivant que les écrans.

**Tech Stack:** TypeScript 5.9, Vite 6.4, Preact 10.29, Three.js 0.188, vite-plugin-pwa 1.3, Vitest 3.2, happy-dom 18, @testing-library/preact 3.2, @fontsource/fredoka 5.3.

**Spec:** [`docs/superpowers/specs/2026-12-21-guide-debutant-design.md`](../specs/2026-12-21-guide-debutant-design.md). À lire avec ce plan, ainsi que [`docs/maquettes/direction-c.png`](../../maquettes/direction-c.png). [`docs/verification-methode.mjs`](../../verification-methode.mjs) est la référence des règles de la méthode.

## Global Constraints

- Node 20.17 sur la machine : versions ci-dessus, pas les dernières majeures de Vite, Vitest ou vite-plugin-pwa.
- **Aucune lettre de notation** (R, U, F'…) dans un texte affiché ou lu par un lecteur d'écran.
- Français, tutoiement, phrases courtes. Apostrophes typographiques (’) dans les textes affichés.
- Une seule branche, `master`. Aucun envoi sur GitHub avant la tâche 9.
- Adresse de base `/RubiksCubeGuide/`. Aucune requête vers un autre site : police et icônes embarquées.
- Couleurs : fonds `#eae6da` (étapes 1 et 2), `#45cf86` (3), `#ffcf0d` (4 à 7) ; encre `#231d00` ; bouton et flèches `#1c62d6` ; case grisée `#cfc8b4` ; cube Y `#ffcf0d`, W `#ffffff`, G `#12a150`, B `#1c62d6`, R `#d92336`, O `#ff7b12`.
- Zones à toucher ≥ 44 px, texte ≥ 16 px, portrait à partir de 360 × 640, thème clair unique.
- Le cube de l'écran ne se tourne pas au doigt. Centre jaune toujours en haut, vert devant et orange à droite dans l'application.
- Rien dans l'interface ne mentionne la caméra ni les niveaux suivants.
- Chaque commit se termine par `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **Double appui sur « C'est fait ! »** : un seul mouvement avance ; sinon l'élève en saute un sans le voir (tâche 6).
2. **Appui avant la fin de l'animation** : le cube suivant part du bon état, sans mélange des deux animations (tâche 5).
3. **Retour sur l'application après un appel ou une mise en veille** : le cube 3D se réaffiche et l'écran reste de nouveau allumé (tâches 5 et 7).
4. **Progression enregistrée abîmée ou d'une ancienne version** : l'accueil s'ouvre normalement, sans écran blanc (tâche 7).
5. **Petit téléphone (360 × 640) avec une formule de 8 mouvements** : « C'est fait ! » reste visible sans défiler (tâches 6 et 9).

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/engine/cube.ts` | état, mouvements, mélange, normalisation |
| `src/content/types.ts` | forme d'un guide |
| `src/content/beginner.ts` | le guide débutant : étapes, cas, textes |
| `src/content/phrases.ts` | la phrase d'un mouvement |
| `src/detect/match.ts` | un cube correspond-il à un cas ? |
| `src/flow/flow.ts` | réducteur du parcours |
| `src/flow/cubeFor.ts` | l'état du cube à montrer pour un écran |
| `src/flow/storage.ts` | lecture et écriture de la progression |
| `src/draw/CubeDrawing.tsx`, `src/draw/Picto.tsx`, `src/draw/colors.ts` | dessins SVG calculés depuis l'état |
| `src/cube3d/geometry.ts`, `src/cube3d/scene.ts`, `src/cube3d/CubeStage.tsx` | cube animé |
| `src/screens/*.tsx`, `src/app.tsx`, `src/main.tsx`, `src/styles.css` | écrans |
| `src/device/wakeLock.ts`, `src/device/backButton.ts` | écran allumé, bouton retour |
| `tests/*.test.ts(x)`, `tests/pupil.ts` | tests, élève simulé |

---

### Task 1: Projet et moteur du cube

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore` (`node_modules`, `dist`, `.claude`), `.gitattributes` (`* text=auto eol=lf`), `src/engine/cube.ts`. Test: `tests/cube.test.ts`.

**Interfaces — Produces:**
```ts
export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export type Color = 'Y' | 'W' | 'G' | 'B' | 'O' | 'R' | 'X' | 'K'; // X : inconnu ou sans importance ; K : la pièce dont on parle
export type Move = `${Face}${'' | "'" | '2'}`;
export type Cube = readonly Color[]; // 54 cases, faces dans l'ordre U R F D L B, ligne par ligne, vues de l'extérieur
export type Vec3 = readonly [number, number, number]; // x droite, y haut, z devant
export const FACES: readonly Face[];
export const FACELETS: readonly { face: Face; pos: Vec3; normal: Vec3 }[];
export const SOLVED: Cube; // U=Y D=W F=G B=B R=O L=R
export function index(piece: string, face: Face): number; // index('UFR','R') ; ordre des lettres de piece indifférent
export function parse(text: string): Move[];
export function applyMoves(cube: Cube, moves: readonly Move[]): Cube;
export function invert(moves: readonly Move[]): Move[];
export function pivot(cube: Cube, quarterTurns: number): Cube; // tout le cube, même sens que U
export function normalize(cube: Cube): Cube; // renomme les couleurs pour que les centres soient ceux de SOLVED
export function paint(cube: Cube, stickers: Record<string, Color>): Cube; // clé 'UFR.R'
export function randomSource(seed: number): () => number; // déterministe
export function scramble(random: () => number, length?: number): Move[]; // 30 par défaut
```
Lecture des faces : U ligne 0 au fond, colonne 0 à gauche ; D ligne 0 devant ; F, R, B, L ligne 0 en haut, colonne 0 à gauche pour qui regarde la face. Permutations calculées une fois depuis `FACELETS`, pas saisies à la main.

- [ ] **Step 1:** installer les dépendances avec les versions de l'en-tête ; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- [ ] **Step 2: tests qui échouent**
```ts
test('ordre des formules connues', () => {
  const times = (t: string, n: number) => Array.from({ length: n }, () => parse(t)).flat();
  expect(applyMoves(SOLVED, times("R U R' U'", 6))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, times('R U', 105))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, times('R U', 104))).not.toEqual(SOLVED);
});
test('sens des mouvements', () => { // la face avant est verte, le dessus jaune
  expect(applyMoves(SOLVED, ['R'])[index('UL', 'U')]).toBe('Y'); // la gauche ne bouge pas
  expect(applyMoves(SOLVED, ['R'])[index('UFR', 'U')]).toBe('G'); // la droite monte
  expect(applyMoves(SOLVED, ['U'])[index('UFL', 'L')]).toBe('G'); // le devant part à gauche
  expect(applyMoves(SOLVED, ['F'])[index('UFR', 'R')]).toBe('Y'); // le haut part à droite
  expect(applyMoves(SOLVED, ['D'])[index('DFR', 'R')]).toBe('G'); // le devant part à droite
  expect(applyMoves(SOLVED, ['L'])[index('DFL', 'D')]).toBe('G'); // la gauche descend
});
test('inverse, demi-tour, pivot', () => {
  const s = scramble(randomSource(1));
  expect(applyMoves(applyMoves(SOLVED, s), invert(s))).toEqual(SOLVED);
  expect(applyMoves(SOLVED, ['R2'])).toEqual(applyMoves(SOLVED, ['R', 'R']));
  expect(normalize(pivot(SOLVED, 1))).toEqual(SOLVED);
  expect(pivot(SOLVED, 4)).toEqual(SOLVED);
});
```
- [ ] **Step 3:** `npx vitest run tests/cube.test.ts` → échec, module absent.
- [ ] **Step 4:** écrire `src/engine/cube.ts`.
- [ ] **Step 5:** même commande → 3 tests passent ; `npx tsc --noEmit` sans erreur.
- [ ] **Step 6:** commit « Projet et moteur du cube ».

---

### Task 2: Le guide débutant et la reconnaissance des cas

**Files:** Create `src/content/types.ts`, `src/content/beginner.ts`, `src/content/phrases.ts`, `src/detect/match.ts`. Test: `tests/content.test.ts`.

**Interfaces — Consumes:** Task 1. **Produces:**
```ts
export type Look = 'top' | 'topSides' | 'right' | 'left' | 'below'; // dessin à plat, à plat avec les côtés, volume vu de droite, de gauche, par-dessous
export interface Formula { id: string; moves: readonly Move[]; angle: 'right' | 'left'; tip?: string }
export interface Case {
  id: string; label: string; hint?: string;
  state: Cube;                    // cube tenu comme demandé, avant la formule
  when?: (cube: Cube) => boolean; // condition que state ne peut pas exprimer
  place?: readonly string[];      // phrases de « Place ton cube » ; absent = écran sauté
  formula?: Formula; times: number; // times = 0 si pas de formule
  done?: true;
}
export interface Picture { state: Cube; look: Look }
export interface Part {
  id: string; title: string; ground: 'white' | 'green' | 'yellow';
  goal: { text: readonly string[] } & Picture; // 2 phrases au plus
  prepare?: { text: readonly string[] } & Partial<Picture>;
  question: string; look: Look; cases: readonly Case[];
  free: readonly ('pivot' | 'top')[]; // ce que l'élève peut tourner avant de choisir
  check: { text: string } & Picture;
  impossible?: string;                // texte de « Aucun de ces dessins » si le cube est mal remonté
  corners?: { grip: readonly string[]; warnings: readonly string[] }; // étape 7 seulement
}
export interface Step { title: string; parts: readonly Part[] }
export interface Landmark { id: string; label: string; step: number | 'finished'; part: number; picture: Picture }
export interface Guide { id: string; title: string; steps: readonly Step[]; landmarks: readonly Landmark[] }
export const beginner: Guide;
export function sentence(move: Move): string;                    // phrases.ts
export function fits(cube: Cube, state: Cube): boolean;          // match.ts : chaque case autre que X et K est identique
export function matches(cube: Cube, c: Case): boolean;           // fits sur normalize(cube), et when
export type CornerTurn = 'top' | 'right' | 'front';              // types.ts : où est le jaune, étape 7
```

**États.** Un `state` suivi d'une formule se calcule à l'envers : `applyMoves(but, invert(formule répétée))`, où `but` est un cube grisé (X) sauf les cases garanties. Les masques utiles : `cross` (4 bords du bas et leurs côtés, centres), `floor1`, `floor2`, `yellowCross` (`floor2` et le dessus des 4 bords du haut), `aligned` (`yellowCross` et leurs côtés).

| Partie (`id`) | `free` | Cas (`id`, dans cet ordre) → formule × fois |
|---|---|---|
| `daisy` | pivot, top | `done` ; `middle-right` → `R` ; `middle-left` → `L'` ; `bottom-down` → `F2` ; `bottom-front` → `F' U' R U` ; `top-front` → `F U' R U` |
| `cross` | pivot, top | `petal` → `F2` ; `done` |
| `corners1` | pivot, top | `done` ; `white-right` ×1, `white-top` ×3, `white-front` ×5 → `R U R' U'` ; `stuck` ×1 |
| `middle` | pivot, top | `done` ; `goes-right` → `U R U' R' U' F' U F` ; `goes-left` → `U' L' U L U F U' F'` (angle `left`) ; `stuck` → formule de droite |
| `yellow-cross` | pivot | `dot`, `angle`, `line` → `F R U R' U' F'` ; `done` |
| `align` | pivot, top | `done` ; `neighbours`, `opposite` → `R U R' U R U2 R' U` |
| `place` | pivot | `done` ; `one`, `none` → `U R U' L' U R' U' L` |
| `turn` (étape 7) | aucun | `top` ×0 ; `right` ×2 ; `front` ×4 → `R' D' R D` |

- `when` : `daisy.*` → la place d'arrivée (UR, UL ou UF) n'a pas de blanc dessus ; `cross.done` → plus de pétale ; `corners1.stuck` → aucun coin blanc en haut et coin devant-droite faux ; `middle.stuck` → tous les bords du haut ont du jaune et bord devant-droite faux ; `place.one` → seul UFR a ses trois couleurs ; `place.none` → aucun ; `place.done` → les quatre.
- K marque la pièce dont on parle là où sa couleur est inconnue : coin UFR de `place.one`, coin DFR de `corners1.stuck`, bord FR de `middle.stuck`.
- `align.opposite` demande de tenir une des deux bonnes branches devant soi, pour que le cube animé soit exact.
- `place` de chaque cas : les placements des tableaux de la spec, section 4. Libellés de l'étape 4 : ceux de la maquette.
- `landmarks`, neuf : rien (étape 1, `daisy`), marguerite (`cross`), croix blanche, premier étage, deux étages, croix jaune, croix alignée, coins placés, terminé (`finished`).
- `sentence` : tableau de la spec, avec « d’un quart de tour » ou « d’un demi-tour » placé juste après la partie : « Tourne le dessus d’un quart de tour vers la droite ».

- [ ] **Step 1: tests qui échouent**
```ts
const cases = beginner.steps.flatMap((s) => s.parts.flatMap((p) => p.cases.map((c) => ({ p, c }))));
test('7 étapes, 8 parties, 9 repères', () => { /* longueurs 7, 8 et 9 */ });
test.each(cases)('$p.id/$c.id : la formule mène à un état compatible avec le but', …);
  // corners1.white-*, middle.goes-*, cross.petal, yellow-cross.line, align.neighbours :
  // après times × formule, fits(résultat, masque du but de la pièce) vaut true
test('les dessins des cas d’une partie se distinguent', …);
  // pour chaque paire de cas d'une partie : state différents
test('un cube réel par cas', …);
  // pour 300 mélanges amenés à la partie voulue, le cas choisi vérifie matches() et les autres cas de la partie ne le vérifient pas dans la même position (sauf daisy, où plusieurs blancs peuvent convenir)
test('phrases', () => {
  expect(sentence('R')).toBe('Monte la face droite d’un quart de tour');
  expect(sentence('F2')).toBe('Tourne la face avant d’un demi-tour');
  expect(sentence("U'")).toBe('Tourne le dessus d’un quart de tour vers la droite');
});
test('aucune lettre de notation dans les textes', () => {
  const notation = /(^|[\s(«])[RUFLDB]['’2]?(?=$|[\s.,;:!?)»])/;
  for (const text of allStrings(beginner, { skip: ['id', 'moves', 'state', 'angle', 'look', 'ground', 'free'] })) expect(text).not.toMatch(notation);
});
```
- [ ] **Step 2:** `npx vitest run tests/content.test.ts` → échec, modules absents.
- [ ] **Step 3:** écrire les quatre fichiers. Textes au tutoiement, une idée par phrase.
- [ ] **Step 4:** même commande → tout passe.
- [ ] **Step 5:** commit « Guide débutant et reconnaissance des cas ».

---

### Task 3: Le parcours et l'élève simulé

**Files:** Create `src/flow/flow.ts`, `src/flow/cubeFor.ts`, `tests/pupil.ts`. Test: `tests/flow.test.ts`, `tests/pupil.test.ts`.

**Interfaces — Consumes:** Tasks 1 et 2. **Produces:**
```ts
export interface Spot { step: number; part: number }
export type MoveView = Spot & { v: 'move' | 'undo'; caseId: string; rep: number; index: number; turns: readonly CornerTurn[]; topTurn: boolean };
export type View =
  | { v: 'home' } | { v: 'intro'; page: number }
  | (Spot & { v: 'goal' | 'grip' | 'prepare' | 'check' })
  | (Spot & { v: 'cases'; turns: readonly CornerTurn[] })
  | (Spot & { v: 'place'; caseId: string })
  | MoveView
  | { v: 'lost' | 'none'; from: View } | { v: 'broken'; again: boolean } | { v: 'finished' };
export interface AppState { view: View; resume: View | null; justResumed: boolean; introSeen: boolean; brokenOnce: boolean }
export type Action =
  | { t: 'start' | 'resume' | 'next' | 'no' | 'lost' | 'none' | 'keepGoing' | 'undo' | 'restart' | 'notFinished' | 'home' | 'intro' | 'back' }
  | { t: 'pick'; id: string } | { t: 'goTo'; step: number | 'finished'; part: number };
export const initial: AppState;
export function reduce(guide: Guide, state: AppState, action: Action): AppState;
export function movesOf(guide: Guide, view: MoveView): readonly Move[]; // la formule affichée ; ['U'] si topTurn
export function canGoBack(state: AppState): boolean;                    // faux sur l'accueil seulement
export function cubeFor(guide: Guide, view: MoveView): { cube: Cube; move: Move }; // cubeFor.ts : état avant le mouvement montré
export function cornerState(turns: readonly CornerTurn[]): Cube; // cubeFor.ts : étape 7, juste avant la formule du dernier coin de turns
```

**Règles du réducteur**
- `start` : `intro` page 0 si `!introSeen`, sinon but de la première partie. Fin de l'intro : but.
- `next` : `goal` → `prepare` s'il existe, `grip` pour l'étape 7, sinon `cases`. `prepare` → `cases`. `place` → `move`. `check` → partie ou étape suivante.
- `pick` : cas `done` → `check` ; sinon `place` s'il existe, sinon `move` (rep 0, index 0). Étape 7 : ajoute le choix à `turns` ; `top` va directement au quart de tour du dessus.
- `next` dans `move` : mouvement, puis répétition, puis retour à `prepare` ou `cases`. Étape 7 : après la dernière répétition, `topTurn` ; après lui, `cases` du coin suivant, ou `finished` quand `turns.length === 4`.
- `no` dans `check` : retour à `prepare` ou `cases`. `lost` et `none` gardent la vue dans `from` ; `keepGoing` y retourne.
- `undo` (depuis `lost`, si `from` est un `move` avec `index > 0`) : vue `undo` de même `index` ; le mouvement montré est l'inverse du dernier fait ; chaque `next` retire 1 ; à 0, retour à `move`, même `rep`, `index` 0.
- `back` : écran logique précédent. Dans `move` avec `index > 0` ou `rep > 0`, ouvre `lost` : reculer d'un écran désynchroniserait le vrai cube.
- `notFinished` : `broken` avec `again = brokenOnce`, puis `brokenOnce = true` ; `next` y reprend à l'étape 1. `restart` remet `brokenOnce` à faux et ouvre le but de la première partie.
- `resume` conserve la dernière vue de travail (jamais `home` ni `intro`) ; l'action `resume` y retourne avec `justResumed = true`, remis à faux à l'action suivante. `finished` et `restart` la vident.

**`cornerState(turns)` et étape 7.** Le cube montré part de `aligned` avec les coins du haut en X. Le coin traité au rang *j* a pour couleurs de côté, une fois devant à droite, (devant, droite) = (G,O), (O,B), (B,R), (R,G) pour *j* = 0 à 3. Jaune à droite : dessus = 1re couleur, devant = 2e. Jaune devant : dessus = 2e, droite = 1re. `cornerState` rejoue, pour chaque coin déjà fini, sa formule puis `U`, et peint le dernier coin ; `cubeFor` y ajoute les mouvements déjà faits de la formule en cours.

- [ ] **Step 1: l'élève simulé**, `tests/pupil.ts` : `solveWithApp(scramble: Move[], options?: { mistakes?: … }): { solved: boolean; screens: number; moves: number }`. Il tient un vrai cube et ne connaît que `state.view` et le guide. Devant `cases`, il essaie les positions permises par `free` (pivots, dessus) jusqu'à ce qu'un cas vérifie `matches`, les applique à son cube, puis choisit. Devant `move`, il compare puis joue le mouvement montré. Arrêt en erreur au-delà de 1 500 écrans.
- [ ] **Step 2: tests qui échouent**
```ts
test('1 000 cubes mélangés sont tous résolus', () => {
  const random = randomSource(20261221);
  for (let i = 0; i < 1000; i++) expect(solveWithApp(scramble(random)).solved).toBe(true);
});
test('le cube montré est toujours celui de l’élève', …);  // 200 cubes : fits(normalize(vraiCube), cubeFor(view).cube) à chaque mouvement
test('retour au début d’une formule', …);   // lost + undo à un moment au hasard : le cube est revenu à l'état du début de la répétition, puis résolu
test('reprise en pleine formule', …);        // JSON.parse(JSON.stringify(state)) à chaque écran : même fin
test('étape 7 : quatre coins, jamais de « place » ni de « prepare »', …);
test('perdu : les neuf repères ouvrent la bonne partie', …);
test('back ne quitte jamais un mouvement commencé sans passer par « Perdu ? »', …);
test('cube non fini : la première fois on parle du pivot, la seconde du cube remonté', …); // again false puis true
```
- [ ] **Step 3:** `npx vitest run tests/flow.test.ts tests/pupil.test.ts` → échec, modules absents.
- [ ] **Step 4:** écrire `flow.ts` et `cubeFor.ts`.
- [ ] **Step 5:** même commande → tout passe, en moins de 20 s.
- [ ] **Step 6:** commit « Parcours guidé, vérifié sur 1 000 cubes ».

---

### Task 4: Les dessins

**Files:** Create `src/draw/colors.ts`, `src/draw/CubeDrawing.tsx`, `src/draw/Picto.tsx`. Test: `tests/draw.test.tsx`.

**Interfaces — Produces:**
```ts
export const STICKER: Record<Color, string>; // Global Constraints ; X #cfc8b4, K #8fb4ef
export function CubeDrawing(p: { cube: Cube; look: Look; label: string; size?: number }): JSX.Element;
export function Picto(p: { move: Move; status: 'done' | 'now' | 'todo' }): JSX.Element; // décoratif, aria-hidden
export function FormulaStrip(p: { moves: readonly Move[]; now: number; onShow: (i: number) => void }): JSX.Element;
```
- `top` : 3 × 3 vu du dessus. `topSides` : le même, entouré des 12 cases de côté. `right`, `left`, `below` : projection en volume des trois faces visibles, faces cachées éliminées, comme la maquette (lacet 0,6 rad à droite, miroir à gauche ; tangage 0,5 rad, −0,5 pour `below`).
- Pictogramme, repère 48 × 48, trait 5,5 : la flèche remplace la rangée ou la colonne qui tourne.
  `R` `M38.5 43 V8` + `M30.5 15 L38.5 6 L46.5 15` ; `L` `M9.5 5 V40` + `M1.5 33 L9.5 42 L17.5 33` ; `U` `M43 9.5 H8` + `M15 1.5 L6 9.5 L15 17.5` ; `D` `M5 38.5 H40` + `M33 30.5 L42 38.5 L33 46.5` ; `F` `M11.9 31 A14 14 0 1 1 36.1 31` + `M44.4 29.8 L35.4 33.2 L33.6 23.6`. Sens inverse : miroir. Demi-tour : mention « ×2 ».
- `FormulaStrip` : une rangée jusqu'à 6, sinon 4 colonnes ; chaque bouton a pour nom « Revoir le mouvement 2 : monte la face droite d’un quart de tour » et `aria-current="step"` sur l'actuel.

- [ ] **Step 1: tests qui échouent**
```ts
test('chaque dessin de cas montre l’état du cas', …); // look top : les 9 rects ont les couleurs STICKER des 9 cases U, dans l'ordre
test('le volume montre 27 cases', …);                 // right, left, below : 27 polygones de cases
test('formule de 8 : deux rangées de 4', …);          // gridTemplateColumns contient repeat(4
test('demi-tour marqué ×2', …);
test('toucher un pictogramme appelle onShow avec son rang', …);
```
- [ ] **Step 2:** `npx vitest run tests/draw.test.tsx` → échec. **Step 3:** écrire. **Step 4:** tout passe.
- [ ] **Step 5:** commit « Dessins et pictogrammes ».

---

### Task 5: Le cube animé

**Files:** Create `src/cube3d/geometry.ts`, `src/cube3d/scene.ts`, `src/cube3d/CubeStage.tsx`. Test: `tests/geometry.test.ts`, `tests/stage.test.tsx`.

**Interfaces — Produces:**
```ts
export function layerOf(move: Move): { axis: 'x' | 'y' | 'z'; side: 1 | -1; radians: number }; // rotation directe autour de +axe
export function arrowRibbon(move: Move): { points: Vec3[]; triangles: number[] };
export interface CubeScene { set(cube: Cube, move: Move, angle: 'right' | 'left'): void; play(times: 1 | 2): void; half(): void; resize(w: number, h: number): void; dispose(): void }
export function createScene(canvas: HTMLCanvasElement): CubeScene | null; // null si WebGL absent
export function CubeStage(p: { cube: Cube; move: Move; angle: 'right' | 'left'; replay: number; label: string; load?: () => Promise<typeof createScene> }): JSX.Element;
```
- `scene.ts` est chargé à la demande (`import()`), pour que l'accueil n'attende pas Three.js.
- Déroulé : 500 ms de pause, quart de tour en 900 ms, retour au départ, second passage, repos sur le résultat. Mouvement réduit : `half()` à 40 % du quart de tour, `replay` joue une fois.
- `set` annule l'animation en cours et repart de l'état donné. Rendu seulement pendant une animation ou après un changement. Écoute `webglcontextrestored` et `visibilitychange` pour redessiner.
- Flèche posée sur la couche qui tourne, ruban et pointe comme dans la maquette, visible sur les faces vues.
- Sans WebGL : `CubeDrawing` de l'état après le mouvement, à la place du canevas.

- [ ] **Step 1: tests qui échouent**
```ts
test('la rotation 3D dit la même chose que le moteur', () => {
  // pour chaque mouvement utilisé : tourner pos et normal des cases de la couche par layerOf(move)
  // donne la permutation d'applyMoves, les autres cases ne bougent pas
});
test('la pointe de la flèche va dans le sens du mouvement', …); // produit vectoriel du ruban du signe de radians
test('un nouveau mouvement remplace l’animation en cours', …);   // fausse scène : set appelé avec le nouvel état, puis play(2)
test('mouvement réduit : pas de lecture automatique', …);        // half() appelé, play non ; replay → play(1)
test('retour sur la page : la scène se redessine', …);           // visibilitychange et webglcontextrestored → un rendu de plus
test('sans WebGL, un dessin remplace le cube', …);               // load → () => null : role img présent
```
- [ ] **Step 2:** `npx vitest run tests/geometry.test.ts tests/stage.test.tsx` → échec. **Step 3:** écrire. **Step 4:** tout passe.
- [ ] **Step 5:** commit « Cube 3D animé ».

---

### Task 6: Les écrans

**Files:** Create `src/screens/Home.tsx`, `Intro.tsx`, `Explain.tsx` (but, prise en main, préparation, placement), `Cases.tsx`, `MoveScreen.tsx`, `Check.tsx`, `Lost.tsx`, `Help.tsx` (aucun de ces dessins, cube impossible), `Finished.tsx`, `src/screens/Frame.tsx` (barre du haut, fond, panneau), `src/app.tsx`, `src/main.tsx`, `src/styles.css`. Test: `tests/app.test.tsx`.

**Interfaces — Consumes:** Tasks 2 à 5. **Produces:** `export function App(p: { guide: Guide; initialState?: AppState; onState?: (s: AppState) => void }): JSX.Element`. Les écrans ne reçoivent que leur vue, le guide et `dispatch`.

- Mise en page de la maquette : barre du haut (retour, titre, « Perdu ? »), zone du cube qui prend la place restante, panneau blanc, bouton principal en bas. Hauteur `100dvh`, marges de sécurité du téléphone, colonne de 480 px au plus.
- `MoveScreen` : « La formule » et « 2 sur 6 », « fois 2 sur 3 » si répétée, « coin 2 sur 4 » à l'étape 7 avec les avertissements, `FormulaStrip`, phrase, astuce si `moves.length <= 6`, « Revoir », « C’est fait ! ». Si `justResumed` : « Dernier mouvement fait : … ». En vue `undo` : titre « On revient en arrière », même présentation.
- « C’est fait ! » ignore un second appui dans les 350 ms.
- Toucher un pictogramme montre ce mouvement sur le cube ; un bouton « Revenir au mouvement en cours » apparaît ; la progression ne change pas.
- Le titre de l'écran reçoit le focus à chaque changement.

- [ ] **Step 1: tests qui échouent** (happy-dom, fausse scène)
```ts
test('étape 4 de bout en bout', …);       // goTo étape 4, « Une ligne », Place, 6 × « C’est fait ! », « La croix ! », « C’est bon » → étape 5
test('double appui : un seul mouvement', …); // deux clics immédiats → « 2 sur 6 », pas « 3 sur 6 »
test('un pictogramme ne change pas la progression', …);
test('« Perdu ? » en pleine formule propose de reprendre ou de revenir au début', …);
test('aucune lettre de notation à l’écran', …); // textes et aria-label de tous les types de vue, expression de la tâche 2
test('tous les boutons ont un nom', …);
```
- [ ] **Step 2:** `npx vitest run tests/app.test.tsx` → échec. **Step 3:** écrire. **Step 4:** tout passe ; `npm run build` réussit.
- [ ] **Step 5:** contrôle visuel dans le navigateur, 390 × 844 puis 360 × 640, face à la maquette : écran de cas, formule de 6, formule de 8. À 360 × 640, le bas de « C’est fait ! » est à 640 au plus et la page ne défile pas.
- [ ] **Step 6:** commit « Écrans du guide ».

---

### Task 7: Progression, bouton retour, écran allumé

**Files:** Create `src/flow/storage.ts`, `src/device/backButton.ts`, `src/device/wakeLock.ts`. Modify `src/app.tsx`, `src/main.tsx`. Test: `tests/device.test.tsx`.

**Interfaces — Produces:**
```ts
export function load(guide: Guide, store?: Storage): AppState; // clé 'cube-guide:v1' ; s'ouvre toujours sur l'accueil
export function save(state: AppState, store?: Storage): void;
export function useBackButton(canGoBack: boolean, onBack: () => void): void;
export function useWakeLock(active: boolean): void; // actif hors accueil, intro et fin
```
- `load` vérifie la forme, les rangs d'étape et de partie, et l'existence du cas dans le guide. Au moindre doute : `initial`, avec `introSeen` conservé s'il est lisible.
- `useBackButton` garde une entrée d'historique d'avance tant que `canGoBack`, et la remet après chaque retour.
- `useWakeLock` redemande le verrou quand la page redevient visible. Refus ou absence : silence.

- [ ] **Step 1: tests qui échouent**
```ts
test('fermer en pleine formule puis « Reprendre » : même mouvement, avec le rappel', …);
test.each(['{', '{"v":9}', '{"view":{"v":"move","step":99}}', 'null'])('progression illisible %s : accueil', …);
test('stockage interdit : l’application marche', …);  // getItem et setItem lèvent une erreur
test('retour du téléphone : écran précédent, puis sortie depuis l’accueil', …);
test('le verrou d’écran est repris au retour sur la page', …);
```
- [ ] **Step 2:** `npx vitest run tests/device.test.tsx` → échec. **Step 3:** écrire. **Step 4:** tout passe.
- [ ] **Step 5:** commit « Progression, bouton retour et écran allumé ».

---

### Task 8: Installation, hors ligne, mise en ligne automatique

**Files:** Create `public/icon.svg`, `public/pwa-192.png`, `public/pwa-512.png`, `public/maskable-512.png`, `public/apple-touch-icon.png`, `.github/workflows/deploy.yml`, `README.md`. Modify `vite.config.ts`, `index.html`. Test: `tests/build.test.ts`.

- `vite.config.ts` : `base: '/RubiksCubeGuide/'` ; `VitePWA({ registerType: 'prompt', injectRegister: 'script' })`, sans appel qui force la mise à jour : la nouvelle version attend la fermeture. Préchargement de tous les fichiers construits, polices comprises (`woff2`).
- Manifeste : `name` « Rubik’s Cube Guide », `short_name` « Cube Guide », `lang` fr, `display` standalone, `orientation` portrait, `start_url` et `scope` `/RubiksCubeGuide/`, `theme_color` et `background_color` `#ffcf0d`.
- Icône : le cube de la maquette sur fond jaune, produite par `CubeDrawing` ; PNG rendus une fois puis enregistrés dans le dépôt.
- `deploy.yml` : sur `push` vers `master`, Node 22, `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact`, `actions/deploy-pages`, permissions `pages: write` et `id-token: write` seulement.
- `README.md` : à quoi sert l'application, son adresse, comment l'installer sur téléphone, comment la lancer en local.

- [ ] **Step 1: test qui échoue** : après `npm run build`, `dist/manifest.webmanifest` a les valeurs ci-dessus, `dist/sw.js` cite `index.html`, les fichiers `.js`, `.css` et `.woff2`, et aucun fichier de `dist` ne charge d'adresse `https://` externe. À lancer avec `npm run test:build` (construction puis ce test), hors de `npm test`.
- [ ] **Step 2:** échec. **Step 3:** écrire. **Step 4:** `npm run test:build` passe.
- [ ] **Step 5:** `npm run preview`, charger une fois, arrêter le serveur, recharger : l'application s'ouvre et un mouvement s'anime.
- [ ] **Step 6:** commit « Application installable et mise en ligne automatique ».

---

### Task 9: Vérification complète et mise en ligne

- [ ] **Step 1:** `npm test && npm run test:build` → tout passe.
- [ ] **Step 2:** parcours réel dans le navigateur, format téléphone : première ouverture, intro, étapes 1 à 7 avec un cube simulé, « Perdu ? », fermeture et reprise en pleine formule, aucune erreur en console. Contrôle 360 × 640 de la tâche 6 refait sur la version construite.
- [ ] **Step 3:** relecture d'ensemble selon la méthode d'exécution choisie ; corriger ce qui est retenu.
- [ ] **Step 4: demander l'accord** du propriétaire pour envoyer `master` sur GitHub et régler la source de Pages sur « GitHub Actions ».
- [ ] **Step 5:** `git push -u origin master`, régler Pages, suivre la mise en ligne jusqu'au bout. Ouvrir https://romigour.github.io/RubiksCubeGuide/ et vérifier que l'accueil et un mouvement s'affichent.
- [ ] **Step 6:** remettre au propriétaire la liste à essayer sur son téléphone, cube en main : installation, mode avion, lisibilité téléphone posé, fluidité, et finir un cube mélangé sans aide.
