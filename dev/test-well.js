#!/usr/bin/env node
/* Headless smoke + physics test for the ENERGY WELL LAB feature.
 *
 * Loads the *whole* <script> out of orbit-academy.html into a stubbed DOM +
 * 2-D canvas, drives the real requestAnimationFrame main loop, and flies every
 * lesson. Catches runtime errors, NaN leaks and physics drift in the code the
 * browser actually runs — extract-core.py/test-play.js cover only the part of
 * the file above the GAME STATE banner, so the lab is invisible to them.
 *
 * Usage:  cd dev && node test-well.js      Required output: WELL: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

/* ---------------- stub DOM ---------------- */
let clock = 0;
const drawCalls = { n: 0 };
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = {
    canvas: null, globalAlpha: 1, shadowBlur: 0,
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }),
  };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
    'fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','quadraticCurveTo',
    'bezierCurveTo','rect','fill','stroke','clip','fillText','strokeText','setLineDash','drawImage'])
    c[m] = () => { drawCalls.n++; };
  return c;
}
function elStub(id) {
  const e = {
    id, style: {}, dataset: {}, children: [], textContent: '', value: '',
    disabled: false, onclick: null,
    _html: '',
    get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; }, // match DOM: clearing HTML drops children
    classList: { s: new Set(),
      add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); }, // DOM keeps className and classList in sync
    appendChild(k) { this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener() {}, removeEventListener() {},
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {},
  };
  return e;
}
const els = {};
const document = {
  getElementById(id) { return els[id] || (els[id] = elStub(id)); },
  createElement(tag) { return elStub(tag); },
  addEventListener() {}, body: elStub('body'), documentElement: elStub('html'),
};
let rafPending = null;
const win = {
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame(cb) { rafPending = cb; return 1; },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  performance: { now: () => clock },
  AudioContext: undefined, webkitAudioContext: undefined,
};

/* ---------------- load the page script ---------------- */
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const m = html.match(/<script>\n([\s\S]*)<\/script>/);
if (!m) { console.error('could not find the <script> block'); process.exit(1); }
const src = m[1] + '\n;globalThis.__X={WELL,G,UI,LEVELS,MU_E,R_E,elements,frame};\n';

const sandbox = {
  document, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout, clearTimeout, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null,
};
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { WELL, G, UI, MU_E, R_E, elements } = sandbox.__X;

/* ---------------- harness ---------------- */
let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
// run the page's own rAF loop for n frames of dt seconds
function frames(n, dt) {
  dt = dt || 1 / 60;
  for (let i = 0; i < n; i++) {
    const cb = rafPending; rafPending = null;
    if (!cb) throw new Error('main loop stopped scheduling frames');
    clock += dt * 1000;
    cb(clock);
  }
}
const st = () => WELL.S;
const en = () => { const S = WELL.S; return elements(MU_E, S.x, S.y, S.vx, S.vy); };
const finite = o => ['x','y','vx','vy','t'].every(k => Number.isFinite(o[k]));

/* ---------------- tests ---------------- */
chk('page script loads and exposes the lab', !!WELL && typeof WELL.open === 'function');

try { WELL.open(); frames(5); } catch (e) { chk('WELL.open()', false, e.message + '\n' + e.stack); }
chk('open() enters well mode', G.mode === 'well', 'mode=' + G.mode);
chk('renders to the canvas', drawCalls.n > 500, drawCalls.n + ' canvas ops in 5 frames');

// every lesson: runs clean, stays finite, keeps sane numbers
WELL.LESSONS.forEach((L, i) => {
  let err = null;
  drawCalls.n = 0;
  try { WELL.setLesson(i); frames(240); } catch (e) { err = e; }
  const S = st();
  chk('lesson ' + (i + 1) + ' "' + L.name + '" flies 240 frames',
      !err && finite(S) && drawCalls.n > 1000,
      err ? err.message + '\n' + err.stack : 'r=' + Math.round(en().r) + ' km, ' + drawCalls.n + ' canvas ops');
});

// coasting lesson 2 conserves energy through the lab's own loop
WELL.setLesson(1); frames(2);
const e0 = en().eps; frames(900); const e1 = en().eps;
chk('lab loop conserves energy while coasting',
    Math.abs(e1 - e0) / Math.abs(e0) < 1e-5,
    'E ' + e0.toFixed(6) + ' -> ' + e1.toFixed(6) + '  (' + ((e1 - e0) / e0 * 1e6).toFixed(2) + ' ppm)');

// KE + PE == TOTAL, exactly, at an arbitrary moment
{ const o = en(), KE = o.v * o.v / 2, PE = -MU_E / o.r;
  chk('KE + PE = E identity holds live', Math.abs(KE + PE - o.eps) < 1e-9,
      KE.toFixed(4) + ' + (' + PE.toFixed(4) + ') = ' + o.eps.toFixed(4) + ' MJ/kg'); }

// the ceiling -mu/E is never crossed over a full orbit
{ WELL.setLesson(2); frames(2); const o = en(), ceil = -MU_E / o.eps; let rmax = 0;
  for (let k = 0; k < 1500; k++) { frames(1); rmax = Math.max(rmax, en().r); }
  chk('flown radius stays under the energy ceiling', rmax < ceil,
      'max r=' + Math.round(rmax) + ' km, ceiling=' + Math.round(ceil) + ' km'); }

