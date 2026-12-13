#!/usr/bin/env node
/* Headless test for the EVENT HORIZON LAB.
 * Physics: the Paczyński–Wiita dynamics must show the real GR signatures —
 * stable circles outside 3 r_s, plunge inside, precession that grows near the
 * hole, exact static clock rates, Oberth escape from a deep dive.
 * UI: stubbed-DOM run of the whole page drives every lesson, the horizon
 * plunge/reset, and the panels. Usage: node test-hole.js -> HOLE: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

/* ---------------- stub DOM (same harness style as test-well.js) ---------------- */
let clock = 0;
const drawCalls = { n: 0 };
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }) };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
    'fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','quadraticCurveTo',
    'bezierCurveTo','rect','fill','stroke','clip','fillText','strokeText','setLineDash','drawImage'])
    c[m] = () => { drawCalls.n++; };
  return c;
}
function elStub(id) {
  return { id, style: {}, dataset: {}, children: [], textContent: '', value: '', disabled: false, onclick: null,
    _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener() {}, removeEventListener() {},
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}
const els = {};
const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
  createElement(tag) { return elStub(tag); }, addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
let rafPending = null;
const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame(cb) { rafPending = cb; return 1; },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  performance: { now: () => clock },
  AudioContext: undefined, webkitAudioContext: undefined };

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] + '\n;globalThis.__H={HOLE,G,hyp};\n';
const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout, clearTimeout, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { HOLE, G, hyp } = sandbox.__H;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
function frames(n, dt) { dt = dt || 1 / 60;
  for (let i = 0; i < n; i++) { const cb = rafPending; rafPending = null;
    if (!cb) throw new Error('main loop stopped'); clock += dt * 1000; cb(clock); } }

const RS = HOLE.RS, MU = HOLE.MU, C = HOLE.C;
chk('r_s matches 2μ/c² for Sgr A*', Math.abs(RS - 2 * MU / (C * C)) < 1 && RS > 1.2e7 && RS < 1.24e7,
  'r_s=' + Math.round(RS).toLocaleString('en-US') + ' km');

/* ---------------- pure physics (no UI) ---------------- */
// coast integrator mirroring the lab's own step (same rk4h/hdt)
function coastH(S, tMax, onStep) {
  const s = [S.x, S.y, S.vx, S.vy]; let t = 0;
  while (t < tMax) {
    const r = hyp(s[0], s[1]);
    if (r < RS * 1.005 || r > 500 * RS || !isFinite(r)) break;
    const dt = HOLE.hdt(r);
    const ns = HOLE.rk4h(s, dt, null);
    s[0] = ns[0]; s[1] = ns[1]; s[2] = ns[2]; s[3] = ns[3]; t += dt;
    if (onStep && onStep(s, t)) break;
  }
  return { s, t, r: hyp(s[0], s[1]) };
}

// 1. circular orbit far out is genuinely circular
(function () {
  const S = HOLE.circState(10 * RS);
  let rMin = 1e18, rMax = 0;
  coastH(S, 60000, s => { const r = hyp(s[0], s[1]); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); });
  chk('PW circular orbit at 10 r_s holds its radius', (rMax - rMin) / (10 * RS) < 0.005,
    'wobble ' + ((rMax - rMin) / (10 * RS) * 100).toFixed(3) + '%');
})();

// 2. the ISCO: same -1% nudge — bounded outside 3 r_s, death spiral inside
(function () {
  const near = HOLE.circState(2.6 * RS); near.vy *= 0.99;
  const far = HOLE.circState(8 * RS); far.vy *= 0.99;
  let nearMin = 1e18, farMin = 1e18;
  coastH(near, 30000, s => { nearMin = Math.min(nearMin, hyp(s[0], s[1])); return nearMin < RS * 1.01; });
  coastH(far, 120000, s => { farMin = Math.min(farMin, hyp(s[0], s[1])); });
  chk('inside 3 r_s a 1% nudge plunges through the horizon', nearMin < RS * 1.01,
    'min r = ' + (nearMin / RS).toFixed(2) + ' r_s');
  chk('outside 3 r_s the same nudge just makes an oval', farMin > 5 * RS,
    'min r = ' + (farMin / RS).toFixed(2) + ' r_s');
})();

