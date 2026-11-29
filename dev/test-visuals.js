/* Headless test for the 28 Nov 2026 visual pass: the label placer, the title hero, the
 * telemetry rows a beginner sees, keyed toasts, and the Explain tooltip's side.
 * It cannot see pixels — the browser walk did that (README) — so it pins the LOGIC each
 * visual fix rests on, every check written to fail against the pre-pass build.
 * Usage: cd dev && node test-visuals.js   ->   VISUALS: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let ok = true;
const chk = (name, cond, detail) => { console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false; };

let clock = 0;
const texts = [];                                  // every fillText: [text, x, y]
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, globalCompositeOperation: 'source-over', textAlign: 'left',
    lineWidth: 1, font: '', createLinearGradient: () => grad, createRadialGradient: () => grad,
    measureText: t => ({ width: String(t).length * 6 }), fillText: (t, x, y) => texts.push([String(t), x, y]) };
  for (const m of ['setTransform','save','restore','translate','rotate','scale','clearRect','fillRect','strokeRect',
    'beginPath','closePath','moveTo','lineTo','arc','ellipse','quadraticCurveTo','bezierCurveTo','rect','fill',
    'stroke','clip','strokeText','setLineDash','drawImage']) c[m] = () => {};
  return c;
}
function elStub(id) {
  return { id, style: {}, dataset: {}, children: [], textContent: '', value: '', disabled: false, onclick: null,
    _html: '', get innerHTML() { return this._html; }, set innerHTML(v) { this._html = v; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    appendChild(k) { this.children.push(k); k.parentNode = this; return k; },
    remove() { if (this.parentNode) { const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); } },
    addEventListener() {}, setAttribute() {}, getContext: () => ctxStub(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], focus() {}, blur() {} };
}
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__V={G,LEVELS,UI,LBL,DEMO,EXP,SURF,GLOBE,EARTH_MASK,CANNON,PACE,VIEW,predict,step,startLevel,startDemo,render,focusName,w2s,R_E,MU_E,hyp,EARTHART};\n';
const els = {}, store = {};
const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); }, createElement: t => elStub(t),
  addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
const raf = { cb: null };
const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {},
  requestAnimationFrame(cb) { raf.cb = cb; return 1; },
  localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
  performance: { now: () => clock }, AudioContext: undefined };
const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout: () => 0, clearTimeout() {}, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, URLSearchParams, location: { search: '', hash: '', href: 'http://x/' } };
sb.globalThis = sb; sb.self = sb;
vm.createContext(sb);
vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
const V = sb.__V, { G, LEVELS, UI, LBL } = V;

console.log('--- 1. the label placer ---');
LBL.reset(0);
LBL.put('Pe 400 km', 700, 400); LBL.put('Ap 376k km', 700, 400); LBL.put('CA 567 km', 700, 400);
const placed = texts.slice(-3);
const overlap = (a, b) => Math.abs(a[2] - b[2]) < 11 && a[1] < b[1] + b[0].length * 6 && b[1] < a[1] + a[0].length * 6;
chk('three labels anchored on one point land on three clear rows (M11: CA on Ap at the Moon)',
  !overlap(placed[0], placed[1]) && !overlap(placed[0], placed[2]) && !overlap(placed[1], placed[2]),
  placed.map(p => p[0] + '@' + p[2]).join(', '));
chk('the first label keeps its own spot — draw order is priority', placed[0][1] === 700 && placed[0][2] === 400);
LBL.reset(0); LBL.block(690, 380, 900, 420); texts.length = 0;
LBL.put('TARGET APOGEE', 700, 400, [[300, 600]]);
chk('a label whose spot is taken takes an offered alternate', texts[0][1] === 300 && texts[0][2] === 600);
LBL.reset(0); LBL.block(495, 285, 600, 305); texts.length = 0;
LBL.put('ABC', 500, 300, [[480, 300, 'r']]);
chk("an 'r' alternate anchors the text's right edge at x (a label on the left of its point)",
  texts[0][1] === 480 - 3 * 6 && texts[0][2] === 300, texts[0][1] + ',' + texts[0][2]);

console.log('\n--- 2. the title hero ---');
V.startDemo();
const S = G.S, r = V.hyp(S.x, S.y);
chk('the backdrop orbit is circular at the hero radius (so its rotated sisters are exact)',
  Math.abs(r - DEMO_R()) < 1e-6 && Math.abs(V.hyp(S.vx, S.vy) - Math.sqrt(V.MU_E / r)) < 1e-9);
function DEMO_R() { return V.DEMO.R; }
chk('a constellation, not a lone ship that is off-screen 3/4 of the time', V.DEMO.COPIES >= 3);
chk('the ship is locked prograde, so every sister points along its path', S.lock === 'pro');
const [, ey] = V.w2s(0, V.R_E);            // the top of the planet on screen
chk('the horizon sits low, under the title block (≥ 80% of the screen height)', ey >= 900 * 0.8, 'horizon at y=' + Math.round(ey));
const [, sy] = V.w2s(0, V.DEMO.R);
chk('…and the orbit rides above it, still below the EXPLORE row (> 640 px on a 900 px screen)', sy > 640 && sy < ey, 'orbit crest y=' + Math.round(sy));
texts.length = 0; V.render(0);
chk('the menus draw no scale bar — a map\'s furniture, on a backdrop', !texts.some(t => / km$/.test(t[0])));
V.EARTHART.build && V.EARTHART.build();

console.log('\n--- 3. what a beginner reads in the telemetry ---');
const cannon = LEVELS.find(l => l.n === -4);
V.startLevel(cannon); G.S.vx = -0.5; UI.updateHud();
const tel = els.telTable._html;
chk('a path that meets the ground reads BELOW SURFACE, not "PE −6,154 km"', /BELOW SURFACE/.test(tel) && !/−6|-6,/.test(tel));
chk('the gravity lessons do not show ECC (taught later)', !/>ECC</.test(tel));
const comet = LEVELS.find(l => l.n === 16);
V.startLevel(comet); UI.updateHud();
const ct = els.telTable._html;
chk('the Comet shows its period once, in its own row', (ct.match(/PERIOD/g) || []).length === 1, (ct.match(/<td[^>]*>[A-Z ]*PERIOD[^<]*/g) || []).join(','));
chk('a Sun-centred focus reads SUN, not "SUNC"', (G.cam.focus = 'sunc', V.focusName() === 'SUN'), V.focusName());

