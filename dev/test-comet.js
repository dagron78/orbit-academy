#!/usr/bin/env node
/* Headless test for L16 "THE COMET" — Act III's opener, Halley's wager.
 *
 * Two halves:
 *   A. Physics, re-derived independently of the level. Nothing here reads the level's
 *      objectives or HUD; it recomputes Halley from two real radii and checks the game's
 *      own rk4/adaptDt reproduce the period, close the orbit, and sweep equal areas on an
 *      e = 0.967 ellipse flown CLOCKWISE. If the level ever stops being real physics, this
 *      half fails without knowing anything about the level.
 *   B. The whole page in a stubbed DOM (same harness style as test-kepler.js): flies a
 *      full 75-year orbit through the game's own requestAnimationFrame loop at the new top
 *      warp rung, and checks the wager card, the warp gating, completion, the journal
 *      unlock, and that the player's Kepler-sketch preference survives the level.
 *
 * Usage: node test-comet.js  ->  COMET: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('./core.js');
const { adaptDt, rk4, elements, hyp, MU_S, AU, WARP_LADDER, HAL_RP, HAL_RA, HAL_A, HAL_YR, LEVELS } = C;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* =============== A. the physics, derived from scratch =============== */
console.log('--- A. physics (independent of the level config) ---');

// Halley from two real numbers only. Everything else follows.
const a = (HAL_RP + HAL_RA) / 2;
const e = 1 - HAL_RP / a;
const T = 2 * Math.PI * Math.sqrt(a * a * a / MU_S);           // Kepler's third law
const vp = Math.sqrt(MU_S * (2 / HAL_RP - 1 / a));
const va = Math.sqrt(MU_S * (2 / HAL_RA - 1 / a));

chk('the three published elements are mutually consistent (a = (rp+ra)/2 = 17.833 AU)',
  Math.abs(a / AU - 17.833) < 0.001 && Math.abs(a - HAL_A) < 1e-6, (a / AU).toFixed(4) + ' AU');
chk('…and imply e = 0.9671 and T = 75.3 yr',
  Math.abs(e - 0.9671) < 0.0002 && Math.abs(T / HAL_YR - 75.3) < 0.05,
  'e ' + e.toFixed(5) + ', T ' + (T / HAL_YR).toFixed(3) + ' yr');
chk('apsidal speeds are the real ones (54.6 / 0.91 km/s)',
  Math.abs(vp - 54.57) < 0.05 && Math.abs(va - 0.9116) < 0.005,
  vp.toFixed(2) + ' / ' + va.toFixed(4) + ' km/s');

// fly one revolution CLOCKWISE (retrograde: 1P/Halley's inclination is 162.3 deg)
const LV = { mu: MU_S, rails: [] };
let S = { t: 0, x: HAL_RP, y: 0, vx: 0, vy: -vp };
chk('the level is flown retrograde — angular momentum is negative', (S.x * S.vy - S.y * S.vx) < 0);