// 3. precession: petals near the hole, near-closure far away
function precession(rp, ra, laps) {
  const S = HOLE.orbState(rp, ra);
  const peri = [];
  let pr = null, pd = 0;
  coastH(S, 5e7, s => {
    const r = hyp(s[0], s[1]);
    if (pr !== null) { const d = r - pr;
      if (pd < 0 && d >= 0) peri.push(Math.atan2(s[1], s[0]));
      pd = d; }
    pr = r; return peri.length >= laps + 1;
  });
  if (peri.length < 2) return null;
  let sum = 0;
  for (let i = 1; i < peri.length; i++) {
    let d = peri[i] - peri[i - 1];
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    sum += Math.abs(d);
  }
  return sum / (peri.length - 1);
}
(function () {
  const near = precession(4 * RS, 13 * RS, 4);
  const far = precession(60 * RS, 100 * RS, 3);
  chk('orbit near the hole precesses hard (the rosette)', near !== null && near > 0.5,
    near === null ? 'no periapsis found' : (near / Math.PI * 180).toFixed(1) + '°/orbit');
  chk('far orbit nearly closes — distance tames relativity', far !== null && far < near / 4 && far > 0,
    far === null ? 'no periapsis found' : (far / Math.PI * 180).toFixed(1) + '°/orbit');
})();

// 4. clocks: circular hold integrates to exactly the static Schwarzschild rate
(function () {
  const S = HOLE.circState(4 * RS);
  const s = [S.x, S.y, S.vx, S.vy]; let t = 0, tau = 0;
  while (t < 5000) { const r = hyp(s[0], s[1]); const dt = HOLE.hdt(r);
    const ns = HOLE.rk4h(s, dt, null); s[0]=ns[0]; s[1]=ns[1]; s[2]=ns[2]; s[3]=ns[3];
    t += dt; tau += HOLE.dilate(hyp(s[0], s[1])) * dt; }
  const want = HOLE.dilate(4 * RS);
  chk('clock rate at 4 r_s integrates to √(1−r_s/r) = ' + want.toFixed(4),
    Math.abs(tau / t - want) < 1e-3, 'measured ' + (tau / t).toFixed(4));
})();

// 5. Oberth escape: burn at the bottom of the dive -> positive energy -> gone
(function () {
  const S = HOLE.orbState(2.6 * RS, 40 * RS, 'ap');
  const s = [S.x, S.y, S.vx, S.vy];
  let phase = 'dive', dv = 0, escaped = false, pr = null, pd = 0;
  for (let i = 0; i < 400000; i++) {
    const r = hyp(s[0], s[1]);
    if (r < RS * 1.005 || !isFinite(r)) break;
    let dt = HOLE.hdt(r), tv = null;
    if (phase === 'dive') {                       // detect periapsis passage
      if (pr !== null && pd < 0 && r - pr >= 0 && r < 4 * RS) phase = 'burn';
      pd = pr === null ? 0 : r - pr; pr = r;
    }
    if (phase === 'burn') {
      const E = 0.5 * (s[2] * s[2] + s[3] * s[3]) - MU / (r - RS);
      if (E > 0.02 * C * C) phase = 'coast';
      else { dt = Math.min(dt, 0.25); const v = hyp(s[2], s[3]);
        tv = [HOLE.ACC * s[2] / v, HOLE.ACC * s[3] / v]; dv += HOLE.ACC * dt; }
    }
    if (phase === 'coast' && r > 120 * RS) { escaped = true; break; }
    const ns = HOLE.rk4h(s, dt, tv); s[0]=ns[0]; s[1]=ns[1]; s[2]=ns[2]; s[3]=ns[3];
  }
  const vOut = hyp(s[2], s[3]);
  chk('deep prograde burn robs the pit — probe escapes past 120 r_s', escaped,
    'burn ' + Math.round(dv).toLocaleString('en-US') + ' km/s, leaves at ' + (vOut / C * 100).toFixed(1) + '% c');
})();

/* ---------------- UI drive ---------------- */
chk('page exposes the lab', !!HOLE && typeof HOLE.open === 'function');
try { HOLE.open(); frames(20); } catch (e) { chk('HOLE.open()', false, e.message + '\n' + e.stack); }
chk('open() enters hole mode', G.mode === 'hole', 'mode=' + G.mode);
chk('renders to the canvas', drawCalls.n > 300, drawCalls.n + ' canvas ops in 20 frames');
chk('side panel shows r in Schwarzschild radii', els.hRbig._html.includes('r_s'), els.hRbig._html);