console.log('\n--- 4. toasts and the Explain tooltip ---');
els.toasts = els.toasts || elStub('toasts');
const before = els.toasts.children.length;
UI.toast('Palette: standard', 'good', 'palette'); UI.toast('Palette: colour-blind safe', 'good', 'palette');
UI.toast('Palette: high contrast', 'good', 'palette');
chk('three palette clicks leave one toast, not a stack of three', els.toasts.children.length - before === 1,
  (els.toasts.children.length - before) + ' toasts');
const tip = els.explainTip || elStub('explainTip'); V.EXP.tip = tip;
const panel = { getBoundingClientRect: () => ({ left: 1234, top: 10, width: 196, height: 160, right: 1430, bottom: 170 }) };
const row = { closest: () => panel, getBoundingClientRect: () => ({ left: 1246, top: 60, width: 170, height: 16, right: 1416, bottom: 76 }) };
V.EXP.place(row);
chk('a telemetry row\'s tooltip opens BESIDE the panel, not over the rows below it',
  parseFloat(tip.style.left) + 248 <= 1234 && Math.abs(parseFloat(tip.style.top) - 54) < 1, tip.style.left + ', ' + tip.style.top);

console.log('\n--- 5. the cannon fires the way its ▶ button points ---');
const cn = LEVELS.find(l => l.n === -4), st0 = cn.setup();
chk('the ball leaves the muzzle moving RIGHT, the way ▶ / → (more speed) point', st0.vx > 0 && st0.vy === 0, 'vx=' + st0.vx);
V.CANNON.nudge(+1, true);
chk('…and ▶ adds speed in that same direction', cn.setup().vx > st0.vx, st0.vx + ' → ' + cn.setup().vx);

console.log('\n--- 6. the procedural worlds ---');
const ns = [], P = V.SURF.PIX;
for (let i = 0; i < 400; i++) ns.push(V.SURF.fbm(i * 0.37, i * 0.11, i * 0.07, 5));
chk('the surface noise stays in [0,1] and actually varies', Math.min(...ns) >= 0 && Math.max(...ns) <= 1 &&
  Math.max(...ns) - Math.min(...ns) > 0.3, Math.min(...ns).toFixed(2) + '..' + Math.max(...ns).toFixed(2));
