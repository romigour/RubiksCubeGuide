// Check of the method, not part of the app. Usage: node docs/verification-methode.mjs [number of cubes]
// Question answered: does the guide's case-by-case method finish ANY scrambled cube?
// Cubies are {pos:[x,y,z], col:{ 'x,y,z' normal : colour }}. x=right, y=up, z=front.
const N = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
// Yellow up, green front => orange right (standard colour scheme).
const COL = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };
const key = (v) => v.join(',');
const rot = {
  x: ([x, y, z]) => [x, z, -y], // clockwise seen from +x : F->U->B->D
  y: ([x, y, z]) => [-z, y, x], // clockwise seen from +y : F->L->B->R
  z: ([x, y, z]) => [y, -x, z], // clockwise seen from +z : U->R->D->L
};
const times = (f, n) => (v) => { for (let i = 0; i < n; i++) v = f(v); return v.map((c) => c + 0); };
const MOVES = {
  R: [(p) => p[0] === 1, rot.x, 1], L: [(p) => p[0] === -1, rot.x, 3],
  U: [(p) => p[1] === 1, rot.y, 1], D: [(p) => p[1] === -1, rot.y, 3],
  F: [(p) => p[2] === 1, rot.z, 1], B: [(p) => p[2] === -1, rot.z, 3],
  y: [() => true, rot.y, 1], // turn the whole cube
};
function solved() {
  const c = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    if (!x && !y && !z) continue;
    const col = {};
    for (const f in N) { const n = N[f]; if (n[0] * x + n[1] * y + n[2] * z === 1) col[key(n)] = COL[f]; }
    c.push({ pos: [x, y, z], col });
  }
  return c;
}
let turns = 0;
function apply(c, alg) {
  for (const m of alg.trim().split(/\s+/)) {
    if (!m) continue;
    const [sel, r, base] = MOVES[m[0]];
    const n = (base * (m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1)) % 4;
    const f = times(r, n);
    if (m[0] !== 'y') turns++;
    for (const q of c) if (sel(q.pos)) {
      q.pos = f(q.pos);
      const col = {};
      for (const k in q.col) col[key(f(k.split(',').map(Number)))] = q.col[k];
      q.col = col;
    }
  }
}
const posOf = (s) => [...s].reduce((a, f) => a.map((v, i) => v + N[f][i]), [0, 0, 0]);
const at = (c, s) => c.find((q) => key(q.pos) === key(posOf(s)));
const st = (c, s, f) => at(c, s).col[key(N[f])]; // sticker of piece at s on face f
const ctr = (c, f) => st(c, f, f);
const cols = (q) => Object.values(q.col).sort().join('');
const SIDES = ['F', 'R', 'B', 'L'];
const right = { F: 'R', R: 'B', B: 'L', L: 'F' };
const seen = {}; // case usage statistics
const use = (s) => (seen[s] = (seen[s] || 0) + 1);
function guard(n, msg) { if (n > 60) throw new Error('loop: ' + msg); }
let looks = 0;