HOLE.LESSONS.forEach((L, i) => {
  let err = null;
  try { HOLE.setLesson(i); frames(180); } catch (e) { err = e; }
  const S = HOLE.S;
  const fine = !err && ['x','y','vx','vy','t','tau'].every(k => Number.isFinite(S[k]));
  chk('lesson ' + (i + 1) + ' "' + L.name + '" flies 180 frames', fine,
    err ? err.message : 'r=' + (hyp(S.x, S.y) / RS).toFixed(1) + ' r_s');
});
chk('lessons with predictions have exactly one correct choice',
  HOLE.LESSONS.every(L => !L.predict || L.predict.choices.filter(c => c.ok).length === 1));

// dive through the horizon in lesson 2: message, then auto-reset
(function () {
  HOLE.setLesson(1); HOLE.speedIdx = 4;
  HOLE.thrust = -1; frames(10); HOLE.thrust = 0;   // kill orbital speed, then release and fall
  let sawMsg = false;
  for (let i = 0; i < 2000 && !sawMsg; i += 10) { frames(10); sawMsg = HOLE.fell; }
  const msgShown = els.hMsg.className.includes('on');
  clock += 3500; frames(5);                      // ride past the auto-reset timer
  chk('retro dive crosses the horizon and shows the message', sawMsg && msgShown,
    'fell=' + sawMsg + ' msg=' + msgShown);
  chk('…and the probe auto-resets outside', !HOLE.fell && hyp(HOLE.S.x, HOLE.S.y) > 5 * RS,
    'r=' + (hyp(HOLE.S.x, HOLE.S.y) / RS).toFixed(1) + ' r_s');
})();

// clocks in the UI actually diverge
(function () {
  HOLE.setLesson(5); HOLE.speedIdx = 3; frames(240);
  chk('twin clocks diverge on screen', HOLE.S.tau < HOLE.S.t * 0.95,
    'you=' + Math.round(HOLE.S.tau) + ' s vs far=' + Math.round(HOLE.S.t) + ' s');
})();

// exit returns to the title screen and the game still runs
(function () {
  HOLE.close();
  chk('exit returns to title', G.mode === 'title', 'mode=' + G.mode);
  let err = null; try { frames(10); } catch (e) { err = e; }
  chk('game demo loop still steps after exit', !err, err && err.message);
  HOLE.open(); frames(5);
  chk('re-entering the lab works', G.mode === 'hole');
})();

/* ---- escape speed is Michell's claim, and the row has to be able to make it ----------------
   The shipped row used the PW potential's own escape speed, √(2μ/(r−r_s)). That is the right
   number for THIS SIM's dynamics but it is not the number the lesson narrates: it read 100% of
   c at 2 r_s — a whole Schwarzschild radius above the horizon — and 707% of c at 1.02 r_s, the
   deepest the probe can go. Every assertion below fails against that form. */
{
  const RS = HOLE.RS, C = HOLE.C, pct = r => HOLE.vEsc(r) / C * 100;
  chk('the horizon is where Michell said it is: escape speed reaches EXACTLY c at r_s',
    Math.abs(pct(RS) - 100) < 1e-9, pct(RS).toFixed(4) + '% of c');
  chk('…and never exceeds c anywhere at or outside it',
    [1, 1.02, 1.5, 2, 3, 6, 25, 200].every(k => pct(k * RS) <= 100 + 1e-9),
    [1, 1.02, 2, 3].map(k => k + 'r_s ' + pct(k * RS).toFixed(1) + '%').join(', '));
  chk('the deepest the probe can reach still reads below c, not a multiple of it',
    pct(1.02 * RS) > 95 && pct(1.02 * RS) < 100, pct(1.02 * RS).toFixed(1) + '% of c at 1.02 r_s');
  /* The lesson narrates "it passes 30%, 50%, 70% of c… at the horizon it reaches c". Derived
     from the shipped formula, not quoted: each waypoint must fall OUTSIDE the horizon, and
     they must be met in that order on the way down from the lesson's own start radius. */
  const start = 25 * RS;
  const rAt = t => { let r = start; while (pct(r) < t && r > RS * 0.5) r -= RS * 1e-4; return r; };
  const w = [30, 50, 70].map(rAt);
  chk('the 30 / 50 / 70% waypoints the lesson names are all outside the horizon',
    w.every(r => r > RS), w.map((r, i) => [30, 50, 70][i] + '% @ ' + (r / RS).toFixed(2) + ' r_s').join(', '));
  chk('…and are met in order while sinking from the lesson\'s own start radius',
    start > w[0] && w[0] > w[1] && w[1] > w[2] && w[2] > RS);
  chk('escape speed still grows without limit below the horizon — the answer the lesson marks correct',
    pct(0.5 * RS) > 100 && pct(0.01 * RS) > pct(0.5 * RS));

  /* The dynamics must NOT have moved: escape is decided by PW energy, not by this row. */
  chk('escape is still decided by the PW energy the sim integrates, not by the display',
    HOLE.eOf({ x: 25 * RS, y: 0, vx: 0, vy: HOLE.vCirc(25 * RS) }) < 0);
  chk('…and a probe given the PW escape speed really does have positive energy',
    HOLE.eOf({ x: 25 * RS, y: 0, vx: 0, vy: Math.sqrt(2 * HOLE.MU / (25 * RS - RS)) * 1.0001 }) > 0);
  /* The signature the PW potential exists for is untouched: a circular orbit is stable
     outside 3 r_s and there is none inside it. */
  chk('the ISCO is still exactly 3 r_s — the PW potential is unchanged',
    isFinite(HOLE.vCirc(3.001 * RS)) && HOLE.vCirc(3 * RS) > 0 &&
    Math.abs(HOLE.vCirc(4 * RS) - Math.sqrt(HOLE.MU * 4 * RS) / (4 * RS - RS)) < 1e-9);
}

