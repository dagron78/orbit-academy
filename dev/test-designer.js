#!/usr/bin/env node
/* Headless test for THE WORKSHOP (Payoff P5) — the mission designer and ?level= sharing.
 *
 * THE ASSERTION THAT MATTERS IS NOT "THE FORM ROUND-TRIPS." It is the pair the slice exists
 * for: a mission the solver rejects CANNOT be published, and a mission it accepts REALLY IS
 * flyable. The second half is proved the only way it can honestly be proved — by flying the
 * published mission through the game's own integrator and watching the objectives complete.
 *
 * Three disciplines this file holds itself to:
 *
 *   1. THE SUITE JUDGES FOR ITSELF. §3 re-implements the objective semantics from the SPEC —
 *      elements() straight out of the physics module, its own sticky/non-sticky bookkeeping —
 *      rather than calling DSGN.judge. A broken judge would otherwise mark its own homework.
 *   2. RANGES AND COUNTS ARE DERIVED, NEVER QUOTED. The sandbox number range is checked
 *      against LEVELS itself; the goal language is walked out of DSGN.KINDS; the star rule is
 *      re-derived from the spec.
 *   3. THE LIVE GAME IS THE FINAL WORD. §4 flies a designed mission through the real
 *      step() / checkEvents() / endLevel(), because the whole point of DSGN.judge is that it
 *      agrees with the code a player's flight actually runs through.
 *
 * Two deliberate mutations were run against it; see PLAN-STATUS-payoff.md §2.x (P5).
 *
 * Usage: node test-designer.js  ->  DESIGNER: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const scriptSrc = html.match(/<script>\n([\s\S]*)<\/script>/)[1];
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const domHtml = html.slice(html.indexOf('</style>'));
/* A suite that greps the source must strip comments first, or it passes on its own
   explanatory prose — slice 5 wrote three assertions that did exactly that. */
const codeOnly = scriptSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

/* Element tags come from the shipped markup, so "is this a real <button>?" is answerable. */
const TAGS = {};
for (const m of domHtml.matchAll(/<(button|a|canvas|input|textarea|select|div|span|ul|li|table|p)\b[^>]*\bid="([^"]+)"/g))
  TAGS[m[2]] = m[1];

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
let FOCUSED = null;
function elStub(id, tag) {
  const e = { id, tagName: String(tag || TAGS[id] || 'div').toUpperCase(), style: {}, dataset: {},
    children: [], textContent: '', value: '', type: '', disabled: false, onclick: null,
    _attr: {}, _on: {}, _html: '',
    get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); },
      remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { k._parent = this; this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {},
    closest(sel) { let n = this;
      while (n) { if (sel[0] === '.' ? n.classList.contains(sel.slice(1))
        : sel[0] === '#' ? n.id === sel.slice(1)
        : sel === '[data-explain]' ? !!(n.dataset && n.dataset.explain) : false) return n; n = n._parent; }
      return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { this._attr[k] = String(v); },
    getAttribute(k) { return k in this._attr ? this._attr[k] : null; },
    removeAttribute(k) { delete this._attr[k]; },
    scrollIntoView() {}, getContext: () => ctxStub(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() { FOCUSED = this; }, blur() {} };
  return e;
}

const src = scriptSrc +
  '\n;globalThis.__D={G,LEVELS,SAVE,UI,ROUTE,DSGN,WORK,SHARE,RUNC,REC,SIGNALS,STR,STRIP_CORE,' +
  'startLevel,endLevel,step,setLock,INPUT,elements,hyp,R_E,MU_E,flyRecording,narrowView,' +
  'missionTag,warpVal,press,EARTH_CENTRAL};\n';

function boot(url, opts) {
  opts = opts || {};
  const els = {}, store = {};
  if (opts.seed) store['orbit-academy-v1'] = JSON.stringify(opts.seed);
  const u = String(url || '');
  const hashAt = u.indexOf('#');
  const docEl = elStub('html');
  docEl.style.setProperty = function () {};
  const body = elStub('body');
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag, tag); }, addEventListener() {},
    body, documentElement: docEl };
  const raf = { cb: null };
  const win = { innerWidth: opts.w || 1440, innerHeight: opts.h || 900, devicePixelRatio: 2,
    _on: {},
    addEventListener(t, fn) { (win._on[t] = win._on[t] || []).push(fn); }, removeEventListener() {},
    matchMedia: q => ({ matches: !!(opts.media && opts.media[q]) }),
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); },
      removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search: hashAt < 0 ? u : u.slice(0, hashAt), hash: hashAt < 0 ? '' : u.slice(hashAt),
      href: 'http://x/orbit-academy.html' + u, origin: 'http://x', pathname: '/orbit-academy.html' },
    URLSearchParams, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    encodeURIComponent, decodeURIComponent, RegExp, Boolean,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  return { ...sb.__D, els, store, frames, doc, body,
    getEl: id => doc.getElementById(id), focused: () => FOCUSED };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
const click = (P, id) => { const e = P.getEl(id); if (e.onclick) e.onclick(); };

/* ---------------------------------------------------------------- *
 * The suite's OWN reading of a spec. Nothing below calls DSGN.judge —
 * the point is to check the game's judge against an independent one.
 * ---------------------------------------------------------------- */