function daisy(c) {
  const petals = () => SIDES.filter((f) => st(c, 'U' + f, 'U') === 'W').length;
  const free = (slot) => { for (let i = 0; i < 4 && st(c, 'U' + slot, 'U') === 'W'; i++) apply(c, 'U'); };
  for (let n = 0; petals() < 4; n++) {
    guard(n, 'daisy'); looks++;
    let done = false;
    for (let i = 0; i < 4 && !done; i++) {
      if (st(c, 'FR', 'F') === 'W') { use('1a middle-right'); free('R'); apply(c, 'R'); done = true; }
      else if (st(c, 'FL', 'F') === 'W') { use('1a middle-left'); free('L'); apply(c, "L'"); done = true; }
      else if (st(c, 'DF', 'D') === 'W') { use('1a bottom facing down'); free('F'); apply(c, 'F2'); done = true; }
      else if (st(c, 'DF', 'F') === 'W') { use('1a bottom facing you'); free('F'); apply(c, "F' U' R U"); done = true; }
      else if (st(c, 'UF', 'F') === 'W') { use('1a top facing you'); apply(c, "F U' R U"); done = true; }
      else apply(c, 'y');
    }
    if (!done) throw new Error('daisy: no case matches');
  }
}
function cross(c) {
  for (let k = 0; k < 4; k++) {
    let done = false;
    for (let i = 0; i < 4 && !done; i++) {
      for (let j = 0; j < 4 && !done; j++) {
        if (st(c, 'UF', 'U') === 'W' && st(c, 'UF', 'F') === ctr(c, 'F')) { apply(c, 'F2'); done = true; }
        else apply(c, 'U');
      }
      if (!done) apply(c, 'y');
    }
    if (!done) throw new Error('cross: petal not matched');
  }
}
const okCross = (c) => SIDES.every((f) => st(c, 'D' + f, 'D') === 'W' && st(c, 'D' + f, f) === ctr(c, f));
const cornerOk = (c, a) => { const b = right[a]; const s = 'D' + a + b; return st(c, s, 'D') === 'W' && st(c, s, a) === ctr(c, a) && st(c, s, b) === ctr(c, b); };
const okCorners = (c) => okCross(c) && SIDES.every((a) => cornerOk(c, a));
function corners(c) {
  for (let n = 0; !okCorners(c); n++) {
    guard(n, 'corners'); looks++;
    const top = SIDES.some((a) => cols(at(c, 'U' + a + right[a])).includes('W'));
    if (top) {
      // turn cube + top until a white corner sits above its own slot, at front right
      let done = false;
      for (let i = 0; i < 4 && !done; i++) {
        for (let j = 0; j < 4 && !done; j++) {
          if (cols(at(c, 'UFR')) === ['W', ctr(c, 'F'), ctr(c, 'R')].sort().join('')) {
            use('2 corner on top');
            // the place of the white sticker gives the exact number of repetitions
            const w = ['R', 'U', 'F'].find((f) => st(c, 'UFR', f) === 'W'); const r = { R: 1, U: 3, F: 5 }[w]; use('2 white on ' + w);
            for (let k = 0; k < r; k++) apply(c, "R U R' U'");
            if (!cornerOk(c, 'F')) throw new Error('corner count wrong for white on ' + w);
            maxReps = Math.max(maxReps, r); done = true;
          } else apply(c, 'U');
        }
        if (!done) apply(c, 'y');
      }
      if (!done) throw new Error('corners: no slot');
    } else {
      use('2 corner stuck below');
      while (cornerOk(c, 'F')) apply(c, 'y');
      apply(c, "R U R' U'");
    }
  }
}
let maxReps = 0;
const midOk = (c, a) => { const b = right[a]; return st(c, a + b, a) === ctr(c, a) && st(c, a + b, b) === ctr(c, b); };
const okMiddle = (c) => okCorners(c) && SIDES.every((a) => midOk(c, a));
function middle(c) {
  for (let n = 0; !okMiddle(c); n++) {
    guard(n, 'middle'); looks++;
    const top = SIDES.some((f) => !cols(at(c, 'U' + f)).includes('Y'));
    if (top) {
      let done = false;
      for (let i = 0; i < 4 && !done; i++) {
        for (let j = 0; j < 4 && !done; j++) {
          const e = at(c, 'UF');
          if (!cols(e).includes('Y') && st(c, 'UF', 'F') === ctr(c, 'F')) {
            if (st(c, 'UF', 'U') === ctr(c, 'R')) { use('3 goes right'); apply(c, "U R U' R' U' F' U F"); }
            else { use('3 goes left'); apply(c, "U' L' U L U F U' F'"); }
            done = true;
          } else apply(c, 'U');
        }
        if (!done) apply(c, 'y');
      }
      if (!done) throw new Error('middle: not matched');
    } else {
      use('3 edge stuck in the middle');
      while (midOk(c, 'F')) apply(c, 'y');
      apply(c, "U R U' R' U' F' U F");
    }
  }
}
const yEdges = (c) => ['B', 'R', 'F', 'L'].map((f) => st(c, 'U' + f, 'U') === 'Y'); // back,right,front,left
function yellowCross(c) {
  let n = 0;
  for (; ; n++) {
    guard(n, 'yellow cross');
    const count = yEdges(c).filter(Boolean).length;
    if (count === 4) break;
    if (count % 2) throw new Error('impossible yellow edges ' + count);
    looks++;
    if (count === 0) use('4 dot');
    else if (yEdges(c)[0] === yEdges(c)[2]) { use('4 line'); while (!yEdges(c)[3]) apply(c, 'U'); }
    else { use('4 angle'); while (!(yEdges(c)[0] && yEdges(c)[3])) apply(c, 'U'); }
    apply(c, "F R U R' U' F'");
  }
  maxLooks[4] = Math.max(maxLooks[4] || 0, n);
}
const maxLooks = {};
const eOk = (c, f) => st(c, 'U' + f, f) === ctr(c, f);
function alignEdges(c) {
  let n = 0;
  for (; ; n++) {
    guard(n, 'align edges');
    // turn the top until at least two side colours match
    let best = 0, bi = 0;
    for (let i = 0; i < 4; i++) { const k = SIDES.filter((f) => eOk(c, f)).length; if (k > best) { best = k; bi = i; } apply(c, 'U'); }
    turns -= 4;
    for (let i = 0; i < bi; i++) apply(c, 'U');
    if (best === 4) break;
    if (best < 2) throw new Error('align: fewer than two');
    looks++;
    if (eOk(c, 'F') === eOk(c, 'B')) use('5 two opposite');
    else { use('5 two neighbours'); while (!(eOk(c, 'B') && eOk(c, 'R'))) apply(c, 'y'); }
    apply(c, "R U R' U R U2 R' U");
  }
  maxLooks[5] = Math.max(maxLooks[5] || 0, n);
}
const cPlaced = (c, a) => cols(at(c, 'U' + a + right[a])) === ['Y', ctr(c, a), ctr(c, right[a])].sort().join('');
function placeCorners(c) {
  let n = 0;
  for (; ; n++) {
    guard(n, 'place corners');
    const ok = SIDES.filter((a) => cPlaced(c, a)).length;
    if (ok === 4) break;
    if (ok > 1) throw new Error('impossible corners ' + ok);
    looks++;
    if (ok === 1) { use('6 one placed'); while (!cPlaced(c, 'F')) apply(c, 'y'); } else use('6 none placed');
    apply(c, "U R U' L' U R' U' L");
  }
  maxLooks[6] = Math.max(maxLooks[6] || 0, n);
}
function orientCorners(c) {
  for (let k = 0; k < 4; k++) {
    // same cube position for the four corners; the yellow sticker gives the exact number of repetitions
    const y = ['U', 'F', 'R'].find((f) => st(c, 'UFR', f) === 'Y'); const r = { U: 0, F: YF, R: YR }[y]; use('7 yellow on ' + y); looks++;
    for (let j = 0; j < r; j++) apply(c, "R' D' R D");
    if (st(c, 'UFR', 'U') !== 'Y') throw new Error('orient count wrong for yellow on ' + y);
    if (PIVOT && k === 0) apply(c, 'y'); // mistake: turning the whole cube during step 7
    maxOrient = Math.max(maxOrient, r);
    apply(c, 'U');
  }
}
let maxOrient = 0;
const YF = 4, YR = 2, PIVOT = !!process.env.PIVOT;
const isSolved = (c) => Object.keys(N).every((f) => c.every((q) => !(key(N[f]) in q.col) || q.col[key(N[f])] === ctr(c, f)));

