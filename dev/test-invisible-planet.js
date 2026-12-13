#!/usr/bin/env node
/* Headless test for L17 "THE INVISIBLE PLANET" — Act III's closer, Le Verrier's Neptune.
 *
 * Two halves, in the shape test-comet.js established:
 *   A. Physics, re-derived independently of the level. It hard-codes Neptune's published
 *      mass and distance, integrates the survey craft twice with the game's own rk4 — once
 *      WITH the planet and once WITHOUT — and requires the level's own RESIDUAL readout to
 *      equal that observed-minus-computed difference. It also proves the drift is real, not
 *      staged: strip Neptune's mass out and the residual collapses to zero, so a hand-drawn
 *      drift could never pass. And it proves the localization is honest: the aim that reveals
 *      the planet is the one the residual points to, and only near conjunction.
 *   B. The whole page in a stubbed DOM: boots the script, starts the level, and checks the
 *      planet is genuinely hidden (absent from the orbit circles, drawBody's labels, the
 *      focus cycle and the telemetry panel) until a correct sighting reveals it — then flies
 *      the real requestAnimationFrame loop to the conjunction, exposes a plate, and checks
 *      the reveal, the completion persistence and the journal unlock. A wrong aim must fail.
 *
 * Usage: node test-invisible-planet.js  ->  INVISIBLE PLANET: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('./core.js');
const { rk4, accelAt, adaptDt, railPos, elements, hyp, MU_S, AU, DEG, LEVELS } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });     // done in the game below GAME STATE; needed here

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
const YR = 365.25 * 86400;

/* =============== A. the physics, derived from scratch =============== */
console.log('--- A. physics (independent of the level config) ---');

// Neptune from two published numbers only; the survey rides Uranus's orbit.
const MU_NEP = 6.836529e6, NEP_A = 30.07 * AU, URA_A = 19.191 * AU;
const wN = Math.sqrt((MU_S + MU_NEP) / Math.pow(NEP_A, 3));
const T_NEP = 2 * Math.PI / wN, T_URA = 2 * Math.PI * Math.sqrt(Math.pow(URA_A, 3) / MU_S);
chk('Neptune GM and distance imply the real ~165-year period',
  Math.abs(T_NEP / YR - 164.8) < 1.5, (T_NEP / YR).toFixed(1) + ' yr (real 164.8)');
chk('the survey orbit is Uranus’s: ~84-year period',
  Math.abs(T_URA / YR - 84.0) < 1.0, (T_URA / YR).toFixed(1) + ' yr (real 84.0)');
const T_SYN = 2 * Math.PI / (Math.sqrt(MU_S / Math.pow(URA_A, 3)) - wN);
chk('their synodic period is the real ~171 years (one conjunction a run)',
  Math.abs(T_SYN / YR - 171.4) < 3, (T_SYN / YR).toFixed(0) + ' yr');

// build an independent world: a real Neptune on a circular rail at the level's start longitude,
// and the survey craft on a circular orbit at URA_A. Integrate WITH and WITHOUT the planet.
const NEP_TH0 = 45 * DEG, SUR_V0 = Math.sqrt(MU_S / URA_A);
const NEP = { key: 'neptune', name: 'NEPTUNE', mu: MU_NEP, R: 24622, orbitR: NEP_A, omega: wN, theta0: NEP_TH0 };
const WITH = { mu: MU_S, rails: [NEP] }, SOLO = { mu: MU_S, rails: [] };
function fly(world, tEnd, sample) {
  let s = [URA_A, 0, 0, SUR_V0], t = 0;
  const out = [];
  while (t < tEnd) { const dt = Math.min(adaptDt(world, s[0], s[1], t), 60000);
    s = rk4(world, s, t, dt, null); t += dt;
    if (sample) out.push({ t, x: s[0], y: s[1], vx: s[2], vy: s[3] }); }
  return { s, t, out };
}
// independent residual(t): observed (WITH) minus computed (SOLO), both from the same rk4
const A = fly(WITH, 30 * YR, true), B = fly(SOLO, 30 * YR, true);
let indepMax = 0, minNep = 1e18;
for (let i = 0; i < Math.min(A.out.length, B.out.length); i++) {
  const a = A.out[i], b = B.out[i];
  indepMax = Math.max(indepMax, hyp(a.x - b.x, a.y - b.y));
  const [nx, ny] = railPos(NEP, a.t); minNep = Math.min(minNep, hyp(nx - a.x, ny - a.y));
}
chk('the perturbation is real and sizeable — the residual grows well past half a million km',
  indepMax > 6e5, Math.round(indepMax).toLocaleString('en-US') + ' km peak over 30 yr');