/* ---- nothing on screen outruns light ("Rob the pit" left at 1.5 c after a long burn) ---- */
{
  const RS = HOLE.RS, C = HOLE.C, MU = HOLE.MU;
  chk('displayed speed stays below c however fast the integrated velocity gets',
    [0.5, 1, 1.5, 2.6, 10, 1e3].every(k => HOLE.seen(k * C) < C), (HOLE.seen(2.6 * C) / C).toFixed(3) + ' c for u = 2.6 c');
  chk('…and is the plain speed when slow (1,000 km/s reads 1,000 km/s to 0.001%)',
    Math.abs(HOLE.seen(1000) - 1000) < 0.01);
  chk('a fall from rest far away shows the Schwarzschild local speed c·√(r_s/r), which equals the ESCAPE SPEED row',
    [1.05, 1.5, 2, 3, 10, 40].every(k => { const r = k * RS, u = Math.sqrt(2 * MU / (r - RS));
      return Math.abs(HOLE.seen(u) - C * Math.sqrt(RS / r)) < 1e-6 * C && Math.abs(HOLE.seen(u) - HOLE.vEsc(r)) < 1e-6 * C; }));
  // the reported case: the lesson's dive, 200 s prograde at the low point, then out
  HOLE.setLesson(HOLE.LESSONS.length - 1); HOLE.speedIdx = 2;
  const S = HOLE.S; let pr = Infinity, burned = 0, peri = false, steps = 0;
  while (!HOLE.escaped && !HOLE.fell && steps++ < 2e6) {
    const r = Math.hypot(S.x, S.y); if (!peri && r > pr) peri = true; pr = r;
    let dt = HOLE.hdt(r), tv = null;
    if (peri && burned < 200) { dt = Math.min(dt, 0.25); const v = Math.hypot(S.vx, S.vy);
      tv = [HOLE.ACC * S.vx / v, HOLE.ACC * S.vy / v]; burned += dt; }
    const n = HOLE.rk4h([S.x, S.y, S.vx, S.vy], dt, tv); S.x = n[0]; S.y = n[1]; S.vx = n[2]; S.vy = n[3];
    if (Math.hypot(S.x, S.y) > 120 * RS && HOLE.eOf(S) > 0) HOLE.escape();
  }
  const pctOut = +(/\(([\d.]+)% of light speed\)/.exec(els.hMsg._html) || [])[1];
  HOLE.hud();
  const pctHud = +(/([\d.]+)%<\/td>/.exec(els.hTable._html) || [])[1];
  chk('Rob the pit, 200 s burn: the integrated speed is past c but the escape message reads below it',
    Math.hypot(S.vx, S.vy) > C && pctOut > 50 && pctOut < 100, pctOut + '% of light speed');
  chk('…and so does the HUD\'s % OF c row', pctHud > 50 && pctHud < 100, pctHud + '%');
}

console.log(ok ? '\nHOLE: ALL PASS' : '\nHOLE: SOME FAILED');
process.exitCode = ok ? 0 : 1;