let dtMin = 1e18, dtMax = 0, steps = 0, minR = 1e18, maxR = 0;
let sawAp = false, tPeri = null, prevR = hyp(S.x, S.y), prevDr = -1;
while (S.t < T * 1.3 && tPeri === null) {
  const dt = adaptDt(LV, S.x, S.y, S.t);
  dtMin = Math.min(dtMin, dt); dtMax = Math.max(dtMax, dt);
  const ns = rk4(LV, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
  S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt; steps++;
  const r = hyp(S.x, S.y);
  minR = Math.min(minR, r); maxR = Math.max(maxR, r);
  if (r > 0.99 * HAL_RA) sawAp = true;
  const dr = r - prevR;
  if (sawAp && prevDr < 0 && dr >= 0) tPeri = S.t;               // perihelion -> perihelion
  prevDr = dr; prevR = r;
}
const oEnd = elements(MU_S, S.x, S.y, S.vx, S.vy);
chk('one perihelion-to-perihelion revolution matches Kepler to well under 1%',
  tPeri !== null && Math.abs(tPeri - T) / T < 0.001,
  'measured ' + (tPeri / HAL_YR).toFixed(3) + ' yr vs ' + (T / HAL_YR).toFixed(3) +
  '  (' + (Math.abs(tPeri - T) / T * 100).toFixed(4) + '%)');
chk('the orbit closes — a and e are unchanged after a full revolution',
  Math.abs(oEnd.a - a) / a < 1e-5 && Math.abs(oEnd.e - e) < 1e-6,
  'Δa ' + ((oEnd.a - a) / a * 100).toFixed(6) + '%, Δe ' + (oEnd.e - e).toExponential(2));
chk('it really reaches both apsides (0.586 → 35.08 AU)',
  Math.abs(minR / AU - 0.586) < 0.01 && Math.abs(maxR / AU - 35.08) < 0.05,
  (minR / AU).toFixed(3) + ' – ' + (maxR / AU).toFixed(2) + ' AU');
chk('adaptDt stays sane across a 60× range in radius (perihelion → the 60,000 s clamp)',
  dtMin > 30000 && dtMax <= 60000, Math.round(dtMin) + '…' + Math.round(dtMax) + ' s over ' +
  steps.toLocaleString('en-US') + ' substeps');

// the equal-areas sweep, computed the way KEP does it, on the CLOCKWISE ellipse
const N = 12;
S = { t: 0, x: HAL_RP, y: 0, vx: 0, vy: -vp };
let cur = [S.x, S.y], tPt = 0, tSeg = 0, Tsl = 0;
const segs = [];
while (S.t < T * 1.02 && segs.length < N) {
  const dt = adaptDt(LV, S.x, S.y, S.t);
  const ns = rk4(LV, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
  S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
  if (!Tsl) Tsl = elements(MU_S, S.x, S.y, S.vx, S.vy).T;
  tPt += dt; tSeg += dt;
  if (tPt >= Tsl / 600) { tPt = 0; cur.push(S.x, S.y); }
  if (tSeg >= Tsl / N) {
    cur.push(S.x, S.y);
    let A = 0;
    for (let i = 0; i < cur.length - 2; i += 2) A += cur[i] * cur[i + 3] - cur[i + 2] * cur[i + 1];
    let reach = 0;
    for (let i = 0; i < cur.length; i += 2) reach = Math.max(reach, hyp(cur[i], cur[i + 1]));
    segs.push({ signed: A / 2, area: Math.abs(A) / 2, reach });
    tSeg = 0; cur = [S.x, S.y]; Tsl = 0;
  }
}
const areas = segs.map(s => s.area);
const mean = areas.reduce((x, y) => x + y, 0) / areas.length;
const worst = Math.max(...areas.map(x => Math.abs(x - mean) / mean));
// b = a*sqrt(1-e^2); one twelfth of the ellipse's area is what each slice must be
const theory = Math.PI * a * (a * Math.sqrt(1 - e * e)) / N;
chk('the swept slices run CLOCKWISE (every signed area is negative)',
  segs.length === N && segs.every(s => s.signed < 0),
  'KEP takes |area|, so the sign never reaches the caption');
chk('KEPLER II holds on an e = 0.967 ellipse: all 12 slices equal within 1%', worst < 0.01,
  'worst deviation ' + (worst * 100).toFixed(3) + '%');
chk('…and each equals one twelfth of the ellipse to better than 0.5%',
  Math.abs(mean - theory) / theory < 0.005,
  'measured ' + mean.toExponential(3) + ' vs π·a·b/12 = ' + theory.toExponential(3));
chk('…while the slices differ wildly in shape (reach ratio > 2×)',
  Math.max(...segs.map(s => s.reach)) / Math.min(...segs.map(s => s.reach)) > 2,
  (Math.min(...segs.map(s => s.reach)) / AU).toFixed(2) + ' → ' +
  (Math.max(...segs.map(s => s.reach)) / AU).toFixed(1) + ' AU');

/* =============== B. the page =============== */
console.log('\n--- B. the level, flown through the game’s own main loop ---');

let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over',
    textAlign: 'left', lineWidth: 1, font: '',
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
    remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {},
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__C={KEP,G,INPUT,LEVELS,SAVE,JRNL,JOURNEY,UI,startLevel,endLevel,warpVal,warpLadderMax,zoomLo,w2s,render};\n';

function boot(seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
  const raf = { cb: null };
  const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  return { ...sb.__C, els, store, frames };
}

let P;
try { P = boot(); }
catch (err) { console.error('FAIL  page script threw on load:\n', err); process.exit(1); }
const { KEP, G, LEVELS: PL, SAVE, JRNL, JOURNEY, UI, startLevel, warpVal, warpLadderMax, zoomLo,
  w2s, render } = P;
const CM = PL.find(l => l.n === 16);

// ---- placement + shape ----
chk('L16 exists, is a free story beat, and never renumbered a mission',
  !!CM && CM.free === true && PL.filter(l => l.n >= 1 && l.n <= 14).length === 14 &&
  PL[PL.indexOf(CM) + 1].n === 17 && PL.find(l => l.n === 15).name === 'Free Flight');
chk('it is sun-central, engine-less, and has no third bodies',
  CM.central.name === 'SUN' && CM.rails.length === 0 && CM.dv === 0 && CM.accel === 0);
chk('its perihelion clears the sun-min fail bound with room to spare',
  CM.sunMin < HAL_RP * 0.5, (CM.sunMin / AU).toFixed(2) + ' AU vs perihelion 0.586 AU');
chk('aphelion sits well inside the lost-in-deep-space bound',
  CM.maxR > HAL_RA * 1.4, 'maxR ' + (CM.maxR / AU).toFixed(0) + ' AU vs aphelion 35.1 AU');
chk('the Journey’s Comet placeholder is now a real level beat',
  JOURNEY.flat().filter(b => b.kind === 'level' && b.n === 16).length === 1 &&
  JOURNEY.ACTS[2].beats[0].kind === 'level' && JOURNEY.ACTS[2].beats[0].n === 16);

// ---- the new warp rung is gated to this level and no other ----
const TOP = 25000000;
chk('the ladder gained one rung, continuing its ×5 pattern',
  WARP_LADDER[WARP_LADDER.length - 1] === TOP &&
  WARP_LADDER[WARP_LADDER.length - 1] / WARP_LADDER[WARP_LADDER.length - 2] === 5,
  WARP_LADDER.slice(-3).map(x => x.toLocaleString('en-US')).join(' → '));
chk('The Comet can reach 25,000,000×', WARP_LADDER[warpLadderMax(CM)] === TOP);
// The top rung and the low zoom floor are shared by the two outer-solar-system STORY
// levels (L16 The Comet, L17 The Invisible Planet) and NO mission. Slice 5 widened these
// two assertions from "L16 only" to "these story levels only" — deliberately, per its
// kickoff — while keeping the load-bearing pin that no mission can reach either.
const STORY = [16, 17];
const isStory = l => STORY.includes(l.n);
const others = PL.filter(l => l !== CM);
const missionReachers = PL.filter(l => !isStory(l) && WARP_LADDER[warpLadderMax(l)] >= TOP);
chk('…and NO mission can — only the two outer-solar-system story levels reach it',
  missionReachers.length === 0 && Math.max(...PL.filter(l => !isStory(l)).map(l => l.warpMax)) === 1000000,
  missionReachers.map(l => 'l' + l.n).join(',') || 'largest non-story warpMax is 1,000,000 (L12 Mars)');
chk('the zoom floor is per-level: only the two story levels lower it, missions keep the default',
  CM.zoomMin < 1.5e-6 &&
  others.every(l => isStory(l) ? l.zoomMin < 1.5e-6 : l.zoomMin === undefined));

// ---- start the level: sketch forced on, wager card built ----
SAVE.data.kepler = false; KEP.on = false;      // a player who has never touched K
G.demo = false;
startLevel(CM);
chk('starting the level forces the Kepler sketch on', KEP.on === true);
chk('…without rewriting the player’s saved preference', SAVE.data.kepler === false);
chk('reaching for the sketch unlocks Kepler in the journal', JRNL.got().kepler === true);
chk('the wager card is built, hidden on every other level',
  P.els.cPredict.classList.contains('on') && P.els.cChoices.children.length === 4 &&
  /1682/.test(P.els.cPredictQ.innerHTML));
chk('the state vector is the real perihelion, flown clockwise',
  Math.abs(hyp(G.S.x, G.S.y) - HAL_RP) < 1 && (G.S.x * G.S.vy - G.S.y * G.S.vx) < 0 &&
  Math.abs(hyp(G.S.vx, G.S.vy) - vp) < 0.01, 'v = ' + hyp(G.S.vx, G.S.vy).toFixed(2) + ' km/s');
/* Layout audit. This level asks the camera to span a 60:1 range in radius, which
   nothing else in the game does — so both ends are pinned on the 1440×900 stub.
   G.cam is centred on the Sun (focus0:'sunc'), so w2s maps world km to viewport px. */
const onScreen = (x, y, pad) => { const [sx, sy] = w2s(x, y);
  return sx > (pad || 0) && sx < 1440 - (pad || 0) && sy > (pad || 0) && sy < 900 - (pad || 0); };
chk('at the starting zoom the comet is on screen and clear of the Sun’s disc',
  onScreen(G.S.x, G.S.y, 20) && hyp(...w2s(G.S.x, G.S.y).map((v, i) => v - w2s(0, 0)[i])) > 40,
  Math.round(hyp(...w2s(G.S.x, G.S.y).map((v, i) => v - w2s(0, 0)[i]))) + ' px from the Sun at zoom0');
G.cam.zoom = zoomLo();
chk('zoomed all the way out, the whole 35 AU orbit fits on screen',
  zoomLo() === CM.zoomMin && onScreen(-HAL_RA, 0, 10) && onScreen(0, HAL_RA * 0.55, 10),
  'half-screen ' + (720 / zoomLo() / AU).toFixed(0) + ' AU at the floor');
chk('…and all three reference rings are legible there, none collapsed onto the Sun',
  CM.rings.length === 3 && CM.rings.every(r => r.r * zoomLo() > 3) &&
  CM.rings[2].r * zoomLo() < 450,
  CM.rings.map(r => r.label.split(' ')[0] + ' ' + Math.round(r.r * zoomLo()) + 'px').join(', '));
render(0);                       // the whole draw path, rings + sketch + prediction, must not throw
chk('a full render at the zoom floor completes without throwing', true);
G.cam.zoom = CM.zoom0;
UI.updateHud();
chk('the HUD reports the period in YEARS (fmtDur only counts days)',
  /YOUR PERIOD/.test(P.els.telTable.innerHTML) && /75\.\d YEARS/.test(P.els.telTable.innerHTML),
  (P.els.telTable.innerHTML.match(/75\.\d YEARS/) || [''])[0]);

// answering the wager commits and reveals, exactly once
P.els.cChoices.children[1].onclick();
chk('committing to 1758 reads back as correct and locks the card',
  P.els.cVerdict.textContent === 'CALLED IT.' && P.els.cReveal.classList.contains('good') &&
  P.els.cChoices.children.every(b => b.disabled));
chk('the answer brings a GOT IT button that hands the panel back to the mission details',
  P.els.cDone.classList.contains('on') && (P.els.cDone.onclick(), !P.els.cPredict.classList.contains('on')));

// ---- fly the whole orbit at the top rung, through the real loop ----
G.warpIdx = warpLadderMax(CM);
chk('warp sits at the top rung', warpVal() === TOP);
// snapshot the sketch as it fills — ending the level hands the preference back and
// resets the overlay, so the slices have to be read while the comet is still flying
let f = 0, sliceSnap = [];
while (G.mode === 'run' && f < 9000) {
  P.frames(20); f += 20;
  if (KEP.segs.length > sliceSnap.length) sliceSnap = KEP.segs.map(s => s.area);
}
chk('a full orbit completes at 25,000,000× in a plausible sitting',
  G.mode === 'over' && G.over.win === true,
  f + ' frames ≈ ' + (f / 60).toFixed(0) + ' s of wall clock at 60 fps');
chk('both objectives fired — out to aphelion, then home to perihelion',
  G.objDone.length === 2 && G.objDone.every(Boolean));
chk('the flight took one real Halley period', Math.abs(G.S.t - T) / T < 0.01,
  (G.S.t / HAL_YR).toFixed(2) + ' years');
/* The overlay's own slices, sampled from the live flight rather than recomputed.
   Note the first slice after a reset is a known ~2% light: KEP.reset() empties `cur`,
   so slice 1 misses one sample interval (T/600) of sweep, and by equal areas that IS
   1/50 = 2% of a slice. Every later slice is seeded at its boundary and is complete.
   Asserting the two groups separately documents the artifact instead of hiding it
   behind a loose tolerance. */
const dev = arr => { const m = arr.reduce((x, y) => x + y, 0) / arr.length;
  return Math.max(...arr.map(x => Math.abs(x - m) / m)); };
const rest = sliceSnap.slice(1);
chk('the overlay itself swept the slices in flight (not just the maths above)',
  sliceSnap.length >= 6, sliceSnap.length + ' slices accumulated over the orbit');
chk('every slice after the first is equal within 1% on this e = 0.967 ellipse',
  rest.length >= 5 && dev(rest) < 0.01, 'worst deviation ' + (dev(rest) * 100).toFixed(3) + '%');
chk('the first slice is light by exactly the one sample interval reset() costs (≤2.2%)',
  Math.abs(sliceSnap[0] - rest.reduce((x, y) => x + y, 0) / rest.length) /
  (rest.reduce((x, y) => x + y, 0) / rest.length) < 0.022,
  'known KEP startup artifact, shared with every level — 1/600 of a lap = 1/50 of a slice');
chk('completion persists as a free-level win', SAVE.data.done['l16'] === true &&
  JSON.parse(P.store['orbit-academy-v1']).done['l16'] === true);
chk('winning unlocks Edmond Halley', JRNL.got().halley === true &&
  JRNL.DATA.some(d => d.k === 'halley' && /1656/.test(d.y)));
chk('a free-level win leaves the mission unlock chain alone', SAVE.data.unlocked === 1);
UI.showResult();               // the game defers this behind a setTimeout the stub swallows
chk('the result card names the flight in years, not 27,502 days',
  /ONE ORBIT/.test(P.els.resultStats.innerHTML) && /75\.\d YEARS/.test(P.els.resultStats.innerHTML),
  (P.els.resultStats.innerHTML.match(/MISSION TIME<b>([^<]*)/) || [])[1] + ' → ' +
  (P.els.resultStats.innerHTML.match(/ONE ORBIT<b>([^<]*)/) || [])[1]);
chk('the NEXT button hides itself — the Journey sequences the campaign, not n+1',
  P.els.rsNextBtn.style.display === 'none');

// ---- and the player gets their sketch preference back ----
chk('ending the level restores the sketch to what the player had it set to',
  KEP.on === false && SAVE.data.kepler === false);
startLevel(PL.find(l => l.n === 15));
chk('…and the next level starts with it still off', KEP.on === false);

// a player who LIKED the sketch keeps it on afterwards too
const Q = boot({ unlocked: 15, kepler: true });
Q.G.demo = false;
chk('a player with the sketch already on: it is on before, during and after',
  Q.KEP.on === true &&
  (Q.startLevel(Q.LEVELS.find(l => l.n === 16)), Q.KEP.on === true) &&
  (Q.endLevel(true), Q.KEP.on === true) && Q.SAVE.data.kepler === true);

// pressing K inside the level is the player taking ownership — it must stick
const R = boot({ unlocked: 15, kepler: false });
R.G.demo = false;
R.startLevel(R.LEVELS.find(l => l.n === 16));
R.KEP.toggle();                                  // player turns it off mid-flight
R.endLevel(true);
chk('pressing K during the level overrides the restore (the player wins)',
  R.KEP.on === false && R.SAVE.data.kepler === false);

console.log(ok ? '\nCOMET: ALL PASS' : '\nCOMET: SOME FAILED');
process.exitCode = ok ? 0 : 1;
