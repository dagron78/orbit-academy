#!/usr/bin/env node
/* Headless test for THE FLIGHT RECORDER (slice 3 of PLAN-reach.md).
 *
 * The claim this slice makes is that a run is fully described by its BURN SCHEDULE — that
 * given the level's setup() and the times the engine was on and where it pointed, the game's
 * own integrator reproduces the flight. The suite re-derives that claim rather than restating
 * it: it flies missions through the real step() with scripted input, takes the recording, and
 * re-flies it from the schedule alone through flyRecording(). If the two disagree beyond the
 * stated tolerance, either the recorder is lossy or the physics moved — both are failures.
 *
 * A replay of a replay would prove nothing, so every fidelity check here starts from a LIVE
 * run driven through step(), not from a schedule someone typed.
 *
 * Usage: node test-replay.js  ->  REPLAY: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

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
    _on: {}, _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { k._parent = this; this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {},
    closest(sel) { let e = this;
      while (e) { if (sel[0] === '.' ? e.classList.contains(sel.slice(1))
        : sel[0] === '#' ? e.id === sel.slice(1)
        : sel === '[data-explain]' ? !!(e.dataset && e.dataset.explain) : false) return e; e = e._parent; }
      return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    scrollIntoView() {}, getContext: () => ctxStub(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null, focus() {}, blur() {} };
}

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__R={G,LEVELS,SAVE,UI,ROUTE,REC,RUNC,RPL,DEBRIEF,SHARE,flyRecording,attAt,' +
  'startLevel,endLevel,step,setLock,INPUT,elements,hyp,R_E,MU_E,warpVal,warpLadderMax};\n';

function boot(url, seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const u = String(url || '');
  const hashAt = u.indexOf('#');
  const docEl = elStub('html');
  docEl.style.setProperty = function () {};
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {},
    body: elStub('body'), documentElement: docEl };
  const raf = { cb: null };
  const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search: hashAt < 0 ? u : u.slice(0, hashAt), hash: hashAt < 0 ? '' : u.slice(hashAt),
      href: 'http://x/orbit-academy.html' + u },
    URLSearchParams, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  return { ...sb.__R, els, store, frames, getEl: id => doc.getElementById(id) };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* Fly the LIVE game — the same step() a player drives — under a scripted hand.
   `plan` is called before each step and sets INPUT/lock; return false to stop. */
function flyLive(P, plan, maxCalls) {
  const { G, step, INPUT } = P;
  let calls = 0;
  while (calls < (maxCalls || 200000) && !G.over) {
    if (plan(G.S, G.L, calls) === false) break;
    step(0.06);                       // step() clamps realDt at 0.06; warp does the rest
    calls++;
  }
  INPUT.thrust = false;
  return calls;
}
const elOf = (P, S) => P.elements(P.MU_E, S.x, S.y, S.vx, S.vy);
const dist = (a, b) => P0.hyp(a.x - b.x, a.y - b.y);
let P0;

