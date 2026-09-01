#!/usr/bin/env node
/* Headless test for the MANEUVER NODE planner.
 * Stubbed-DOM run of the whole page: place a node on the live prediction line,
 * size a +100 m/s prograde burn, check the PLANNED apoapsis against vis-viva,
 * then warp there (auto-ease must engage), align, burn, and verify the FLOWN
 * orbit matches the plan. Usage: node test-node.js -> NODE: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over', textAlign: 'left',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }), getImageData: () => ({ data: [] }) };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
    'fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','quadraticCurveTo',
    'bezierCurveTo','rect','fill','stroke','clip','fillText','strokeText','setLineDash','drawImage']) c[m] = () => {};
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
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__M={NODE,G,INPUT,LEVELS,JRNL,HINTS,startLevel,setLock,elements,hyp,MU_E,R_E,warpVal};\n';
const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout: () => 0, clearTimeout() {}, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { NODE, G, INPUT, LEVELS, JRNL, HINTS, startLevel, setLock, elements, hyp, MU_E, R_E, warpVal } = sandbox.__M;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
function frames(n) { for (let i = 0; i < n; i++) { const cb = rafPending; rafPending = null;
  if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } }

// Flight School: a clean 400 km circle with a full-orbit prediction line
startLevel(LEVELS.find(l => l.n === 0));
frames(5);
chk('prediction line carries states (ts/vs) for node placement',
  !!G.pred && G.pred.ts.length > 100 && G.pred.vs.length === G.pred.pts.length,
  G.pred ? G.pred.ts.length + ' states' : 'no prediction');

// place a node ~1400 s ahead (a quarter-orbit-ish) and plan +100 m/s prograde
const tWant = G.S.t + 1400;
let bi = 0; for (let i = 0; i < G.pred.ts.length; i++) if (Math.abs(G.pred.ts[i] - tWant) < Math.abs(G.pred.ts[bi] - tWant)) bi = i;
NODE.place(bi);
chk('node placed on the path', !!G.node && Math.abs(G.node.t - tWant) < 60,
  G.node ? 't=' + Math.round(G.node.t) + ' s' : 'no node');
NODE.adjust(0.1, 0);
frames(3);                                        // let the main loop compute the plan
chk('planned path computed with apsides', !!G.nodePred && G.nodePred.aps.length >= 1,
  G.nodePred ? G.nodePred.aps.map(a => a.type + ' ' + Math.round(a.alt)).join(', ') : 'no plan');

// vis-viva truth: 7.672+0.100 km/s at r=6771 -> apoapsis alt ≈ 763 km
const r0 = hyp(G.node.x, G.node.y), v0 = hyp(G.node.vx, G.node.vy) + 0.1;
const a = 1 / (2 / r0 - v0 * v0 / MU_E), planAlt = 2 * a - r0 - R_E;
const planAp = G.nodePred.aps.find(x => x.type === 'Ap');
chk('planned Ap matches vis-viva within 10 km', planAp && Math.abs(planAp.alt - planAlt) < 10,
  `plan ${planAp ? Math.round(planAp.alt) : '—'} km vs vis-viva ${Math.round(planAlt)} km`);

// node survives prediction refreshes (re-anchoring keeps the same time)
frames(60);
chk('node survives re-anchoring across refreshes', !!G.node && Math.abs(G.node.t - tWant) < 60);

// warp toward the node: the auto-ease must prevent overshooting it
G.warpIdx = 4;                                    // 500× — far above what the approach allows
let eased = false;
while (G.S.t < G.node.t - 8) { frames(5); if (warpVal() < 500) eased = true;
  if (G.S.t > tWant + 600) break; }
chk('warp auto-eases on approach (never overshoots the node)', eased && G.S.t < G.node.t,
  `warp now ${warpVal()}×, T− ${Math.round(G.node.t - G.S.t)} s`);

// align and burn: half before, half after the node time
setLock(G.S.lock === 'node' ? G.S.lock : 'node');
const dur = hyp(...NODE.rem()) / LEVELS.find(l => l.n === 0).accel;   // ~5 s at full thrust
while (G.S.t < G.node.t - dur / 2) frames(1);
INPUT.thrust = true;
let guard = 0;
while (G.node && guard++ < 4000) frames(1);
INPUT.thrust = false;
chk('burn completes the node (auto-clears at Δv delivered)', G.node === null, guard + ' frames of burn');
const o = elements(MU_E, G.S.x, G.S.y, G.S.vx, G.S.vy);
chk('flown orbit matches the plan within 12 km', Math.abs(o.ra - R_E - planAlt) < 12,
  `flown Ap ${Math.round(o.ra - R_E)} km vs plan ${Math.round(planAlt)} km`);
chk('executing a node unlocks Kondratyuk', JRNL.got().kondratyuk === true);
chk('node lock released on completion', G.S.lock !== 'node', 'lock=' + G.S.lock);

// the prediction now laps this 400x763 ellipse ~1.6 times — markers must not double
(function () {
  frames(30);
  const n = t => G.pred.aps.filter(x => x.type === t).length;
  chk('apsis markers dedupe on a repeating orbit (one Ap, one Pe)', n('Ap') <= 1 && n('Pe') <= 1,
    G.pred.aps.map(x => x.type + ' ' + Math.round(x.alt)).join(', ') || 'none');
})();

// discoverability: the node hint fires once at Mission 04, pulses the line, never repeats
(function () {
  /* Counted as delivered-OR-queued: first-run hints queue rather than stack (they were
     covering the mission panel on glass), so "it fired" is no longer "a div appeared this
     frame". The guarantee under test is unchanged — exactly one, and never again. */
  const toastCount = () => els.toasts.children.filter(c => c.textContent.includes('✦ TIP')).length
    + HINTS.q.length;
  const before = toastCount();
  startLevel(LEVELS.find(l => l.n === 4)); frames(2);
  chk('node hint fires on first Mission 04 start', toastCount() === before + 1 && G.predPulse > 0,
    `tips ${before}→${toastCount()}, pulse=${G.predPulse > 0}`);
  startLevel(LEVELS.find(l => l.n === 5)); frames(2);
  chk('…and never repeats on later missions', toastCount() === before + 1 && !G.predPulse);
})();

// clear + restart hygiene
frames(3);
NODE.place(10); frames(2);
chk('a fresh node can be placed after completion', !!G.node);
NODE.clear();
chk('clear() empties node and plan', G.node === null && G.nodePred === null);
NODE.place(10); startLevel(LEVELS.find(l => l.n === 0));
chk('restarting a level clears any node', G.node === null);

console.log(ok ? '\nNODE: ALL PASS' : '\nNODE: SOME FAILED');
process.exitCode = ok ? 0 : 1;