// sanity checks of the move engine
{
  const c = solved(); for (let i = 0; i < 6; i++) apply(c, "R U R' U'"); if (!isSolved(c)) throw new Error('sexy x6');
  const d = solved(); for (let i = 0; i < 105; i++) apply(d, 'R U'); if (!isSolved(d)) throw new Error('RU order 105');
  const e = solved(); apply(e, 'R U'); if (isSolved(e)) throw new Error('trivial');
}
const RUNS = Number(process.argv[2] || 2000);
let tot = 0, worst = 0, totLooks = 0, fails = 0;
for (let i = 0; i < RUNS; i++) {
  const c = solved();
  const s = Array.from({ length: 30 }, () => 'URFDLB'[Math.floor(Math.random() * 6)] + ['', "'", '2'][Math.floor(Math.random() * 3)]).join(' ');
  apply(c, s); turns = 0; looks = 0;
  try {
    daisy(c); cross(c); if (!okCross(c)) throw new Error('white cross');
    corners(c); middle(c); yellowCross(c); if (!okMiddle(c)) throw new Error('step 4 broke layers');
    alignEdges(c); placeCorners(c); if (!okMiddle(c)) throw new Error('step 6 broke layers');
    orientCorners(c); if (!isSolved(c)) throw new Error('not solved');
  } catch (err) { if (fails++ < 3) console.log('FAIL', err.message, '|', s); }
  tot += turns; worst = Math.max(worst, turns); totLooks += looks;
}
console.log({ RUNS, fails, avgMoves: Math.round(tot / RUNS), worstMoves: worst, avgLooks: +(totLooks / RUNS).toFixed(1), maxCornerReps: maxReps, maxOrientReps: maxOrient, maxLooks });
console.log(Object.entries(seen).sort().map(([k, v]) => k.padEnd(30) + (v / RUNS).toFixed(2) + ' per solve').join('\n'));