const STICKY = { ap: true, pe: true, band: false, ecc: false };
function goalsMet(P, spec, S) {
  const o = P.elements(P.MU_E, S.x, S.y, S.vx, S.vy);
  const alt = P.hyp(S.x, S.y) - P.R_E;
  return spec.goals.map(g => {
    if (g.k === 'ap') return o.ra !== null && o.ra - P.R_E >= g.a;
    if (g.k === 'pe') return o.rp - P.R_E >= g.a;
    if (g.k === 'band') return alt >= g.a && alt <= g.b;
    if (g.k === 'ecc') return o.e <= g.a;
    return false;
  });
}
/* Fly a schedule and decide, independently, whether it completes the mission. */
function flownWin(P, spec, L, rec) {
  const done = spec.goals.map(() => false);
  let win = false, tWin = null, dv = 0, low = 1e12;
  P.flyRecording(L, rec, S => {
    low = Math.min(low, P.hyp(S.x, S.y) - P.R_E);
    if (win) return;
    goalsMet(P, spec, S).forEach((m, i) => {
      if (m) done[i] = true; else if (!STICKY[spec.goals[i].k]) done[i] = false; });
    if (done.every(Boolean)) { win = true; tWin = S.t; dv = S.dvUsed * 1000; }
  }, 400000);
  return { win, tWin, dv: Math.round(dv), lowestAlt: low };
}
/* Fly the LIVE game under a scripted hand, exactly as test-replay.js does. */
function flyLive(P, plan, maxCalls) {
  const { G, step, INPUT } = P;
  let calls = 0;
  while (calls < (maxCalls || 200000) && !G.over) {
    if (plan(G.S, G.L, calls) === false) break;
    step(0.06);
    calls++;
  }
  INPUT.thrust = false;
  return calls;
}
const elOf = (P, S) => P.elements(P.MU_E, S.x, S.y, S.vx, S.vy);