chk('the craft never comes near Neptune (no scattering, no crash)',
  minNep / AU > 8, (minNep / AU).toFixed(1) + ' AU closest approach');
// a staged drift could never pass: with Neptune's mass removed, observed == computed
const noMass = fly({ mu: MU_S, rails: [{ ...NEP, mu: 0 }] }, 30 * YR, false);
chk('remove Neptune’s mass and the drift vanishes — nothing here is hand-drawn',
  hyp(noMass.s[0] - B.s[0], noMass.s[1] - B.s[1]) < 1, 'residual collapses to ~0 km');

// now the LEVEL'S OWN residual, and require it to equal the independent one
const lv = LEVELS.find(l => l.n === 17);
const st = lv.setup();
let S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: st.att, flags: {} };
let worstResErr = 0, checkedAt = [];
while (S.t < 22 * YR) {
  const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), 60000);
  const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
  S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
  lv._twinStep(S);
  // independent residual at this exact time, from a fresh pair of integrations to S.t
  if (S.t > 5 * YR && checkedAt.length < 3 && S.t / YR >= (checkedAt.length + 1) * 6) {
    const w = fly(WITH, S.t, false), so = fly(SOLO, S.t, false);
    const indep = hyp(w.s[0] - so.s[0], w.s[1] - so.s[1]);
    worstResErr = Math.max(worstResErr, Math.abs(lv._resid(S) - indep) / Math.max(indep, 1));
    checkedAt.push((S.t / YR).toFixed(0));
  }
}
chk('the level’s RESIDUAL equals the independent observed−computed difference',
  checkedAt.length === 3 && worstResErr < 0.02,
  'worst mismatch ' + (worstResErr * 100).toFixed(2) + '% at yr ' + checkedAt.join('/'));

// the localization is honest: sight radially-out at the tug's reversal -> hits; elsewhere -> misses.
function flyLevelToReversal() {
  const s = lv.setup(); const St = { t: 0, x: s.x, y: s.y, vx: s.vx, vy: s.vy, att: s.att, flags: {} };
  let prevTan = null, atRev = null, earlySnap = null;
  while (St.t < 26 * YR && !atRev) {
    const dt = Math.min(adaptDt(lv, St.x, St.y, St.t), 60000);
    const ns = rk4(lv, [St.x, St.y, St.vx, St.vy], St.t, dt, null);
    St.x = ns[0]; St.y = ns[1]; St.vx = ns[2]; St.vy = ns[3]; St.t += dt;
    lv._twinStep(St);
    const p = lv._pull(St, lv);
    if (lv._resid(St) >= 1.2e5 && !earlySnap) earlySnap = { x: St.x, y: St.y, t: St.t };  // well before conjunction
    if (prevTan !== null && prevTan > 0 && p.tan <= 0) atRev = { x: St.x, y: St.y, t: St.t };
    prevTan = p.tan;
  }
  return { atRev, earlySnap };
}
const R = flyLevelToReversal();
// a correct sighting at the reversal
const Shit = { t: R.atRev.t, x: R.atRev.x, y: R.atRev.y, vx: 0, vy: 0, att: Math.atan2(R.atRev.y, R.atRev.x), flags: { twin: { x: 0, y: 0 } } };
// give it a real twin so the residual gate passes
{ const w = fly(WITH, R.atRev.t, false), so = fly(SOLO, R.atRev.t, false);
  Shit.flags.twin = { x: so.s[0], y: so.s[1] }; }        // residual = |obs - computed|
lv.rails[0].hidden = true;
const hit = lv.expose(Shit, lv);
chk('sighting straight out from the Sun at the tug’s reversal reveals the planet',
  hit.hit === true && Shit.flags.found === true && lv.rails[0].hidden === false, 'aim ' + hit.missDeg.toFixed(1) + '° off');
// the SAME radial aim, well before the reversal, points at empty sky
lv.rails[0].hidden = true;
const Searly = { t: R.earlySnap.t, x: R.earlySnap.x, y: R.earlySnap.y, att: Math.atan2(R.earlySnap.y, R.earlySnap.x),
  flags: { twin: { x: R.earlySnap.x - 1e6, y: R.earlySnap.y } } };   // force resid past the gate