// prograde thrust raises E; retro lowers it (lesson 5 "A rocket adds energy", circular)
{ WELL.setLesson(4); frames(2);
  const a = en().eps; WELL.thrust = 1; frames(120); const b = en().eps;
  WELL.thrust = -1; frames(120); const c = en().eps; WELL.thrust = 0;
  chk('prograde burn raises total energy', b > a, a.toFixed(3) + ' -> ' + b.toFixed(3) + ' MJ/kg');
  chk('retrograde burn lowers it again', c < b, b.toFixed(3) + ' -> ' + c.toFixed(3) + ' MJ/kg');
  chk('Δv counter accumulates', WELL.dvUsed > 0, Math.round(WELL.dvUsed * 1000) + ' m/s'); }

// prediction UI: the marked-correct choice really is the physically right one (lesson 2)
{ WELL.setLesson(1);
  const P = WELL.LESSONS[1].predict;
  chk('lesson 2 has a prediction with exactly one correct choice',
      !!P && P.choices.filter(c => c.ok).length === 1);
  // climbing from periapsis: KE must fall -> the "goes down" choice is the ok one
  const okIdx = P.choices.findIndex(c => c.ok);
  WELL.answerPredict(okIdx);
  chk('answering correctly flags the choice right', els.wChoices.children[okIdx].classList.contains('right'));
  chk('reveal opens on answer', els.wReveal.classList.contains('on')); }

// the "backwards rule" demo really ends up slower than it started (lesson 6)
{ WELL.setLesson(5); frames(2);
  chk('lesson 6 captured a reference start speed', !!WELL.ref && WELL.ref.v0 > 0,
      WELL.ref ? WELL.ref.v0.toFixed(3) + ' km/s' : 'no ref');
  let g = 0; while (WELL.auto && WELL.auto.stage < 2 && g++ < 30000) frames(1);
  const o = en();
  chk('backwards demo reaches the far side', WELL.auto && WELL.auto.stage >= 2, 'stage=' + (WELL.auto && WELL.auto.stage));
  chk('...and is genuinely SLOWER there than at the circular start',
      o.v < WELL.ref.v0, 'now ' + o.v.toFixed(3) + ' km/s vs start ' + WELL.ref.v0.toFixed(3) + ' km/s');
  chk('...while still holding MORE total energy (the burn added some)',
      o.eps > -MU_E / WELL.ref.r0 + MU_E / (2 * WELL.ref.r0) - 1e-6,
      'E=' + o.eps.toFixed(3) + ' vs start ' + (-MU_E / (2 * WELL.ref.r0)).toFixed(3) + ' MJ/kg'); }

// escape: burn until E >= 0 and confirm the ceiling disappears (lesson 8 "Breaking free")
{ WELL.setLesson(7); frames(2); WELL.thrust = 1;
  let g = 0; while (en().eps < 0 && g++ < 4000) frames(1);
  const o = en(); WELL.thrust = 0;
  chk('escape reachable in the escape lesson', o.eps >= 0 && o.ra === null,
      'E=' + o.eps.toFixed(3) + ' MJ/kg, apoapsis=' + (o.ra === null ? 'none (hyperbolic)' : o.ra)); }

// effective potential turning points coincide with the reported apsides (lesson 9, graph)
{ WELL.setLesson(8); frames(60);
  const S = st(), o = en(), h = S.x * S.vy - S.y * S.vx;
  const V = r => -MU_E / r + h * h / (2 * r * r);
  chk('V_eff(periapsis) = E', Math.abs(V(o.rp) - o.eps) < 1e-8, 'V=' + V(o.rp).toFixed(8) + ' E=' + o.eps.toFixed(8));
  chk('V_eff(apoapsis)  = E', Math.abs(V(o.ra) - o.eps) < 1e-8, 'V=' + V(o.ra).toFixed(8) + ' E=' + o.eps.toFixed(8)); }

// autopilot Hohmann actually reaches a circular GEO for a textbook Δv (lesson 10, finale)
{ WELL.setLesson(9); frames(2);
  let g = 0; while (WELL.auto && WELL.auto.stage < 3 && g++ < 20000) frames(1);
  const o = en(), r2 = 42164;
  const ideal = Math.abs(Math.sqrt(MU_E * (2 / (R_E + 400) - 2 / (R_E + 400 + r2))) - Math.sqrt(MU_E / (R_E + 400)))
              + Math.abs(Math.sqrt(MU_E / r2) - Math.sqrt(MU_E * (2 / r2 - 2 / (R_E + 400 + r2))));
  chk('autopilot Hohmann completes', WELL.auto && WELL.auto.stage === 3, 'stage=' + (WELL.auto && WELL.auto.stage));
  chk('...arrives circular at GEO', Math.abs(o.r - r2) / r2 < 0.02 && o.e < 0.01,
      'r=' + Math.round(o.r) + ' km  e=' + o.e.toFixed(4));
  chk('...for a textbook Δv', Math.abs(WELL.dvUsed - ideal) / ideal < 0.05,
      Math.round(WELL.dvUsed * 1000) + ' m/s vs ' + Math.round(ideal * 1000) + ' m/s impulsive ideal'); }

// impact resets rather than exploding
{ WELL.setLesson(0); frames(2); WELL.thrust = -1;
  let g = 0; while (g++ < 6000 && WELL.dvUsed < 3) frames(1);
  WELL.thrust = 0; frames(10);
  chk('retro into the ground recovers cleanly', finite(st()) && en().r > R_E, 'r=' + Math.round(en().r) + ' km'); }

// leaving and re-entering the lab is clean, and the game still runs
{ WELL.close(); frames(20);
  chk('exit returns to the title screen', G.mode === 'title', 'mode=' + G.mode);
  chk('game demo loop still steps after exit', G.S && Number.isFinite(G.S.x));
  WELL.open(); frames(20);
  chk('re-entering the lab works', G.mode === 'well' && finite(st())); }

console.log(ok ? '\nWELL: ALL PASS' : '\nWELL: FAILURES');
process.exit(ok ? 0 : 1);
