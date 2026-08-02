#!/usr/bin/env node
/* Headless test for the KEPLER SKETCH overlay.
 * Drives the real page in a stubbed DOM: toggles the sketch, coasts an eccentric
 * orbit at warp, and asserts the swept slices the overlay accumulated are EQUAL —
 * Kepler's second law, measured from the game's own integrator. Also checks the
 * burn-resets-the-sketch rule and the save-toggle wiring.
 * Usage: node test-kepler.js -> KEPLER: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over',
    textAlign: 'left',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }) };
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
const store = {};
const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame(cb) { rafPending = cb; return 1; },
  localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
  performance: { now: () => clock },
  AudioContext: undefined, webkitAudioContext: undefined };

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__K={KEP,G,INPUT,LEVELS,SAVE,startLevel,hyp};\n';
const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout, clearTimeout, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { KEP, G, INPUT, LEVELS, SAVE, startLevel } = sandbox.__K;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
function frames(n) { for (let i = 0; i < n; i++) { const cb = rafPending; rafPending = null;
  if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } }

chk('sketch is off by default and saved in SAVE', KEP.on === false && SAVE.data.kepler === false);

// fly the sandbox on an eccentric orbit and let the sketch accumulate slices
const sandboxLvl = LEVELS.find(l => l.free && l.n > 12);
startLevel(sandboxLvl);
// eccentric ellipse: 400 x 20,000 km alt (e ≈ 0.59) — slices will differ in shape wildly
const R_E = 6371, rp = R_E + 400, ra = R_E + 20000, a = (rp + ra) / 2;
G.S.x = 0; G.S.y = rp; G.S.vx = -Math.sqrt(398600.4418 * (2 / rp - 1 / a)); G.S.vy = 0;
G.S.trail.length = 0;
KEP.on || KEP.toggle();
chk('toggle turns it on and persists', KEP.on === true && SAVE.data.kepler === true);
G.warpIdx = 3;                                    // 100× — well-sampled slices
let guard = 0;
while (KEP.segs.length < 10 && guard++ < 6000) frames(5);
chk('coasting fills the sketch with slices', KEP.segs.length >= 10, KEP.segs.length + ' slices');

const areas = KEP.segs.map(s => s.area);
const mean = areas.reduce((x, y) => x + y, 0) / areas.length;
const worst = Math.max(...areas.map(x => Math.abs(x - mean) / mean));
chk('KEPLER II: all slices equal within 0.1% on an e≈0.6 ellipse', worst < 0.001,
  'worst deviation ' + (worst * 100).toFixed(3) + '%  (mean ' + (mean / 1e6).toFixed(1) + ' Mkm²)');

// D1 regression guard. reset() empties `cur`, so the first slice used to begin at its
// first T/600 sample instead of at the reset point and came out ~1.9% light — the reason
// this file once needed a 2% tolerance. It must now measure like any other slice.
const rest = areas.slice(1), restMean = rest.reduce((x, y) => x + y, 0) / rest.length;
chk('the first slice after a reset is not light (D1)',
  Math.abs(areas[0] - restMean) / restMean < 0.001,
  'slice 1 runs ' + ((areas[0] / restMean - 1) * 100).toFixed(3) + '% vs the rest');

// slices must differ in SHAPE (fat near perigee, thin near apogee) while equal in area:
// compare max radius reached by the points of the two extreme slices
const reach = s => { let m = 0; for (let i = 0; i < s.pts.length; i += 2) m = Math.max(m, Math.hypot(s.pts[i], s.pts[i + 1])); return m; };
const reaches = KEP.segs.map(reach);
chk('…while differing wildly in shape (reach ratio > 1.8×)',
  Math.max(...reaches) / Math.min(...reaches) > 1.8,
  'reach ' + Math.round(Math.min(...reaches)) + ' → ' + Math.round(Math.max(...reaches)) + ' km');

// a burn rewrites the orbit -> the sketch must start over
INPUT.thrust = true; frames(30); INPUT.thrust = false;
frames(2);
chk('a burn resets the sketch (the law is about coasting)', KEP.segs.length === 0,
  KEP.segs.length + ' slices after burn');

KEP.toggle();
chk('toggle off persists too', KEP.on === false && SAVE.data.kepler === false);

console.log(ok ? '\nKEPLER: ALL PASS' : '\nKEPLER: SOME FAILED');
process.exitCode = ok ? 0 : 1;