/* ================================================================ */
console.log('--- 1. the schema: a closed language, and a start state the tuned table cannot reach ---');
let P0, DEF, DEFWIRE;
{
  const P = boot(''); P0 = P;
  const D = P.DSGN;

  /* The whole objective language, walked out of the module rather than listed here. */
  const kinds = Object.keys(D.KINDS);
  chk('objectives are a closed set of parameterised shapes', kinds.length >= 4 &&
    kinds.every(k => typeof D.KINDS[k].test === 'function' && typeof D.KINDS[k].say === 'function' &&
      D.KINDS[k].n >= 1), kinds.join(', '));
  /* The kickoff's sharpest warning: a shared level is untrusted input from a URL, and
     compiling authored text into a function would be this file's first XSS hole. */
  const ws = codeOnly.slice(codeOnly.indexOf('const DSGN={'), codeOnly.indexOf('const cv=document'));
  chk('the workshop was located in the source, so the scan below is scanning it',
    ws.length > 4000, ws.length + ' chars of designer code');
  const wk = codeOnly.slice(codeOnly.indexOf('const WORK={'), codeOnly.indexOf('WORK.init();'));
  chk('the editor was located too', wk.length > 2000, wk.length + ' chars of editor code');
  chk('nothing in the workshop compiles authored text into code',
    !/new Function|\beval\s*\(|setTimeout\s*\(\s*['"]/.test(ws + wk));
  chk('...and no authored text reaches the page through innerHTML — the editor writes ' +
    'textContent and clears with the empty string, nothing else',
    !/\.innerHTML\s*=\s*(?!'')/.test(ws + wk));
  /* The defence underneath that: an authored name is reduced to a safe alphabet before it is
     ever a name at all, and anything else is refused rather than escaped. */
  chk('an authored name is sanitised to letters, digits, spaces and dashes',
    D.sanName('<img src=x onerror="alert(1)">') === 'img srcx onerroralert1' &&
    D.sanName('</script>') === 'script' && D.sanName('a'.repeat(200)).length === D.NAME_MAX,
    D.sanName('<img src=x onerror="alert(1)">'));

  /* The sandbox range, checked against the campaign rather than against this comment. */
  const clash = P.LEVELS.filter(l => l.n >= D.N0 && l.n <= D.N1).map(l => l.n);
  chk('no campaign level lives in the reserved sandbox number range', clash.length === 0,
    'LEVELS n runs ' + Math.min(...P.LEVELS.map(l => l.n)) + '..' + Math.max(...P.LEVELS.map(l => l.n)) +
    '; sandbox is ' + D.N0 + '..' + D.N1);

  DEF = D.norm(P.WORK.DEF);
  chk('the mission the workshop opens on is a legal one', D.validate(DEF).length === 0,
    JSON.stringify(D.validate(DEF).map(p => p.msg)));
  { /* "eccentricity under 0.02" ticked ✓ at launch: the start is a circle, e=0. A held goal
       after a latched one now waits its turn — and that cannot move a win, since every win
       needs the latch. */
    const Ld = D.build(DEF), st = Ld.setup(), done = Ld.objectives.map(() => false);
    const S0 = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: 0, lock: null, dvLeft: 1, dvUsed: 0, flags: {} };
    D.judge(Ld, S0, done);
    chk('the default mission ticks nothing at launch — the round-off waits for the apoapsis',
      Ld.objectives[1].needsPrev === true && !done[1], JSON.stringify(done));
  }

  /* The start state is ONE NUMBER, so the campaign's knife-edge start states (README's tuned
     table) are not expressible here at all. Checked by sweeping altitudes and requiring every
     spawn to be a circle of the game's own vis-viva speed. */
  let worstE = 0, worstV = 0;
  for (const alt of [140, 300, 700, 2000, 12000, 35786, 60000]) {
    const L = D.build(Object.assign({}, DEF, { alt0: alt }));
    const st = L.setup(), o = P.elements(P.MU_E, st.x, st.y, st.vx, st.vy);
    worstE = Math.max(worstE, o.e);
    worstV = Math.max(worstV, Math.abs(P.hyp(st.vx, st.vy) - Math.sqrt(P.MU_E / (P.R_E + alt))));
  }
  chk('every designed start state is a circular orbit at the authored altitude — the editor ' +
    'cannot express a state vector, so the tuned constants are out of its reach',
    worstE < 1e-6 && worstV < 1e-9, 'worst e=' + worstE.toExponential(1) + ', worst Δv=' +
    worstV.toExponential(1) + ' km/s over 7 altitudes');
  chk('...and a designed mission carries no rails and rides the campaign\'s own Earth',
    D.build(DEF).rails.length === 0 && D.build(DEF).central === P.EARTH_CENTRAL);

  /* THE bug the kickoff named as the most likely in the slice. */
  chk('a level built at runtime has its mu assigned — the LEVELS.forEach below the literal ' +
    'never sees it, and an undefined mu is a silently wrong trajectory',
    D.build(DEF).mu === P.MU_E, 'mu=' + D.build(DEF).mu);
  chk('...and it really integrates: one step from the spawn moves the ship a sane distance',
    (() => { const L = D.build(DEF), st = L.setup();
      const S = P.flyRecording(L, { n: L.n, tEnd: 60, segs: [] });
      const moved = P.hyp(S.x - st.x, S.y - st.y);
      return isFinite(moved) && moved > 100 && moved < 700; })());

  /* Validation. Every rule is stated as a spec the editor must refuse. */
  const bad = {
    'no name': Object.assign({}, DEF, { name: '' }),
    'a name of punctuation only': Object.assign({}, DEF, { name: '***' }),
    'an altitude below the burn-up floor': Object.assign({}, DEF, { alt0: 40 }),
    'an altitude past the range': Object.assign({}, DEF, { alt0: 400000 }),
    'no propellant at all': Object.assign({}, DEF, { dv: 0 }),
    'an absurd budget': Object.assign({}, DEF, { dv: 900000 }),
    'star thresholds out of order': Object.assign({}, DEF, { s3: 900, s2: 400 }),
    'a ★★★ target outside the budget': Object.assign({}, DEF, { s3: 5000, s2: 6000 }),
    'no goals': Object.assign({}, DEF, { goals: [] }),
    'more goals than the language allows':
      Object.assign({}, DEF, { goals: [{ k: 'ap', a: 800 }, { k: 'pe', a: 700 }, { k: 'ecc', a: 0.02 },
        { k: 'band', a: 700, b: 900 }, { k: 'ap', a: 1000 }] }),
    'a goal of an unknown kind': Object.assign({}, DEF, { goals: [{ k: 'wormhole', a: 3 }] }),
    'an apoapsis target off the scale': Object.assign({}, DEF, { goals: [{ k: 'ap', a: 9e9 }] }),
    'an eccentricity nothing could hold': Object.assign({}, DEF, { goals: [{ k: 'ecc', a: 9 }] }),
    'a band with its edges the wrong way round':
      Object.assign({}, DEF, { goals: [{ k: 'band', a: 900, b: 400 }] }),
    'a band no pilot could hold': Object.assign({}, DEF, { goals: [{ k: 'band', a: 400, b: 401 }] }),
    'a mission already won on its own starting orbit':
      Object.assign({}, DEF, { alt0: 400, goals: [{ k: 'band', a: 380, b: 420 }, { k: 'ecc', a: 0.05 }] }),
  };
  const slipped = Object.keys(bad).filter(k => D.validate(D.norm(bad[k])).length === 0);
  chk('every illegal spec is refused, with a problem the author can read', slipped.length === 0,
    slipped.length ? 'ACCEPTED: ' + slipped.join(' | ') : Object.keys(bad).length + ' illegal specs, all refused');
  chk('...and each refusal names the field it is about',
    Object.keys(bad).every(k => D.validate(D.norm(bad[k])).every(p => p.f && p.msg && p.msg.length > 12)));
}

/* ================================================================ */
console.log('\n--- 2. the solver in the loop: what it accepts, and what it will not publish ---');
let SOLVED;
{
  const P = P0, D = P.DSGN;
  const L = D.build(DEF);
  const t0 = Date.now();
  SOLVED = D.solve(L);
  chk('the solver flies real reference profiles and finds one that completes the mission',
    SOLVED.ok && SOLVED.tried >= 2 && !!SOLVED.rec,
    SOLVED.tried + ' profiles flown, best ' + SOLVED.dv + ' m/s, ' + (Date.now() - t0) + ' ms');
  chk('...inside the budget the author set, because the integrator itself enforces it',
    SOLVED.dv <= DEF.dv, SOLVED.dv + ' of ' + DEF.dv + ' m/s');

  /* What the mission ACTUALLY costs, re-derived here from vis-viva rather than read out of
     the game. Note it is NOT a Hohmann to a circular 1,200 km orbit: the second goal asks for
     e ≤ 0.02, which is satisfied at rp = ra·(1−e)/(1+e), well below the apoapsis — and the
     game's own endLevel stops the clock the instant every objective holds, so the reference
     cost is the Δv spent at that moment and not a metre more. If the solver were quietly
     cheaper than this, it would be reporting a flight it did not fly. */
  const r0 = P.R_E + DEF.alt0, ra = P.R_E + DEF.goals[0].a, e = DEF.goals[1].a;
  const a1 = (r0 + ra) / 2;
  const dv1 = Math.sqrt(P.MU_E * (2 / r0 - 1 / a1)) - Math.sqrt(P.MU_E / r0);
  const rpNeed = ra * (1 - e) / (1 + e), a2 = (ra + rpNeed) / 2;
  const dv2 = Math.sqrt(P.MU_E * (2 / ra - 1 / a2)) - Math.sqrt(P.MU_E * (2 / ra - 1 / a1));
  const ideal = (dv1 + dv2) * 1000;
  chk('the reference flight costs what this mission actually costs, re-derived from vis-viva',
    Math.abs(SOLVED.dv - ideal) / ideal < 0.03,
    SOLVED.dv + ' m/s flown vs ' + Math.round(ideal) + ' m/s impulsive (' +
    ((SOLVED.dv / ideal - 1) * 100).toFixed(1) + '%)');
  chk('...and it is genuinely cheaper than closing the circle, which this mission never asks for',
    SOLVED.dv < (Math.abs(dv1) + Math.abs(Math.sqrt(P.MU_E / ra) -
      Math.sqrt(P.MU_E * (2 / ra - 1 / a1)))) * 1000 - 20,
    'a full circularisation would be ' + Math.round((Math.abs(dv1) +
      Math.abs(Math.sqrt(P.MU_E / ra) - Math.sqrt(P.MU_E * (2 / ra - 1 / a1)))) * 1000) + ' m/s');
  chk('the reference run is a burn SCHEDULE, not a stored path',
    SOLVED.rec.segs.length >= 1 && SOLVED.rec.segs.length <= 3 &&
    SOLVED.rec.segs.every(s => s.att.length === 0),
    SOLVED.rec.segs.map(s => Math.round(s.t0) + '-' + Math.round(s.t1) + 's ' + s.lock).join(' … '));

  /* THE REFUSAL. A mission no pilot can complete gets no proof and therefore no link. */
  const impossible = D.norm(Object.assign({}, DEF, { dv: 50, s3: 20, s2: 40,
    goals: [{ k: 'pe', a: 200000 }] }));
  chk('an impossible mission is legal to type but is not flyable', D.validate(impossible).length === 0);
  const no = D.solve(D.build(impossible));
  chk('the solver refuses it — it tried and reports how many profiles it flew',
    no.ok === false && no.rec === null && no.tried >= 1, no.tried + ' profiles, none completed');
  chk('and there is no way to encode an unproven mission at all',
    D.encode(impossible, null) === '' && D.encode(impossible, no.rec) === '');

  /* The other edge of the same rule: a budget too small for a mission that IS otherwise fine. */
  const starved = D.norm(Object.assign({}, DEF, { dv: 60, s3: 30, s2: 50 }));
  chk('a mission whose Δv budget cannot pay for its own goals is refused too',
    D.solve(D.build(starved)).ok === false);
  const plenty = D.norm(Object.assign({}, DEF, { dv: 1200 }));
  chk('...and the same goals with a real budget are accepted — the refusal is about the ' +
    'mission, not a blanket "no"', D.solve(D.build(plenty)).ok === true);
}

/* ================================================================ */
console.log('\n--- 3. a published mission really is flyable — judged by this suite, not by the game ---');
{
  const P = P0, D = P.DSGN;
  const L = D.build(DEF, SOLVED.rec, SOLVED.dv);
  const v = flownWin(P, DEF, L, SOLVED.rec);
  chk('flying the published reference run completes every objective', v.win === true,
    'won at T+' + Math.round(v.tWin) + ' s on ' + v.dv + ' m/s');
  chk('...and the suite\'s own arithmetic agrees with the game\'s to the metre',
    Math.abs(v.dv - SOLVED.dv) <= 1, v.dv + ' vs ' + SOLVED.dv + ' m/s');
  chk('...without ever dipping into the atmosphere it would have burned up in',
    v.lowestAlt > 70, 'lowest altitude ' + Math.round(v.lowestAlt) + ' km');

  /* The proof is FLOWN, not played back. If it were a stored path, moving gravity would not
     change the answer — the same property test-replay.js §3 pins for a run, asked here of the
     thing the publish gate rests on. */
  const trueMu = L.mu;
  const base = P.flyRecording(L, SOLVED.rec);
  L.mu = trueMu * 1.02;
  const off = P.flyRecording(L, SOLVED.rec);
  const moved = flownWin(P, DEF, L, SOLVED.rec);
  L.mu = trueMu;
  const drift = P.hyp(off.x - base.x, off.y - base.y);
  chk('a 2% change in μ visibly moves the reference flight — it is being flown, not replayed',
    drift / P.hyp(base.x, base.y) > 0.01,
    Math.round(drift).toLocaleString('en-US') + ' km of divergence in ' +
    Math.round(P.hyp(base.x, base.y)).toLocaleString('en-US') + ' km');
  chk('...and the cost it is credited with moves with it, because that too is measured',
    moved.dv !== v.dv || moved.win === false,
    moved.win ? moved.dv + ' m/s under the moved μ vs ' + v.dv + ' m/s' : 'no longer completes it');
  const backAgain = flownWin(P, DEF, L, SOLVED.rec);
  chk('...and putting μ back reproduces the original flight exactly',
    backAgain.tWin === v.tWin && backAgain.dv === v.dv);

  /* Several mission shapes, each solved and then independently re-flown. The goal language
     is exercised as a whole rather than through the one default. */
  const shapes = [
    ['a climb to a high apoapsis', { name: 'High Kick', alt0: 250, dv: 3000, s3: 2600, s2: 2800,
      goals: [{ k: 'ap', a: 20000 }] }],
    ['a circular band to hold', { name: 'Station Band', alt0: 200, dv: 1000, s3: 700, s2: 850,
      goals: [{ k: 'band', a: 480, b: 520 }] }],
    ['a raised periapsis, rounded off', { name: 'Round Trip', alt0: 300, dv: 2500, s3: 2000, s2: 2300,
      goals: [{ k: 'pe', a: 5000 }, { k: 'ecc', a: 0.05 }] }],
    ['a descent to a lower orbit', { name: 'Down A Rung', alt0: 2000, dv: 1500, s3: 1100, s2: 1300,
      goals: [{ k: 'band', a: 580, b: 640 }] }],
  ];
  for (const [label, raw] of shapes) {
    const sp = D.norm(raw);
    chk(label + ': legal', D.validate(sp).length === 0,
      JSON.stringify(D.validate(sp).map(p => p.msg)));
    const res = D.solve(D.build(sp));
    chk(label + ': a reference pilot completes it', res.ok === true,
      res.ok ? res.dv + ' m/s over ' + res.tried + ' profiles' : 'no profile completed it');
    if (!res.ok) continue;
    const w = flownWin(P, sp, D.build(sp, res.rec, res.dv), res.rec);
    chk(label + ': and this suite, judging the spec for itself, agrees',
      w.win === true && Math.abs(w.dv - res.dv) <= 1,
      'won at T+' + Math.round(w.tWin) + ' s on ' + w.dv + ' m/s');
  }
}

/* ================================================================ */
console.log('\n--- 4. the live game reaches the same verdict — through step(), checkEvents(), endLevel() ---');
/* DSGN.judge exists to mirror checkEvents. The only honest check of that is to fly a designed
   mission the way a player does and require the same answer. */
{
  const P = boot('');
  const L = P.DSGN.build(DEF, SOLVED.rec, SOLVED.dv);
  P.WORK.adopt(L);                    // the workshop hands the reference run to the flight
  P.startLevel(L);
  chk('a designed mission starts like any other — objectives armed, recorder running',
    P.G.mode === 'run' && P.G.objDone.length === DEF.goals.length && P.REC.on === true);
  chk('...and the reference run is the rival you race, from the first frame',
    !!P.G.rival && P.G.rival.tag === P.STR.wsRefTag && P.G.ghostLabel === P.STR.wsRefPilot,
    P.G.rival ? P.G.rival.tag + ' / ' + P.G.ghostLabel : 'no rival');

  let phase = 0;
  flyLive(P, S => {
    const o = elOf(P, S);
    if (phase === 0) {
      if (o.ra !== null && o.ra - P.R_E >= DEF.goals[0].a + 6) {
        phase = 1; P.INPUT.thrust = false; P.setLock(null); return true; }
      P.setLock('pro'); P.INPUT.thrust = true; return true;
    }
    if (phase === 1) { P.G.warpIdx = 5;
      if (P.hyp(S.x, S.y) > o.ra - 4) { phase = 2; P.G.warpIdx = 0; } return true; }
    if (o.e <= DEF.goals[1].a * 0.7) { P.INPUT.thrust = false; return false; }
    P.setLock('pro'); P.INPUT.thrust = true; return true;
  });
  P.frames(1);
  chk('a scripted pilot flying it live completes it — checkEvents and the workshop\'s own ' +
    'judge reach the same verdict', !!P.G.over && P.G.over.win === true,
    P.G.over ? 'won on ' + Math.round(P.G.S.dvUsed * 1000) + ' m/s' : 'never completed');
  const used = Math.round(P.G.S.dvUsed * 1000);
  const want = used <= DEF.s3 ? 3 : used <= DEF.s2 ? 2 : 1;
  chk('...and is graded against the thresholds the AUTHOR set, re-derived here',
    P.G.over.stars === want, used + ' m/s -> ' + P.G.over.stars + '★ (★★★ under ' + DEF.s3 + ')');

  /* The save, in full. This is the §2.1 authorization rule at its hardest case. */
  const save = JSON.parse(P.store['orbit-academy-v1']);
  chk('a designed-mission win writes its score to the sandbox map and nowhere else',
    !!(save.sandbox && save.sandbox['l' + L.n]) && save.sandbox['l' + L.n].done === true &&
    save.sandbox['l' + L.n].best === used && (save.unlocked || 1) === 1 &&
    !Object.keys(save.stars || {}).length && !Object.keys(save.best || {}).length &&
    !Object.keys(save.runs || {}).length && !Object.keys(save.done || {}).length,
    JSON.stringify({ sandbox: save.sandbox, unlocked: save.unlocked, stars: save.stars,
      best: save.best, runs: save.runs, done: save.done }));
  chk('...so a player who has only flown designed missions is still new to the campaign',
    P.ROUTE.isNewPlayer() === true);
  chk('the sandbox key cannot collide with a campaign level\'s',
    Object.keys(save.sandbox).every(k => {
      const n = parseInt(k.slice(1), 10);
      return n >= P.DSGN.N0 && n <= P.DSGN.N1 && !P.LEVELS.some(l => l.n === n); }),
    Object.keys(save.sandbox).join(', '));

  P.UI.showResult();
  chk('the result card offers the way back into the workshop, and only for a designed mission',
    P.getEl('rsWorkBtn').style.display === 'inline-block');
  chk('...and a designed mission wears its own tag rather than "MISSION 9xx"',
    P.missionTag(L) === L.tag && !/MISSION/.test(P.missionTag(L)), P.missionTag(L));
  const Q = boot('?mission=5');
  chk('...while a campaign mission is untouched by that change',
    /^MISSION 05 · /.test(Q.missionTag(Q.LEVELS.find(l => l.n === 5))));
}

/* ================================================================ */
console.log('\n--- 5. the wire format: a level and its proof travel together or not at all ---');
{
  const P = P0, D = P.DSGN;
  DEFWIRE = D.encode(DEF, SOLVED.rec);
  chk('a whole designed mission fits in a URL', DEFWIRE.length > 20 && DEFWIRE.length < 240,
    DEFWIRE.length + ' chars: ' + DEFWIRE);
  chk('every character is URL-safe — nothing would get escaped',
    DEFWIRE === encodeURIComponent(DEFWIRE).replace(/%7E/gi, '~'), encodeURIComponent(DEFWIRE));
  const back = D.decode(DEFWIRE);
  chk('it decodes back to the same mission', !!back &&
    JSON.stringify(back.spec) === JSON.stringify(DEF), back ? JSON.stringify(back.spec) : 'null');
  chk('re-encoding is stable', !!back && D.encode(back.spec, back.proof) === DEFWIRE);
  chk('the reference run survives the round trip intact', !!back &&
    JSON.stringify(back.proof.segs) === JSON.stringify(SOLVED.rec.segs));

  /* Hostile input, in the RUNC tradition: null on anything not fully understood. */
  const runWire = P.RUNC.encode(SOLVED.rec);
  const headOnly = DEFWIRE.slice(0, DEFWIRE.length - runWire.length - 1);
  const bad = {
    'empty': '',
    'truncated': 'd1~Low_Lap~300',
    'wrong version': DEFWIRE.replace(/^d1~/, 'd2~'),
    'the spec with no proof at all': headOnly,
    'the spec with an empty proof': headOnly + '~',
    'a proof that is not a run': headOnly + '~not-a-run',
    'a mangled proof': headOnly + '~' + runWire.replace(/~/, '!'),
    'no goals': 'd1~Low_Lap~300~1200~600~800~~' + runWire,
    'a goal of an unknown kind': 'd1~Low_Lap~300~1200~600~800~wormhole*3~' + runWire,
    'a goal missing its second value': 'd1~Low_Lap~300~1200~600~800~band*400~' + runWire,
    'a goal with a value too many': 'd1~Low_Lap~300~1200~600~800~ap*400*900~' + runWire,
    'more goals than the language allows':
      'd1~Low_Lap~300~1200~600~800~' + ['ap*900', 'pe*800', 'ecc*0.02', 'band*700*900', 'ap*1000'].join('!') +
      '~' + runWire,
    'a name of punctuation': 'd1~***~300~1200~600~800~ap*1200!ecc*0.02~' + runWire,
    'a name too long': 'd1~' + 'A'.repeat(60) + '~300~1200~600~800~ap*1200!ecc*0.02~' + runWire,
    'an exponent smuggled into a number': 'd1~Low_Lap~1e9~1200~600~800~ap*1200!ecc*0.02~' + runWire,
    'a negative altitude': 'd1~Low_Lap~-300~1200~600~800~ap*1200!ecc*0.02~' + runWire,
    'an altitude below the burn-up floor': 'd1~Low_Lap~40~1200~600~800~ap*1200!ecc*0.02~' + runWire,
    'star thresholds out of order': 'd1~Low_Lap~300~1200~900~600~ap*1200!ecc*0.02~' + runWire,
    'a budget outside the range': 'd1~Low_Lap~300~99999~600~800~ap*1200!ecc*0.02~' + runWire,
    'a non-canonical number': 'd1~Low_Lap~300.0~1200~600~800~ap*1200!ecc*0.02~' + runWire,
  };
  const survivors = Object.keys(bad).filter(k => D.decode(bad[k]) !== null);
  chk('every malformed level is rejected outright', survivors.length === 0,
    survivors.length ? 'ACCEPTED: ' + survivors.join(' | ')
      : Object.keys(bad).length + ' hostile inputs, all null');
  chk('non-strings and giant strings are rejected too',
    D.decode(null) === null && D.decode({}) === null && D.decode(undefined) === null &&
    D.decode('d1~x~1~1~1~1~ap*1~' + 'r1~900~1~0*1*p*0!'.repeat(3000)) === null);

  /* The proof is BOUND to the spec it proved. Editing any field of a shared mission by hand
     invalidates the run that came with it, so a hand-edited link is dropped rather than flown
     with somebody else's proof standing in for one it never had. */
  const tweaks = {
    'a cheaper budget': DEFWIRE.replace('~1200~600~800~', '~400~200~300~'),
    'a harder goal': DEFWIRE.replace('ap*1200', 'ap*9000'),
    'a different start altitude': DEFWIRE.replace('~300~1200~', '~500~1200~'),
    'a renamed mission': DEFWIRE.replace('Low_Lap', 'Easy_Lap'),
    'gentler star thresholds': DEFWIRE.replace('~600~800~', '~999~1000~'),
  };
  const edited = Object.keys(tweaks).filter(k => D.decode(tweaks[k]) !== null);
  chk('editing a shared mission by hand invalidates the proof bound to it', edited.length === 0,
    edited.length ? 'ACCEPTED: ' + edited.join(' | ') : Object.keys(tweaks).length + ' hand edits, all dropped');

  /* accept() is the gate that survives the URL: it re-flies the proof. */
  const L = D.accept(DEFWIRE);
  chk('accept() re-flies the proof and hands back a compiled, verified mission',
    !!L && L.mu === P.MU_E && L.ref === SOLVED.dv && !!L.proof,
    L ? 'ref ' + L.ref + ' m/s, n=' + L.n : 'refused');
  /* P6: EARTH_CENTRAL now carries atmosphere constants and accelAt keys drag off L.drag —
     a designed mission's drag must be OFF, explicitly, or every already-shared ?level=
     proof over a low start orbit stops re-flying the day someone "helpfully" turns it on. */
  chk('a designed mission\'s drag is off — DSGN.build sets it so, explicitly (P6)',
    !!L && L.drag === undefined && Object.prototype.hasOwnProperty.call(L, 'drag'));
  chk('...and the reference cost it reports is measured, not carried in the link',
    !DEFWIRE.includes(String(SOLVED.dv)) || L.ref === SOLVED.dv);

  /* A proof that parses but does not complete the mission must not get through. */
  const lame = { n: SOLVED.rec.n, tEnd: 20, segs: [{ t0: 0, t1: 1, lock: 'pro', fine: false, att: [] }] };
  const lameWire = D.encode(DEF, lame);
  chk('a well-formed proof that does not complete the mission is refused on arrival',
    D.decode(lameWire) !== null && D.accept(lameWire) === null,
    'the run parses, the flight does not win');
  /* And a proof belonging to a DIFFERENT designed mission. */
  const other = D.norm({ name: 'Other', alt0: 300, dv: 1200, s3: 600, s2: 800,
    goals: [{ k: 'ap', a: 1500 }, { k: 'ecc', a: 0.02 }] });
  const otherRes = D.solve(D.build(other));
  chk('a proof flown for another mission does not transfer',
    otherRes.ok && D.decode(D.head(DEF) + '~' + P.RUNC.encode(otherRes.rec)) === null);
}

/* ================================================================ */
console.log('\n--- 6. ?level= carries content, and content is the most tempting thing to persist ---');
{
  const P = boot('?level=' + DEFWIRE);
  chk('the link opens the mission it carries, on its briefing',
    P.G.mode === 'brief' && !!P.G.pendingLevel && P.G.pendingLevel.sandbox === true,
    P.G.pendingLevel ? P.G.pendingLevel.name : 'nowhere');
  chk('...naming the reference cost before the player commits',
    P.getEl('bfTip').textContent.includes(String(P.G.pendingLevel.ref)),
    P.getEl('bfTip').textContent.slice(0, 90));
  const save = JSON.parse(P.store['orbit-academy-v1'] || '{}');
  chk('following it grants nothing at all — no star, no unlock, no completion, no sandbox score',
    (save.unlocked || 1) === 1 && !Object.keys(save.stars || {}).length &&
    !Object.keys(save.done || {}).length && !Object.keys(save.runs || {}).length &&
    !Object.keys(save.sandbox || {}).length,
    JSON.stringify({ unlocked: save.unlocked, stars: save.stars, sandbox: save.sandbox }));
  chk('the mission it carries also lands in the editor, so a student can take it apart',
    JSON.stringify(P.WORK.spec) === JSON.stringify(DEF) && !!P.WORK.solved && P.WORK.solved.ok);
  P.startLevel(P.G.pendingLevel);
  chk('flying it races the reference pilot that proved it',
    !!P.G.rival && P.G.rival.tag === P.STR.wsRefTag);
}
{
  const G1 = boot('?level=' + DEFWIRE + '&go=1');
  chk('&go=1 skips the briefing, as it does for a mission', G1.G.mode === 'run' && !!G1.G.S);
}
{
  /* Garbage in gives the title screen, not a half-built level. */
  const cases = { 'nonsense': 'wat', 'a run in the level slot': 'r1~2~10~0*1*p*0',
    'a truncated level': 'd1~Low_Lap~300', 'an empty value': '' };
  const leaks = [];
  for (const k in cases) {
    const Q = boot('?level=' + cases[k]);
    if (!(Q.ROUTE.deep === false && Q.G.mode === 'title' && Q.G.demo === true)) leaks.push(k);
  }
  chk('a malformed level is dropped and the title screen appears, exactly as ?mission=99 does',
    leaks.length === 0, leaks.join(', '));
}
{
  /* ?run= + ?level=, pinned. A run names a level by NUMBER, and a designed mission's number
     is a hash in the sandbox range that belongs to no LEVELS entry — so a run naming it is
     dropped by the rule test-replay.js §5 already pins, and a designed mission's rival is
     always its own reference pilot. */
  const P = boot('?level=' + DEFWIRE + '&run=' + P0.RUNC.encode(SOLVED.rec) + '&go=1');
  chk('?run= alongside ?level= does not displace the mission\'s own reference pilot',
    !!P.G.challenge && P.G.challenge.ref === true && P.G.rival.tag === P.STR.wsRefTag,
    P.G.rival ? P.G.rival.tag : 'no rival');
  const Q = boot('?run=' + P0.RUNC.encode(SOLVED.rec));
  chk('...and a run naming a sandbox number on its own installs nothing, because no level ' +
    'in the campaign has that number', Q.G.challenge === null && Q.ROUTE.deep === false);
}
{
  /* The link the UI hands out has to be one ROUTE understands. */
  const P = boot('');
  P.WORK.open('title');
  const links = [];
  P.SHARE.copy = t => links.push(t);
  chk('🔗 LINK is dead before anything has been verified', P.getEl('dsLinkBtn').disabled === true);
  click(P, 'dsLinkBtn');
  chk('...and pressing it anyway copies nothing', links.length === 0);
  click(P, 'dsVerifyBtn');
  chk('VERIFY flies the mission and opens the link', P.getEl('dsLinkBtn').disabled === false &&
    P.getEl('dsVerdict').classList.contains('ok'), P.getEl('dsVerdict').textContent.slice(0, 80));
  click(P, 'dsLinkBtn');
  chk('the workshop hands out a ?level= URL', links.length === 1 && /\?level=d1~/.test(links[0]),
    links[0] ? links[0].slice(0, 60) + '…' : 'nothing');
  const R = boot(links[0].slice(links[0].indexOf('?')));
  chk('...and following it opens the very mission that was designed',
    !!R.G.pendingLevel && R.G.pendingLevel.n === P.DSGN.nOf(P.WORK.clean) &&
    JSON.stringify(R.WORK.spec) === JSON.stringify(P.WORK.clean));
}

/* ================================================================ */
console.log('\n--- 7. the editor: the publish gate is a state of the screen, not a promise ---');
{
  const P = boot('');
  P.WORK.open('title');
  chk('the workshop is a screen in the one screen funnel',
    P.UI.SCREENS.includes('designScreen') && !P.getEl('designScreen').classList.contains('hidden') &&
    P.G.mode === 'design');
  chk('...so anything else opening closes it',
    (() => { P.UI.showScreen('levelScreen');
      return P.getEl('designScreen').classList.contains('hidden'); })());
  P.WORK.open('title');
  chk('opening it moves focus into it and makes the HUD behind it inert',
    P.focused() === P.getEl('dsFlyBtn') &&
    P.getEl('bottomBar').getAttribute('inert') === '' && P.getEl('space').getAttribute('inert') === '');
  chk('the form is built from the model, one row per field plus one per goal',
    P.getEl('dsForm').children.length === P.WORK.FIELDS.length + P.WORK.spec.goals.length,
    P.getEl('dsForm').children.length + ' rows');
  chk('every field carries a name a screen reader can use',
    P.getEl('dsForm').children.every(r => r.children.some(c =>
      (c.tagName === 'INPUT' || c.tagName === 'SELECT') && !!c.getAttribute('aria-label'))));

  click(P, 'dsVerifyBtn');
  chk('a verified mission opens 🔗 LINK', P.WORK.solved.ok && P.getEl('dsLinkBtn').disabled === false);
  /* THE GATE. Any edit throws the verification away — a link must never carry a proof of a
     mission other than the one on screen. */
  P.WORK.set('alt0', '520');
  chk('editing ANY field kills the verification and closes the link again',
    P.WORK.solved === null && P.getEl('dsLinkBtn').disabled === true &&
    P.getEl('dsVerdict').textContent === P.STR.wsDraft);
  chk('TEST FLY stays open, though — an author must be able to fly a draft',
    P.getEl('dsFlyBtn').disabled === false);

  /* An illegal spec marks its own row, lists its problems, and closes both buttons. */
  P.WORK.set('dv', '0');
  chk('an illegal value marks the row it is in, in words as well as colour',
    P.WORK.rows.dv.classList.contains('bad') &&
    /\.dsRow\.bad::before\{content:"✕/.test(css));
  chk('...lists the problem where the author can read it',
    P.getEl('dsProblems').children.length === P.WORK.problems.length &&
    P.getEl('dsProblems').children.length > 0 &&
    P.getEl('dsProblems').children[0].textContent.length > 12,
    P.getEl('dsProblems').children[0].textContent);
  chk('...and closes VERIFY, TEST FLY and 🔗 LINK together',
    P.getEl('dsVerifyBtn').disabled === true && P.getEl('dsFlyBtn').disabled === true &&
    P.getEl('dsLinkBtn').disabled === true);
  click(P, 'dsResetBtn');
  chk('RESET returns to a mission that is legal again',
    P.WORK.problems.length === 0 && P.getEl('dsFlyBtn').disabled === false);

  /* Goals: added, retyped, removed — all through the model. */
  const before = P.WORK.spec.goals.length;
  click(P, 'dsAddBtn');
  chk('a goal can be added, and the form grows a row for it',
    P.WORK.spec.goals.length === before + 1 &&
    P.getEl('dsForm').children.length === P.WORK.FIELDS.length + before + 1);
  P.WORK.setGoal(before, 'k', 'band');
  chk('retyping a goal re-defaults its values into the new shape\'s own range',
    P.WORK.spec.goals[before].k === 'band' &&
    P.WORK.spec.goals[before].a === P.DSGN.KINDS.band.def &&
    P.WORK.spec.goals[before].b === P.DSGN.KINDS.band.def2);
  while (P.WORK.spec.goals.length < P.DSGN.MAX_GOALS) click(P, 'dsAddBtn');
  chk('the goal count is capped by the language, and the button says so',
    P.getEl('dsAddBtn').disabled === true && P.WORK.spec.goals.length === P.DSGN.MAX_GOALS);
  P.WORK.delGoal(P.WORK.spec.goals.length - 1);
  chk('...and removing one opens it again', P.getEl('dsAddBtn').disabled === false);

  /* A mission the solver refuses says so, in words, and stays unpublishable. */
  const Q = boot('');
  Q.WORK.open('title');
  Q.WORK.set('dv', '60'); Q.WORK.set('s3', '30'); Q.WORK.set('s2', '50');
  click(Q, 'dsVerifyBtn');
  chk('a mission no reference pilot completes is refused on screen, in words as well as colour',
    Q.WORK.solved.ok === false && Q.getEl('dsVerdict').classList.contains('no') &&
    Q.getEl('dsVerdict').textContent.startsWith('✕ NOT FLYABLE'),
    Q.getEl('dsVerdict').textContent.slice(0, 100));
  chk('...and 🔗 LINK stays dead', Q.getEl('dsLinkBtn').disabled === true);
  chk('the verdict is spoken, not only drawn', Q.getEl('telLive').textContent.startsWith('✕ NOT FLYABLE'));

  /* Every state the workshop styles with colour alone is registered — the register is what
     stops "the bad field is red" from being the whole signal. */
  for (const key of ['design.bad', 'design.ok', 'design.no']) {
    const s = P.SIGNALS.find(g => g.key === key);
    chk('SIGNALS claims ' + key + ' and names its non-colour cue',
      !!s && !!s.cue && s.sels.every(x => css.includes(x)), s ? s.cue : 'missing');
  }
  chk('the workshop is reachable from the title screen and from the mission grid',
    /id="designBtn"[^>]*>🛠 WORKSHOP</.test(domHtml) && /id="designBtn2"[^>]*>🛠 WORKSHOP</.test(domHtml));
  chk('its fields clear the 44px floor on a coarse pointer',
    /\.dsRow input,\.dsRow select\{min-height:44px\}/.test(css.slice(css.indexOf('(pointer:coarse)'))));
  chk('the workshop\'s prose lives in STR, not written at the point of use',
    Object.keys(P.STR).filter(k => /^ws/.test(k)).length >= 20 &&
    P.STR.wsVerdictOk.includes('{dv}') && P.STR.wsVerdictNo.includes('{n}'));
}

/* ================================================================ */
console.log('\n--- 8. a designed mission on a phone: its own rows reach the strip (Payoff §P5) ---');
/* The addendum's explicit requirement: a designed level's custom hud() rows flow through the
   same strip/table path test-mobile.js §2 pins. Asserted the same way — the VALUES, not the
   CSS, and they have to move when the sim does. */
{
  const P = boot('?level=' + DEFWIRE + '&go=1', { w: 390, h: 730 });
  chk('the phone layout is in force', P.narrowView() === true);
  P.frames(16);                     // the HUD ticks at 8 Hz, so give it more than one tick
  const L = P.G.L;
  const own = L.hud(P.G.S, L).map(r => r[0]);
  chk('a designed mission defines its own telemetry rows', own.length === DEF.goals.length + 1,
    own.join(' · '));
  const cells = P.getEl('telStrip').children.filter(c => !c.classList.contains('tmore'));
  const strip = {}; cells.forEach(c => { strip[c.children[0].textContent] = c.children[1]; });
  const table = P.getEl('telTable').innerHTML;
  const missing = own.filter(k => !(k in strip));
  chk('every row it defines is on the strip', missing.length === 0,
    Object.keys(strip).join(' · '));
  const wrong = own.filter(k => {
    const v = strip[k].textContent;
    return !table.includes('<td>' + k + '</td><td>' + v + '</td>') &&
      !table.includes('>' + k + '</td><td>' + v + '</td>'); });
  chk('...with the same text the desktop table holds — one writer, no second update path',
    wrong.length === 0, wrong.join(', '));
  chk('ALT / AP / PE are still there beside them',
    ['ALT', 'AP', 'PE'].every(k => k in strip), Object.keys(strip).join(' · '));

  const was = own.map(k => strip[k].textContent);
  for (let i = 0; i < 12; i++) { P.INPUT.thrust = true; P.setLock('pro'); P.step(0.06); }
  P.INPUT.thrust = false;
  P.frames(20);
  const now = own.map(k => strip[k].textContent);
  chk('...and they move when the sim does, so the strip is live rather than a snapshot',
    now.some((v, i) => v !== was[i]),
    own.map((k, i) => k + ' ' + was[i] + ' -> ' + now[i]).join(' | '));
  chk('the REF PILOT row states the bar the mission was proved against',
    strip['REF PILOT'].textContent === P.G.L.ref.toLocaleString('en-US') + ' m/s',
    strip['REF PILOT'].textContent);
}

console.log(ok ? '\nDESIGNER: ALL PASS' : '\nDESIGNER: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