/* ---------------------------------------------------------------- */
console.log('--- 1. the wire format ---');
{
  const P = boot(''); P0 = P;
  const rec = { n: 5, tEnd: 1234.56,
    segs: [{ t0: 0, t1: 12.34, lock: 'pro', fine: false, att: [] },
           { t0: 900, t1: 903.5, lock: null, fine: true, att: [900, 1.2345, 900.4, 1.3] }] };
  const wire = P.RUNC.encode(rec);
  chk('a two-burn mission encodes to a short, legible string', wire.length < 90 && wire.startsWith('r1~5~'),
    wire + '  (' + wire.length + ' chars)');
  chk('every character is URL-safe — nothing would get escaped',
    wire === encodeURIComponent(wire).replace(/%7E/gi, '~'), encodeURIComponent(wire));
  const back = P.RUNC.decode(wire);
  chk('it decodes back to the same schedule',
    JSON.stringify(back) === JSON.stringify(rec), JSON.stringify(back));
  chk('re-encoding is stable', P.RUNC.encode(back) === wire);
  chk('a locked segment carries no attitude at all; a free one carries its samples',
    back.segs[0].att.length === 0 && back.segs[1].att.length === 4 && back.segs[1].lock === null);

  /* Hostile input. A partly-parsed run would replay as a plausible-looking lie, so the
     decoder returns null on anything it does not fully understand. */
  /* Written in the CURRENT separator, deliberately: an earlier version of this list still
     used commas, so every case was being rejected for having one field instead of four and
     none of the validation below the split was exercised at all. A hostile-input list in the
     wrong dialect is the most comfortable kind of dead test. */
  const bad = {
    'empty': '',
    'truncated': 'r1',
    'wrong version': 'r2~5~10~0*1*p*0',
    'missing the segment field': 'r1~5~10',
    'non-numeric level': 'r1~x~10~0*1*p*0',
    'negative duration': 'r1~5~-1~0*1*p*0',
    'zero duration': 'r1~5~0~0*1*p*0',
    'no segments': 'r1~5~10~',
    'unknown lock code': 'r1~5~10~0*1*z*0',
    'too few fields': 'r1~5~10~0*1',
    'burn ends before it starts': 'r1~5~10~5*1*p*0',
    'burn ends after the flight does': 'r1~5~10~0*99*p*0',
    'odd number of attitude values': 'r1~5~10~0*1*p*0*5',
    'non-numeric times': 'r1~5~10~a*b*p*0',
    'infinite duration': 'r1~5~1e400~0*1*p*0',
    'segments out of order': 'r1~5~10~2*3*p*0!0*1*p*0',
    'overlapping segments': 'r1~5~10~0*5*p*0!3*7*p*0',
    'throttle flag neither 0 nor 1': 'r1~5~10~0*1*p*2',
    'attitude sampled outside its own burn': 'r1~5~10~0*1*f*0*9*1.2',
  };
  const survivors = Object.keys(bad).filter(k => P.RUNC.decode(bad[k]) !== null);
  chk('every malformed run is rejected outright', survivors.length === 0,
    survivors.length ? 'ACCEPTED: ' + survivors.join(' | ')
      : Object.keys(bad).length + ' hostile inputs, all null');
  chk('non-strings and giant strings are rejected too',
    P.RUNC.decode(null) === null && P.RUNC.decode({}) === null &&
    P.RUNC.decode('r1~5~10~' + '0,1,p,0!'.repeat(9000)) === null);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 2. a live run, recorded, re-flown from the schedule alone ---');
/* This is the slice's central claim. Each case flies the real step() under a scripted hand,
   takes the recording, and re-flies it with flyRecording() — which shares nothing with the
   live path but the integrator and the level. */
function fidelity(P, label, plan, tol) {
  const live = P.G.S;
  flyLive(P, plan);
  const rec = P.REC.take(P.G.L, live);
  chk(label + ': the run recorded as a handful of segments, not a path',
    !!rec && rec.segs.length >= 1 && rec.segs.length <= 6,
    rec ? rec.segs.length + ' segments, ' + P.RUNC.encode(rec).length + ' chars for ' +
      Math.round(rec.tEnd) + ' s of flight' : 'nothing recorded');
  const rep = P.flyRecording(P.G.L, rec);
  const dr = P.hyp(rep.x - live.x, rep.y - live.y);
  const dv = P.hyp(rep.vx - live.vx, rep.vy - live.vy) * 1000;
  const r = P.hyp(live.x, live.y);
  chk(label + ': the replay lands where the run did',
    dr / r < tol.pos, 'off by ' + dr.toFixed(1) + ' km in ' + Math.round(r).toLocaleString('en-US') +
      ' km (' + (dr / r * 100).toFixed(4) + '%)');
  chk(label + ': …at the same velocity', dv < tol.vel, dv.toFixed(2) + ' m/s of ' +
    Math.round(P.hyp(live.vx, live.vy) * 1000).toLocaleString('en-US') + ' m/s');
  chk(label + ': …having spent the same propellant',
    Math.abs(rep.dvUsed - live.dvUsed) * 1000 < tol.dv,
    Math.round(rep.dvUsed * 1000) + ' vs ' + Math.round(live.dvUsed * 1000) + ' m/s');
  return { rec, live: { x: live.x, y: live.y, vx: live.vx, vy: live.vy, dvUsed: live.dvUsed }, rep };
}

/* L1 First Leap — a single straight-up burn under a manual (unlocked) attitude, so this
   case exercises the attitude SAMPLES, the expensive half of the format. */
let L1case;
{
  const P = boot('?mission=1&go=1');
  L1case = fidelity(P, 'L1 manual burn', (S, L) => {
    const o = elOf(P, S);
    const up = Math.atan2(S.y, S.x);
    if (o.ra !== null && o.ra - P.R_E >= 191) {          // burn complete: coast to the top
      P.INPUT.thrust = false;
      return P.hyp(S.x, S.y) - P.R_E < 186.5;
    }
    S.lock = null; S.att = up; P.INPUT.thrust = true;
    return true;
  }, { pos: 0.002, vel: 3, dv: 12 });
  /* The worst case for the format: 164 s of continuously hand-aimed thrust, which samples
     at 0.4 s. Thinning is what keeps that shareable, and the fidelity checks above are what
     say the thinning was honest — they fly this very schedule. */
  const wire = L1case.rec ? P0.RUNC.encode(L1case.rec) : '';
  chk('a fully hand-flown burn still fits in a URL', wire.length < 260,
    wire.length + ' chars, ' + (L1case.rec.segs[0].att.length / 2) + ' attitude samples kept');
}
/* L5 GEO — two prograde-locked burns with a long coast between them, the shape most
   missions have. A lock records zero attitude, so this is the cheap half of the format. */
let L5case;
{
  const P = boot('?mission=5&go=1');
  let phase = 0;
  L5case = fidelity(P, 'L5 GEO Hohmann', (S, L) => {
    const o = elOf(P, S);
    if (phase === 0) {
      if (o.ra !== null && o.ra - P.R_E >= 35786) { phase = 1; P.INPUT.thrust = false; P.setLock(null); return true; }
      P.setLock('pro'); P.INPUT.thrust = true; return true;
    }
    if (phase === 1) {                                    // coast to apogee at high warp
      P.G.warpIdx = 8;
      if (P.hyp(S.x, S.y) > o.ra - 20) { phase = 2; P.G.warpIdx = 0; }
      return true;
    }
    if (o.rp - P.R_E >= 35700) { P.INPUT.thrust = false; return false; }
    P.setLock('pro'); P.INPUT.thrust = true; return true;
  }, { pos: 0.002, vel: 3, dv: 12 });
  chk('L5 recorded two burns with a coast between them',
    L5case.rec.segs.length === 2 && L5case.rec.segs[1].t0 > L5case.rec.segs[0].t1 * 2,
    L5case.rec.segs.map(s => Math.round(s.t0) + '-' + Math.round(s.t1) + 's').join(' … '));
  chk('a locked burn stores no attitude samples',
    L5case.rec.segs.every(s => s.att.length === 0));
}
/* FINE mode changes the thrust delivered, so it has to survive the round trip. */
{
  const P = boot('?mission=3&go=1');
  let burned = 0;
  const c = fidelity(P, 'L3 fine-throttle trim', (S, L) => {
    const o = elOf(P, S);
    if (P.hyp(S.x, S.y) < o.ra - 1) { P.G.warpIdx = 6; return true; }
    P.G.warpIdx = 0;
    if (o.rp - P.R_E >= 391) { P.INPUT.thrust = false; return false; }
    P.INPUT.fineLatch = true; P.setLock('pro'); P.INPUT.thrust = true; burned++;
    return true;
  }, { pos: 0.002, vel: 3, dv: 12 });
  chk('the 10% throttle is recorded and honoured on replay',
    c.rec.segs.some(s => s.fine === true), JSON.stringify(c.rec.segs.map(s => s.fine)));
}

/* ---------------------------------------------------------------- */
console.log('\n--- 3. the replay is self-verifying, not a stored path ---');
/* If flyRecording were playing back a path, moving the physics would not change its answer.
   It re-flies, so it must. This is the property the whole design exists for. */
{
  const P = boot('?mission=5&go=1');
  const L = P.LEVELS.find(l => l.n === 5);
  const rec = P.RUNC.decode(P.RUNC.encode(L5case.rec));
  const base = P.flyRecording(L, rec);
  const trueMu = L.mu;
  L.mu = trueMu * 1.001;                                   // move gravity by a tenth of a percent
  const moved = P.flyRecording(L, rec);
  L.mu = trueMu;
  const back = P.flyRecording(L, rec);
  const drift = P.hyp(moved.x - base.x, moved.y - base.y);
  chk('a 0.1% change in μ visibly moves the replay — it is being flown, not played back',
    drift / P.hyp(base.x, base.y) > 0.001,
    Math.round(drift).toLocaleString('en-US') + ' km of divergence');
  chk('…and putting μ back reproduces the original replay exactly',
    back.x === base.x && back.y === base.y);
  chk('the replay ends at the recorded mission time',
    Math.abs(base.t - rec.tEnd) < 1, base.t.toFixed(2) + ' vs ' + rec.tEnd);
}
{
  /* A schedule is a few hundred bytes; a path would be tens of thousands. */
  const wire = P0.RUNC.encode(L5case.rec);
  chk('a full GEO transfer is under 60 characters on the wire',
    wire.length < 60, wire.length + ' chars: ' + wire);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 4. a whole mission, flown and finished, through the real endLevel ---');
/* Everything above tested the engine. This flies L2 to its win condition through the game's
   own step()/checkEvents()/endLevel() and checks what the player is actually shown. */
function flyL2(P, seed) {
  const Q = P || boot('?mission=2&go=1', seed);
  flyLive(Q, (S) => {
    const o = elOf(Q, S);
    if (o.e < 1 && o.rp - Q.R_E >= 151) { Q.INPUT.thrust = false; return false; }
    Q.setLock('pro'); Q.INPUT.thrust = true; return true;
  });
  Q.frames(1);                            // let checkEvents/endLevel land
  return Q;
}
let firstWire;
{
  const P = flyL2();
  chk('the mission completed and the run was kept',
    P.G.over && P.G.over.win === true && !!P.G.run && P.G.run.n === 2,
    P.G.over ? P.G.run.segs.length + ' segments, ' + P.G.run.dv + ' m/s' : 'never finished');
  chk('the recorder is off once the level is over — nothing accretes after the win',
    P.REC.on === false);
  P.UI.showResult();
  chk('the replay panel is up', P.getEl('rpWrap').style.display === 'block');
  chk('the debrief names every burn, with a Δv and a place for each',
    (P.getEl('rpDebrief').innerHTML.match(/<tr>/g) || []).length === P.G.run.segs.length &&
    /m\/s/.test(P.getEl('rpDebrief').innerHTML) && /km/.test(P.getEl('rpDebrief').innerHTML),
    P.getEl('rpDebrief').innerHTML.replace(/<[^>]+>/g, ' | ').slice(0, 130));
  chk('the verdict is arithmetic on this run, not a canned line',
    /★★★ target/.test(P.getEl('rpVerdict').innerHTML) &&
    /\d/.test(P.getEl('rpVerdict').innerHTML),
    P.getEl('rpVerdict').innerHTML.replace(/<[^>]+>/g, ''));
  chk('with no one to race, no ghost is claimed in the legend',
    !/GHOST|BEST|SHARED/.test(P.getEl('rpLegend').innerHTML), P.getEl('rpLegend').innerHTML);

  const saved = JSON.parse(P.store['orbit-academy-v1']);
  firstWire = saved.runs && saved.runs.l2;
  chk('a first win stores its schedule alongside its number', !!firstWire,
    firstWire ? firstWire.length + ' chars in SAVE.runs.l2' : 'nothing stored');
  chk('the stored schedule decodes to the run that was flown',
    JSON.stringify(P.RUNC.decode(firstWire).segs) === JSON.stringify(P.G.run.segs));
}
{
  /* Fly it again, worse, from a save that already holds the first run: the ghost must be
     the earlier flight, and a worse run must not overwrite the stored best. */
  const seed = JSON.parse('{"unlocked":3,"stars":{"l2":2},"best":{"l2":700},"runs":{"l2":' +
    JSON.stringify(firstWire) + '},"done":{},"journal":{},"hints":{},"acts":{}}');
  const P = flyL2(null, seed);
  chk('the previous best is the ghost, and it is named as such',
    !!P.G.ghost && P.G.ghost.n === 2 && /PREVIOUS BEST/.test(P.G.ghostLabel), P.G.ghostLabel);
  P.UI.showResult();
  chk('the legend shows both tracks', /THIS RUN/.test(P.getEl('rpLegend').innerHTML) &&
    /PREVIOUS BEST/.test(P.getEl('rpLegend').innerHTML));
  chk('the verdict compares the two runs in m/s',
    /racing/.test(P.getEl('rpVerdict').innerHTML),
    P.getEl('rpVerdict').innerHTML.replace(/<[^>]+>/g, ''));
  const after = JSON.parse(P.store['orbit-academy-v1']);
  chk('a run dearer than the stored best does not replace it',
    after.runs.l2 === firstWire || P.G.run.dv <= 700,
    'stored ' + after.runs.l2.length + ' chars; this run ' + P.G.run.dv + ' m/s vs best 700');
  chk('both tracks were actually flown, not stubbed',
    P.RPL.mine.pts.length > 30 && P.RPL.ghost && P.RPL.ghost.pts.length > 30,
    P.RPL.mine.pts.length / 3 + ' points vs ' + P.RPL.ghost.pts.length / 3);
}
{
  /* An engine-less story level has no schedule; it must get no empty panel. */
  const P = boot('?mission=17&go=1');
  P.frames(3);
  P.G.over = { win: true };
  P.UI.showResult();
  chk('a level flown on gravity alone shows no replay panel at all',
    P.getEl('rpWrap').style.display === 'none' && !P.G.run);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 5. ?run= carries a performance, never a permission ---');
/* Slice 1's rule — a link authorizes the thing it names and nothing else — meets its
   hardest case here, because this link carries somebody's flight. */
{
  const P = boot('?mission=2&run=' + firstWire);
  chk('the link opens the mission it names', P.G.mode === 'brief' && P.G.pendingLevel.n === 2);
  chk('…with the shared run loaded as a challenge', !!P.G.challenge && P.G.challenge.n === 2);
  const save = JSON.parse(P.store['orbit-academy-v1'] || '{}');
  chk('it grants no star, no unlock, no completion',
    (save.unlocked || 1) === 1 && !Object.keys(save.stars || {}).length &&
    !Object.keys(save.done || {}).length && !Object.keys(save.runs || {}).length,
    JSON.stringify({ unlocked: save.unlocked, stars: save.stars, runs: save.runs }));
  P.startLevel(P.LEVELS.find(l => l.n === 2));
  chk('starting the mission races the shared run',
    P.G.ghost === P.G.challenge && /SHARED/.test(P.G.ghostLabel), P.G.ghostLabel);
  P.startLevel(P.LEVELS.find(l => l.n === 2));
  chk('…and a retry still races it', P.G.ghost === P.G.challenge);
  P.startLevel(P.LEVELS.find(l => l.n === 5));
  chk('but a different mission does not inherit it', P.G.ghost === null);
}
{
  const P = boot('?mission=2&run=r1~2~nonsense~zz');
  chk('a mangled run is ignored, and the mission still opens',
    P.G.mode === 'brief' && P.G.pendingLevel.n === 2 && P.G.challenge === null);
}
{
  const P = boot('?run=' + firstWire);
  chk('a run with no mission names no destination — it falls through to the title',
    P.ROUTE.deep === false && P.G.mode === 'title');
}
{
  /* The run in a link points at a level by number; a link to a level that does not exist
     must not install a challenge that some later mission would then race. */
  const P = boot('?mission=2&run=' + firstWire.replace('r1~2~', 'r1~991~'));
  chk('a run naming a level that does not exist is dropped', P.G.challenge === null);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 6. debt R1: the links are findable from inside the game ---');
/* The grammar shipped a slice ago with nothing in the UI admitting it existed. */
{
  const P = boot('?mission=5');
  const u = [];
  P.SHARE.copy = (text, btn, label) => u.push(text);        // intercept, don't touch a clipboard
  P.getEl('bfLinkBtn')._on.click && P.getEl('bfLinkBtn')._on.click.forEach(f => f());
  if (P.getEl('bfLinkBtn').onclick) P.getEl('bfLinkBtn').onclick();
  chk('the briefing offers a link to itself', u.length === 1 && /mission=5$/.test(u[0]), u[0]);
  P.WELL = null;
  const P2 = boot('?lab=well&lesson=3');
  const v = [];
  P2.SHARE.copy = (text) => v.push(text);
  if (P2.getEl('wLinkBtn').onclick) P2.getEl('wLinkBtn').onclick();
  chk('the Energy Well offers a link to the lesson you are on, 1-based as the grammar says',
    v.length === 1 && /lab=well&lesson=3$/.test(v[0]), v[0]);
  const P3 = boot('?lab=horizon&lesson=5');
  const w = [];
  P3.SHARE.copy = (text) => w.push(text);
  if (P3.getEl('hLinkBtn').onclick) P3.getEl('hLinkBtn').onclick();
  chk('so does the Event Horizon lab', w.length === 1 && /lab=horizon&lesson=5$/.test(w[0]), w[0]);
  const P4 = boot('?lab=wanderer');
  const x = [];
  P4.SHARE.copy = (text) => x.push(text);
  if (P4.getEl('nLinkBtn').onclick) P4.getEl('nLinkBtn').onclick();
  chk('and The Wanderer', x.length === 1 && /lab=wanderer$/.test(x[0]), x[0]);
}
{
  /* Every link the UI hands out must be one ROUTE actually understands. Copying a URL that
     goes nowhere would be worse than having no button. */
  const P = flyL2();
  const links = [];
  P.SHARE.copy = (text) => links.push(text);
  P.UI.showResult();
  if (P.getEl('rpLinkBtn').onclick) P.getEl('rpLinkBtn').onclick();
  chk('the result screen hands out a link carrying the run', links.length === 1 &&
    /mission=2&run=r1~2~/.test(links[0]), links[0].slice(0, 70) + '…');
  const q = links[0].slice(links[0].indexOf('?'));
  const R = boot(q);
  chk('…and following it opens that mission with that run as the ghost',
    R.G.pendingLevel && R.G.pendingLevel.n === 2 && !!R.G.challenge &&
    JSON.stringify(R.G.challenge.segs) === JSON.stringify(P.G.run.segs));
}

/* ---------------------------------------------------------------- */
console.log('\n--- 7. the live rival (debt R7) and the briefing note (debt R8) ---');
/* R7's missing half was a render pass: the ghost's position at the CURRENT mission clock,
   on the flight canvas, while you fly. The marker reads RPL's time-indexed track and writes
   nothing — the strongest form of "writes nothing" being that a flight with a ghost and the
   same flight without one produce bit-identical sim states. */
{
  const P = boot('?mission=2&run=' + firstWire + '&go=1');
  chk('a challenge flight carries a live rival from the first frame',
    !!P.G.rival && !!P.G.rival.track && /SHARED/.test(P.G.rival.label) && P.G.rival.tag === 'RIVAL',
    P.G.rival ? P.G.rival.tag + ' / ' + P.G.rival.label : 'no rival');

  /* The marker's position at mission time t equals the replay integration at t. Ground
     truth is this suite's own dense capture of flyRecording — same tolerance discipline as
     §2: the track is decimated for drawing, so agreement is to interpolation, not the bit. */
  const rec = P.RUNC.decode(firstWire), L2 = P.LEVELS.find(l => l.n === 2);
  const ts = [], xs = [], ys = [];
  P.flyRecording(L2, rec, s => { ts.push(s.t); xs.push(s.x); ys.push(s.y); });
  const truthAt = t => {
    if (t <= ts[0]) return [xs[0], ys[0]];
    for (let i = 1; i < ts.length; i++) if (t <= ts[i]) {
      const f = (t - ts[i - 1]) / Math.max(ts[i] - ts[i - 1], 1e-9);
      return [xs[i - 1] + (xs[i] - xs[i - 1]) * f, ys[i - 1] + (ys[i] - ys[i - 1]) * f];
    }
    return [xs[xs.length - 1], ys[ys.length - 1]];
  };
  let worst = 0;
  for (const f of [0.15, 0.4, 0.65, 0.9, 1.0]) {
    const t = rec.tEnd * f;
    const [mx, my] = P.RPL.at(P.G.rival.track, t), [tx, tyy] = truthAt(t);
    worst = Math.max(worst, P.hyp(mx - tx, my - tyy));
  }
  chk('the rival marker\'s position at time t equals the replay integration at t',
    worst < 3, 'worst offset ' + worst.toFixed(2) + ' km across 5 probe times');

  P.frames(30);
  const [ex, ey] = P.RPL.at(P.G.rival.track, P.G.rival.t);
  chk('the render pass keeps the marker\'s named home current (G.rival — P4\'s mirror source)',
    P.G.rival.t === Math.min(P.G.S.t, P.G.rival.track.tEnd) &&
    P.G.rival.x === ex && P.G.rival.y === ey,
    't=' + P.G.rival.t.toFixed(2) + ', marker on the ghost\'s track');
  chk('…and the marker is the GHOST\'s position, not the player\'s',
    P.hyp(P.G.rival.x - P.G.S.x, P.G.rival.y - P.G.S.y) > 0 || P.G.S.t === 0,
    'separation ' + P.hyp(P.G.rival.x - P.G.S.x, P.G.rival.y - P.G.S.y).toFixed(3) + ' km');
}
{
  /* No ghost → no marker; and the marker never writes game state: the same flight with and
     without a rival must be bit-identical, frame for frame. */
  const A = boot('?mission=2&go=1');
  const B = boot('?mission=2&run=' + firstWire + '&go=1');
  chk('no ghost → no rival, no marker', A.G.rival === null && A.G.ghost === null);
  // same absolute clock for both, or float ULP in (now − last) differs by run order
  clock = 1e6; A.frames(120);
  clock = 1e6; B.frames(120);
  chk('the rival never writes game state — the two flights are bit-identical',
    A.G.S.x === B.G.S.x && A.G.S.y === B.G.S.y && A.G.S.vx === B.G.S.vx &&
    A.G.S.t === B.G.S.t && A.G.S.dvUsed === B.G.S.dvUsed,
    'Δx=' + Math.abs(A.G.S.x - B.G.S.x) + ' Δt=' + Math.abs(A.G.S.t - B.G.S.t));
  const save = JSON.parse(B.store['orbit-academy-v1'] || '{}');
  chk('…and grants nothing (the §5 rule holds during flight too)',
    (save.unlocked || 1) === 1 && !Object.keys(save.stars || {}).length,
    JSON.stringify({ unlocked: save.unlocked, stars: save.stars }));
}
{
  /* Your own previous best is a live rival too — loaded at startLevel now, not endLevel. */
  const seed = JSON.parse('{"unlocked":3,"stars":{"l2":2},"best":{"l2":700},"runs":{"l2":' +
    JSON.stringify(firstWire) + '},"done":{},"journal":{},"hints":{},"acts":{}}');
  const P = boot('?mission=2&go=1', seed);
  chk('with no challenge, your previous best is the rival from the start of the flight',
    !!P.G.rival && /PREVIOUS BEST/.test(P.G.rival.label) && P.G.rival.tag === 'YOUR BEST' &&
    !!P.G.ghost && P.G.ghost.dv === 700,
    P.G.rival ? P.G.rival.tag + ', ghost dv=' + P.G.ghost.dv : 'no rival');
}
{
  /* Debt R8: the briefing says a ghost is loaded before the player commits. */
  const P = boot('?mission=2&run=' + firstWire);
  chk('the briefing names the loaded shared run', /SHARED RUN IS LOADED/.test(P.getEl('bfMeta').innerHTML),
    P.getEl('bfMeta').innerHTML.slice(-70));
  const Q = boot('?mission=2');
  chk('…and stays quiet when nothing is loaded', !/SHARED RUN/.test(Q.getEl('bfMeta').innerHTML));
}

/* ---------------------------------------------------------------- */
/* A verdict may only compare a run that FINISHED. Both of the sentence's comparisons price
   a completed mission — the ★★★ target is what finishing costs, and a ghost is a finished
   flight — so a run that stopped early scored well on both for the worst possible reason.
   The browser walk of 11 Aug 2026 caught it live: an L18 launch aborted at T−8, one burn,
   1 m/s spent, printed "9,899 m/s inside the ★★★ target" in bold beside MISSION FAILED.
   These two cases fail in opposite directions, so neither can be satisfied by deleting the
   clause: §8a says a LOSS claims nothing, and the win in §4 ("the verdict is arithmetic on
   this run") still demands the ★★★ clause be there when it is earned. */
console.log('\n--- 8. a verdict only compares a run that finished ---');
{
  // (a) a loss that burned something. The walk's original shape — ignition against L18's
  // count hold — no longer ends a run at all (early W simply does not light), so the same
  // shape is made the other way: burn retrograde into the ground.
  const P = boot('?mission=2&go=1');
  flyLive(P, () => { P.setLock('ret'); P.INPUT.thrust = true; return true; }, 200000);
  P.frames(1);
  chk('the crashed run is a loss that still burned something',
    !!P.G.over && P.G.over.win === false && !!P.G.run && P.G.run.segs.length > 0,
    P.G.over ? P.G.over.win + ', ' + P.G.run.segs.length + ' seg(s), ' + P.G.run.dv + ' m/s' : 'never ended');
  P.UI.showResult();
  const v = P.getEl('rpVerdict').innerHTML;
  chk('a lost run claims NO ★★★ standing — the bug the walk found is gone',
    !/★★★/.test(v), v.replace(/<[^>]+>/g, '') || '(empty)');
  chk('…and says plainly what it spent instead', /spent before the run ended/.test(v),
    v.replace(/<[^>]+>/g, ''));

  // (b) the same rule for the ghost: losing is not a way to win a race
  const seed = JSON.parse('{"unlocked":3,"stars":{"l2":2},"best":{"l2":700},"runs":{"l2":' +
    JSON.stringify(firstWire) + '},"done":{},"journal":{},"hints":{},"acts":{}}');
  const Q = boot('?mission=2&go=1', seed);
  flyLive(Q, (S) => { Q.setLock('ret'); Q.INPUT.thrust = true; return true; }, 200000);
  Q.frames(1);
  if (Q.G.over && Q.G.over.win === false) {
    Q.UI.showResult();
    const w = Q.getEl('rpVerdict').innerHTML;
    chk('a lost run claims no victory over the ghost it was racing', !/racing/.test(w),
      w.replace(/<[^>]+>/g, '') || '(empty)');
  } else chk('the retrograde burn ends L2 as a loss (setup for the ghost check)', false,
    'over=' + JSON.stringify(Q.G.over && Q.G.over.win));
}

console.log('\n--- 9. review flows: which apsis a burn was at, why a run failed, the way back ---');
{
  const F = boot(), E = F.getEl;
  /* A track that STARTS at periapsis and logs t=0 twice — the recorder's real habit. The old
     turning-point test (b>=a) crowned the repeat an apoapsis: "at apoapsis, 160 km". */
  const rp = F.R_E + 160, pts = [0, 0, rp, 0, 0, rp];
  for (let k = 1; k <= 60; k++) { const th = k * 0.05, r = rp + 200 * (1 - Math.cos(th));
    pts.push(k * 30, -r * Math.sin(th), r * Math.cos(th)); }
  const L3 = F.LEVELS.find(l => l.n === 3);
  const out = F.DEBRIEF.build(L3, { segs: [{ t0: 0, t1: 10 }], tEnd: 1800, dv: 200 }, { pts }, null, null, true);
  chk('a burn at the starting periapsis is named periapsis, not apoapsis',
    /^at periapsis, 160/.test(out.rows[0][3]), out.rows[0][3]);

  // a repeated sample mid-climb (a paused frame) is not a turning point either
  const pts2 = pts.slice(); pts2.splice(3 * 31, 0, pts[3 * 30], pts[3 * 30 + 1], pts[3 * 30 + 2]);
  const mid = F.DEBRIEF.build(L3, { segs: [{ t0: pts[3 * 30], t1: pts[3 * 30] + 5 }], tEnd: 1800, dv: 5 },
    { pts: pts2 }, null, null, true);
  chk('a repeated sample mid-climb is not called an apsis', !/apoapsis|periapsis/.test(mid.rows[0][3]), mid.rows[0][3]);

  // a track that starts mid-climb (Apollo 13 starts mid-coast) has no apsis at its start
  const pts3 = [];
  for (let k = 0; k <= 40; k++) { const th = 1.5 + k * 0.03, r = rp + 200 * (1 - Math.cos(th));
    pts3.push(k * 30, -r * Math.sin(th), r * Math.cos(th)); }
  const mc = F.DEBRIEF.build(L3, { segs: [{ t0: 0, t1: 5 }], tEnd: 1200, dv: 5 }, { pts: pts3 }, null, null, true);
  chk('a run that starts mid-climb does not call its start an apsis', !/apoapsis|periapsis/.test(mc.rows[0][3]), mc.rows[0][3]);

  F.startLevel(L3); F.G.journeyRun = false;
  F.endLevel(false, 'Burned up at 20 km — too fast while the air was still thick.'); F.UI.showResult();
  chk('a failed run says why under the title, not below the replay',
    E('rsWhy').style.display === 'block' && /Burned up/.test(E('rsWhy').textContent) &&
    E('resultFact').textContent === '', E('rsWhy').textContent);
  chk('a grid run\'s way out still says MISSIONS', E('rsLevelsBtn').textContent === 'MISSIONS');
  F.G.journeyRun = true; F.UI.showResult();
  chk('a Journey run\'s way out says JOURNEY', E('rsLevelsBtn').textContent === '📖 JOURNEY');
  E('rsLevelsBtn').onclick();
  chk('…and leads back to the Journey, not the grid', F.G.mode === 'journey');
  F.G.over = null; F.startLevel(L3); F.G.journeyRun = true; F.endLevel(true); F.UI.showResult();
  chk('a won run hides the failure line', E('rsWhy').style.display === 'none');
}

console.log(ok ? '\nREPLAY: ALL PASS' : '\nREPLAY: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