const early = lv.expose(Searly, lv);
chk('the same radial aim BEFORE the reversal misses — the tug does not yet point at the planet',
  early.hit === false && early.reason === 'miss' && early.missDeg > 12 && Searly.flags.found !== true,
  early.missDeg.toFixed(0) + '° off before conjunction');
// a 25-degree-off aim AT the reversal also misses
lv.rails[0].hidden = true;
const Soff = { t: R.atRev.t, x: R.atRev.x, y: R.atRev.y, att: Math.atan2(R.atRev.y, R.atRev.x) + 25 * DEG,
  flags: { twin: { x: R.atRev.x - 1e6, y: R.atRev.y } } };
const off = lv.expose(Soff, lv);
chk('a sloppy aim (25° off) at the reversal misses too', off.hit === false && Soff.flags.found !== true);
// the noise gate: no anomaly yet -> cannot claim a discovery even with a perfect aim
lv.rails[0].hidden = true;
const Snoise = { t: 0, x: URA_A, y: 0, att: 0, flags: {} };
chk('no residual yet → exposing returns “noise”, not a false discovery',
  lv.expose(Snoise, lv).reason === 'noise' && Snoise.flags.found !== true);
lv.rails[0].hidden = true;   // leave it hidden for half B's fresh boots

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
    remove() {}, addEventListener() {}, removeEventListener() {},
    attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__C={G,LEVELS,SAVE,JRNL,JOURNEY,UI,startLevel,endLevel,warpVal,warpLadderMax,' +
  'zoomLo,w2s,render,ctx,focusList,dominant,doExpose,railPos,hyp,INPUT};\n';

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
const { G, LEVELS: PL, SAVE, JRNL, JOURNEY, UI, startLevel, warpVal, warpLadderMax, zoomLo,
  w2s, render, ctx, focusList, dominant, doExpose, railPos: rp, hyp: hy } = P;
const IP = PL.find(l => l.n === 17);

// ---- placement + shape ----
chk('L17 exists, is a free story beat appended after The Comet, and renumbered nothing',
  !!IP && IP.free === true && IP.n === 17 && PL[PL.indexOf(IP) - 1].n === 16 &&
  PL.filter(l => l.n >= 1 && l.n <= 14).length === 14 && PL.find(l => l.n === 16).name === 'The Comet');
chk('it is sun-central, engine-less, with exactly one (hidden) rails body',
  IP.central.name === 'SUN' && IP.dv === 0 && IP.accel === 0 && IP.rails.length === 1 && IP.rails[0].key === 'neptune');
chk('the Journey’s Invisible Planet placeholder is now a real level beat',
  JOURNEY.flat().filter(b => b.kind === 'level' && b.n === 17).length === 1 &&
  JOURNEY.ACTS[2].beats[1].kind === 'level' && JOURNEY.ACTS[2].beats[1].n === 17);

// ---- start the level; instrument the real ctx to spy on what render() draws ----
const drawn = { texts: [], arcs: [] };
ctx.fillText = (t) => { drawn.texts.push(String(t)); };
ctx.arc = (x, y, r) => { drawn.arcs.push(r); };
G.demo = false;
startLevel(IP);
chk('the survey starts on Uranus’s orbit, engine-less, telescope stowed',
  Math.abs(hy(G.S.x, G.S.y) - IP.rails[0].orbitR * 0 - URA_A) < 1 && G.S.dvLeft === 0, (hy(G.S.x, G.S.y) / AU).toFixed(2) + ' AU');
chk('the sighting affordance is shown for this level', P.els.surveyPod.style.display === 'block');

// ---- the planet is genuinely hidden at all four leak points ----
const nep = IP.rails[0];
chk('Neptune starts hidden', nep.hidden === true);
render(0);
const orbitArc = r => drawn.arcs.some(a => Math.abs(a - nep.orbitR * G.cam.zoom) < nep.orbitR * G.cam.zoom * 0.02);
chk('leak 1 — no orbit circle betrays it', !orbitArc(), drawn.arcs.length + ' arcs drawn, none at Neptune’s radius');
chk('leak 2 — drawBody never draws or labels it', !drawn.texts.includes('NEPTUNE'), drawn.texts.length + ' labels, no NEPTUNE');
chk('leak 3 — it is absent from the F focus cycle', !focusList().includes('neptune'), focusList().join(','));
// leak 4: even with the ship parked inside Neptune's SOI, dominant must not re-point the panel
const [nx, ny] = rp(nep, G.S.t);
const inside = { t: G.S.t, x: nx, y: ny, vx: 0, vy: 0 };
chk('leak 4 — dominant() ignores it even from inside its SOI (panel stays on the Sun)',
  dominant(IP, inside) === null);
UI.updateHud();
chk('the RESIDUAL is the level’s headline readout; the panel still reads ORBIT · SUN',
  /RESIDUAL/.test(P.els.telTable.innerHTML) && /TUG/.test(P.els.telTable.innerHTML) &&
  P.els.telTitle.textContent === 'ORBIT · SUN');
UI.updateHud(); UI.updateHud();
chk('the survey pod does not flash ABEAM before the reversal (undefined force = plain toggle)',
  !P.els.surveyPod.classList.contains('abeam'));
chk('the question is asked LATE: no predict card in the mission panel at launch, none in the pod yet',
  IP.predict.late === true && !P.els.cPredict.classList.contains('on') && P.els.sAsk.style.display === 'none');

// ---- stage 1, the tables: held at the start until the player starts the survey ----
P.frames(2);
const t0 = G.S.t;
P.frames(600);
chk('stage 1 holds the clock at the start, and the button says START', G.rest && G.S.t === t0 &&
  /START THE SURVEY/.test(P.els.exposeBtn.innerHTML) && !P.els.exposeBtn.disabled &&
  /1 \/ 5/.test(P.els.survStage.textContent), P.els.survStage.textContent);
doExpose();
chk('START releases the hold', G.S.flags.begun && !G.rest);

// ---- a wrong aim finds empty sky (drive the level far enough to clear the noise gate) ----
// Default launch handles the clock; no manual warp input.
chk('this outer-solar-system level reaches the 25,000,000× rung', warpVal() === 25000000);
let guard = 0;
while (!G.objDone[0] && guard < 40000) { P.frames(10); guard += 10; }
chk('the survey confirms the anomaly — RESIDUAL climbs past the threshold', G.objDone[0] === true,
  Math.round(IP._resid(G.S)).toLocaleString('en-US') + ' km');
const anomalyTime=G.S.t;
P.frames(600);
chk('reading the first clue holds the simulation indefinitely', G.rest && G.S.t===anomalyTime);
doExpose();
chk('continue releases the first hold', G.S.flags.readAnomaly && !G.rest);
let motionFrames=guard, pullFrames=0;
while(!G.S.flags.sightReady && pullFrames<6000){ P.frames(1); pullFrames++; }
motionFrames+=pullFrames;
chk('automatic survey reaches the prediction in under 75 s of motion, no warp input',
  G.S.flags.sightReady && motionFrames/60<75, (motionFrames/60).toFixed(1)+' seconds of motion');
chk('stage 3 (follow the pull) gets real time to watch — at least 20 s, not the old ~5 s',
  pullFrames/60 >= 20, (pullFrames/60).toFixed(1) + ' s');
UI.updateHud();
const pts = P.els.survTrace.getAttribute('points').split(' ').map(q => +q.split(',')[1]);
chk('the pull graph shows the flip: forward (above the line) for years, then back below it',
  pts.length > 50 && pts.filter(y => y < 39).length > 40 && pts[pts.length - 1] >= 39.9,
  pts.length + ' samples, last y ' + pts[pts.length - 1]);
const sightTime=G.S.t;
P.frames(3600);
chk('the discovery window stays open for a slow reader',G.rest && G.S.t===sightTime);
chk('at the reversal the question appears in the pod, and the telescope waits for an answer',
  P.els.sAsk.style.display === '' && P.els.sChoices.children.length === 4 &&
  P.els.survRotL.style.display === 'none' && P.els.exposeBtn.disabled && /4 \/ 5/.test(P.els.survStage.textContent));
{ const a0 = G.S.att; doExpose();
  chk('EXPOSE does nothing before the player commits', !G.S.flags.found && !G.S.flags.misses && G.S.att === a0); }
// a wrong answer: its own nudge, which never names the answer
P.els.sChoices.children[0].onclick();
chk('a wrong answer gets its own nudge, which does not give the answer away',
  G.S.flags.predicted && !G.S.flags.predOk && P.els.sReveal.className === 'on bad' &&
  /neither ahead of you nor behind you/.test(P.els.sRevealTxt.innerHTML) &&
  !/out from the Sun/.test(P.els.sRevealTxt.innerHTML) && P.els.sChoices.style.display === 'none');
P.els.sChoices.children[1].onclick();
chk('the answer is locked once given', G.S.flags.predOk === false);
UI.updateHud();
chk('answered: the telescope gets its own ⟲ ⟳ and EXPOSE, and − / + warp never show',
  P.els.survRotL.style.display === '' && P.els.survRotR.style.display === '' && !P.els.exposeBtn.disabled &&
  P.els.surveyPod.classList.contains('abeam') &&
  P.els.warpUp.style.display === 'none' && P.els.warpDn.style.display === 'none');
const radial = Math.atan2(G.S.y, G.S.x);
const sightOff = () => Math.abs(Math.atan2(Math.sin(G.S.att - radial), Math.cos(G.S.att - radial))) / DEG;
const startAtt = G.S.att, startOff = sightOff();
doExpose();
chk('EXPOSE never aims for you: the bearing is untouched and the starting sight finds empty sky',
  G.S.att === startAtt && startOff > 8 && !G.S.flags.found && nep.hidden && G.rest && G.mode === 'run',
  'starting sight ' + startOff.toFixed(0) + '° off radial');
doExpose();
chk('two misses bring out the hint line (misses counted, still held)', G.S.flags.misses === 2 && G.rest &&
  /hint line/.test(P.els.survObs.innerHTML));
// the player turns the telescope with the real hold input while the clock stays held
const turnKey = Math.sin(radial - G.S.att) > 0 ? 'rotL' : 'rotR';
P.INPUT[turnKey] = true; let turn = 0;
while (sightOff() > 2 && turn < 600) { P.frames(1); turn++; }
P.INPUT.rotL = P.INPUT.rotR = false;
chk('the player turns the telescope onto the radial line while the observation is held',
  sightOff() <= 2 && G.S.t === sightTime, sightOff().toFixed(1) + '° after ' + turn + ' frames');
// Use the actual button handler for the telescope exposure.
P.els.exposeBtn.onclick();
chk('correct plate reveals Neptune but holds the scene for inspection',
  G.S.flags.found && !nep.hidden && G.mode==='run' && !G.over);
P.frames(600);
chk('the revealed planet stays on screen until Finish',G.mode==='run' && G.S.t===sightTime);
P.els.exposeBtn.onclick();
chk('Finish completes the mission', G.mode==='over' && G.over.win);

// ---- and once found, it is fully visible again ----
drawn.texts.length = 0; drawn.arcs.length = 0;
G.cam.zoom = zoomLo();
render(0);
chk('after the find it is drawn, labelled and back in the focus cycle',
  drawn.texts.includes('NEPTUNE') && orbitArc() && focusList().includes('neptune'));

// ---- persistence + journal ----
chk('completion persists as a free-level win', SAVE.data.done['l17'] === true &&
  JSON.parse(P.store['orbit-academy-v1']).done['l17'] === true);
chk('finding the planet unlocks Urbain Le Verrier',
  JRNL.got().leverrier === true && JRNL.DATA.some(d => d.k === 'leverrier' && /1811/.test(d.y)));
chk('a free-level win leaves the mission unlock chain alone', SAVE.data.unlocked === 1);
UI.showResult();
chk('the result card names where the planet was found',
  /NEPTUNE FOUND AT/.test(P.els.resultStats.innerHTML) && /ECLIPTIC/.test(P.els.resultStats.innerHTML));
chk('the NEXT button offers the next graded mission — every mission is open now, none is a locked door',
  P.els.rsNextBtn.style.display === 'inline-block' && P.els.rsNextBtn.textContent === 'NEXT MISSION');

// ---- restart re-hides the planet (a fresh boot proves setup() resets it) ----
const Q = boot({ unlocked: 1 });
Q.G.demo = false;
Q.startLevel(Q.LEVELS.find(l => l.n === 17));
chk('a fresh start re-hides the planet', Q.LEVELS.find(l => l.n === 17).rails[0].hidden === true &&
  !Q.G.S.flags.found);

console.log(ok ? '\nINVISIBLE PLANET: ALL PASS' : '\nINVISIBLE PLANET: SOME FAILED');
process.exitCode = ok ? 0 : 1;