// sample the Earth shader over the disc: oceans AND land, ice only near the pole (centre)
let ocean = 0, land = 0, rimIce = 0, n = 0; const px = new Uint8ClampedArray(4);
for (let y = -1; y <= 1; y += 0.04) for (let x = -1; x <= 1; x += 0.04) { const r2 = x * x + y * y; if (r2 >= 1) continue;
  P.earth(x, y, Math.sqrt(1 - r2), px, 0); n++;
  const blue = px[2] > px[0] + 25 && px[2] > px[1], white = px[0] > 200 && px[1] > 200 && px[2] > 200;
  if (blue) ocean++; else if (!white) land++;
  if (white && r2 > 0.8) rimIce++; }
chk('the Earth shader makes oceans and continents, mostly ocean', ocean / n > 0.45 && land / n > 0.12,
  Math.round(100 * ocean / n) + '% ocean, ' + Math.round(100 * land / n) + '% land');
chk('no ice at the equator (the rim, where every launch site is)', rimIce === 0, rimIce + ' icy samples at the rim');

console.log('\n--- 7. the time director (rebuild phase 3) ---');
{ const PACE = V.PACE;
  V.startLevel(cn); chk('the cannon starts under the director', PACE.on, 'PACE.on=' + PACE.on);
  const fly = v => { V.CANNON.set(v); V.CANNON.fire(); G.pred = V.predict(); let wall = 0, peak = 0;
    while (!G.rest && wall < 60) { if (wall % 0.2 < 0.017) G.pred = V.predict(); V.step(1 / 60); wall += 1 / 60; peak = Math.max(peak, PACE.w); }
    return { wall, peak }; };
  const a = fly(2), b = fly(7.5);
  chk('a slow shot lands in a few seconds of wall time', G.rest && a.wall > 0.6 && a.wall < 5, a.wall.toFixed(1) + ' s');
  chk('a long shot lands in under eight seconds, not the 5 s × (100x cap) it took', b.wall < 8, b.wall.toFixed(1) + ' s, peak ' + Math.round(b.peak) + 'x');
  V.CANNON.set(8); V.CANNON.fire(); G.pred = V.predict();
  for (let i = 0; i < 240; i++) { if (i % 12 === 0) G.pred = V.predict(); V.step(1 / 60); }
  chk('an orbit runs at about a lap per four seconds, far past the old 100x', PACE.w > 600, Math.round(PACE.w) + 'x');
  const why = G.L.objectives[0].why();
  chk('an orbit-first player is told why the lesson waits', /never lands/.test(why), why); }

console.log('\n--- 8. the real Earth (rebuild phase 4) ---');
{ if (!globalThis.atob) globalThis.atob = b => Buffer.from(b, 'base64').toString('latin1');
  sb.atob = sb.atob || globalThis.atob;
  const bit = V.GLOBE.decode(), M = V.EARTH_MASK;
  const at = (lat, lon) => bit[Math.min(M.h - 1, Math.floor((90 - lat) / 90 * M.h)) * M.w + Math.floor((lon + 180) / 360 * M.w) % M.w] > 0;
  const land = [['Kansas', 38.5, -98], ['the Sahara', 24, 12], ['Tokyo', 35.9, 139.9], ['Moscow', 55.8, 37.6], ['Greenland', 72, -40], ['Siberia', 66.5, 100]];
  const sea = [['the mid-Atlantic', 30, -40], ['the North Pole', 89.5, 0], ['the Pacific', 30, -160], ['the Mediterranean', 35, 18], ['Hudson Bay', 60, -86]];
  chk('the mask has land where land is', land.every(([, a, b]) => at(a, b)), land.filter(([, a, b]) => !at(a, b)).map(x => x[0]).join(', '));
  chk('and sea where sea is', sea.every(([, a, b]) => !at(a, b)), sea.filter(([, a, b]) => at(a, b)).map(x => x[0]).join(', '));
  chk('headless, the globe declines and the 2-D worlds draw', V.GLOBE.paint('earth', 100, 100, 50) === false); }

console.log(ok ? '\nVISUALS: ALL PASS' : '\nVISUALS: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
