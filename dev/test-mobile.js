#!/usr/bin/env node
/* Headless test for HANDS (slice 2 of PLAN-reach.md) — mobile & touch parity.
 *
 * The thing this slice exists to stop is a readout going missing on a phone. So the suite
 * ASSERTS THE VALUES, NOT THE CSS: it boots the whole page in a stub DOM at a phone width and
 * requires that every row a level defines for itself is reachable in the DOM with the same
 * text the desktop table is showing — and that those values move when the sim does. A strip
 * that rendered empty cells, or froze on its first frame, or dropped the level's custom rows
 * and kept only the stock six, fails here. Checking for a class name would pass on all three.
 *
 * The stub has no stylesheet, so it cannot evaluate a media query — which is the point. The
 * layout switch is a JS decision (narrowView() / UI.layoutHud()) precisely because
 * UI.showHud() writes an inline display that beats any @media rule; §1 pins that. The purely
 * visual half — 44 px targets, where the panels actually land — is not assertable here and
 * was measured in a real browser at 390x730; see PLAN-STATUS-reach.md §2.
 *
 * Usage: node test-mobile.js  ->  MOBILE: ALL PASS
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
/* Same element stub the other suites use, plus two things this slice needs: it REMEMBERS
   listeners (so the two-finger gesture can be driven for real in §6 rather than by poking at
   G.S.att), and it records scrollIntoView calls (debt R3). offsetHeight stays undefined —
   there is no layout here, and UI.fitHud() is written to be inert when it cannot measure. */
function elStub(id) {
  return { id, style: {}, dataset: {}, children: [], textContent: '', value: '', disabled: false, onclick: null,
    _on: {}, _scrolled: 0,
    _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { k._parent = this; this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {},
    /* Enough of closest() for the delegated handlers this slice adds — the strip's ▾ chip and
       Explain Mode's [data-explain] hit test both walk up from e.target. */
    closest(sel) { let e = this;
      while (e) {
        if (sel[0] === '.' ? e.classList.contains(sel.slice(1))
          : sel[0] === '#' ? e.id === sel.slice(1)
          : sel === '[data-explain]' ? !!(e.dataset && e.dataset.explain) : false) return e;
        e = e._parent;
      }
      return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    scrollIntoView() { this._scrolled++; },
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 730 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}

const htmlPath = path.join(__dirname, '..', 'orbit-academy.html');
const html = fs.readFileSync(htmlPath, 'utf8');
/* Rules only — the comments in this stylesheet quote the rules they replaced, and an
   assertion about what the game ships must not be satisfiable by prose about it. */
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__M={G,LEVELS,SAVE,UI,EXP,JOURNEY,ROUTE,startLevel,doExpose,warpVal,warpLadderMax,' +
  'narrowView,coarsePointer,NARROW_W,STRIP_CORE,stripRowsFor,HINTS,setLock,elements,dominant,relTo,GLASS,MIRROR,forTouch,WELL,HOLE,WAND,'
  + 'fmtKm,hyp,rk4,adaptDt,R_E,SAVE};\n';

/* `w`/`h` are the viewport the page boots into — the harnesses have always stubbed
   innerWidth/innerHeight, so a narrow boot costs nothing. */
function boot(url, w, h, seed, coarse) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const u = String(url || '');
  const hashAt = u.indexOf('#');
  const docEl = elStub('html');
  docEl.style.setProperty = function (k, v) { (this._vars = this._vars || {})[k] = v; };
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {},
    body: elStub('body'), documentElement: docEl };
  const raf = { cb: null };
  const win = { innerWidth: w, innerHeight: h, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    // default boot has NO matchMedia: coarsePointer() must degrade to false rather than
    // throw (asserted below). Pass coarse=true to boot as a touch device.
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  if (coarse) win.matchMedia = q => ({ matches: /pointer:\s*coarse/.test(q), media: q });
  const timers = [];
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search: hashAt < 0 ? u : u.slice(0, hashAt), hash: hashAt < 0 ? '' : u.slice(hashAt),
      href: 'http://x/orbit-academy.html' + u },
    URLSearchParams, console,
    /* Record-only, exactly as inert as the old `() => 0` unless a test drains it on
       purpose — nothing fires by itself, so every pre-existing assertion is unmoved.
       `drainTimers` below is what lets the onboarding queue be checked deterministically. */
    setTimeout: (fn, ms) => { timers.push({ fn, at: (timers.clock || 0) + (ms || 0) }); return timers.length; },
    clearTimeout() {},
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  const fire = (id, type, ev) => { const l = (els[id] && els[id]._on[type]) || [];
    l.forEach(fn => fn(ev)); return l.length; };
  /* Advance the fake clock and run every timer due by then, newest scheduling included —
     the onboarding queue reschedules itself, so this loops until nothing more is due. */
  const drainTimers = ms => { timers.clock = (timers.clock || 0) + ms;
    for (let guard = 0; guard < 100; guard++) {
      const due = timers.filter(t => !t.done && t.at <= timers.clock);
      if (!due.length) return; due.forEach(t => { t.done = true; t.fn(); }); } };
  return { ...sb.__M, els, store, docEl, frames, fire, win, drainTimers,
    getEl: id => doc.getElementById(id) };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
const PHONE = [390, 730], DESK = [1440, 900];
/* The strip as the DOM actually holds it: [label, value] per cell, chevron excluded. */
function stripPairs(P) {
  return P.getEl('telStrip').children
    .filter(c => !c.classList.contains('tmore'))
    .map(c => [c.children[0] && c.children[0].textContent, c.children[1] && c.children[1].textContent]);
}
function tablePairs(P) {
  const m = [...P.getEl('telTable').innerHTML.matchAll(/<td[^>]*>([^<]*)<\/td><td>([^<]*)<\/td>/g)];
  return m.map(x => [x[1], x[2]]);
}
const val = (pairs, k) => { const r = pairs.find(p => p[0] === k); return r ? r[1] : null; };

/* ---------------------------------------------------------------- */
console.log('--- 1. the breakpoint, and who owns the layout switch ---');
{
  const P = boot('?mission=5&go=1', ...PHONE);
  chk('narrowView() is true at a phone width', P.narrowView() === true);
  chk('NARROW_W matches the CSS breakpoint the stylesheet actually uses',
    P.NARROW_W === 760 && new RegExp('@media \\(max-width:' + P.NARROW_W + 'px\\)').test(css),
    'NARROW_W=' + P.NARROW_W);
  /* The gotcha this slice was warned about, pinned: showHud() writes an inline display, an
     inline style beats a media query, so the old @media{#telemetry{display:none}} never won.
     Whatever hides the panel has to be the JS, and it has to survive the showHud path. */
  chk('after showHud(true) at phone width the strip is up and the panel is not',
    P.getEl('telStrip').style.display === 'flex' && P.getEl('telemetry').style.display === 'none');
  chk('the dead rule is gone — nothing hides #telemetry by media query any more',
    !/#telemetry\s*\{\s*display:\s*none\s*\}/.test(css));
  P.UI.showHud(false);
  chk('leaving the HUD takes the strip with it', P.getEl('telStrip').style.display === 'none');
  P.UI.showHud(true);
  chk('…and coming back brings it up again, still without the panel',
    P.getEl('telStrip').style.display === 'flex' && P.getEl('telemetry').style.display === 'none');
}
{
  const P = boot('?mission=5&go=1', 761, 900);
  chk('one pixel above the breakpoint is still the desktop layout',
    P.narrowView() === false && P.getEl('telemetry').style.display === 'block'
      && P.getEl('telStrip').style.display === 'none');
}
{
  const P = boot('?mission=5&go=1', 760, 900);
  chk('the breakpoint itself is narrow (<=, matching max-width)', P.narrowView() === true);
}
{
  const P = boot('?mission=5&go=1', ...PHONE);
  chk('coarsePointer() is false, not a throw, where matchMedia does not exist',
    P.coarsePointer() === false);
  chk('UI.fitHud() is inert rather than fatal with nothing to measure',
    (() => { try { P.UI.fitHud(); return true; } catch (e) { return false; } })());
}

/* ---------------------------------------------------------------- */
console.log('\n--- 2. the strip carries the level’s own rows, with real values in them ---');
{
  const P = boot('?mission=17&go=1', ...PHONE);          // The Invisible Planet
  const L = P.G.L;
  P.UI.updateHud();
  const s = stripPairs(P), t = tablePairs(P);
  chk('the level under test is the survey level, and it defines its own rows',
    L.n === 17 && L.survey === true && typeof L.hud === 'function');
  const own = L.hud(P.G.S, L).map(r => r[0]);
  chk('every row the level defines is on the strip', own.every(k => val(s, k) !== null),
    own.join(',') + ' -> ' + s.map(p => p[0]).join(','));
  chk('…and so are the standard rows this level asks for',
    P.stripRowsFor(L).every(k => val(s, k) !== null), P.stripRowsFor(L).join(','));
  /* The assertion that a blank strip could not survive. */
  chk('no cell is empty', s.length > 0 && s.every(p => p[0] && p[1] && String(p[1]).trim() !== ''),
    s.length + ' cells');
  chk('RESIDUAL reads a real number, not a placeholder', /\d/.test(val(s, 'RESIDUAL')), val(s, 'RESIDUAL'));
  chk('SIGHT reads a real bearing', /^\d+°$/.test(val(s, 'SIGHT')), val(s, 'SIGHT'));
  chk('TUG reads the coaching state the level computes', /building|ABEAM|AHEAD|BACK/.test(val(s, 'TUG')),
    val(s, 'TUG'));
  chk('the six stock rows are NOT all crammed into the strip — it is a summary',
    val(s, 'ECC') === null && val(s, 'PERIOD') === null && val(t, 'ECC') !== null);

  /* Live, not a first-frame snapshot: fly the survey and the strip must move with it. */
  P.frames(2); P.doExpose();                              // stage 1: START THE SURVEY
  const before = val(stripPairs(P), 'RESIDUAL');
  P.G.warpIdx = P.warpLadderMax(L);
  chk('this level reaches the 25,000,000x rung, so the drift is reachable in a test',
    P.warpVal() === 25000000);
  let guard = 0;
  while (guard < 40000 && !/[1-9]/.test(val(stripPairs(P), 'RESIDUAL'))) { P.frames(20); guard += 20; }
  const after = val(stripPairs(P), 'RESIDUAL');
  chk('the strip tracks the sim — RESIDUAL climbs off zero as the survey runs',
    before !== after && /[1-9]/.test(after), before + ' -> ' + after + ' after ' + guard + ' frames');
  chk('and the strip still agrees with the table it was built from, row for row',
    stripPairs(P).every(p => val(tablePairs(P), p[0]) === p[1]));
}

/* ---------------------------------------------------------------- */
console.log('\n--- 3. one writer: no level can show a phone something the desktop is not ---');
{
  const P = boot('?mission=5&go=1', ...PHONE);
  const withHud = P.LEVELS.filter(l => typeof l.hud === 'function');
  chk('there are levels with custom rows to sweep', withHud.length >= 8, withHud.length + ' of ' + P.LEVELS.length);
  const bad = [];
  for (const L of withHud) {
    P.startLevel(L); P.UI.updateHud();
    const s = stripPairs(P), t = tablePairs(P);
    for (const [k] of L.hud(P.G.S, L)) {
      const sv = val(s, k), tv = val(t, k);
      if (sv === null) bad.push('L' + L.n + ' ' + k + ' missing from the strip');
      else if (sv !== tv) bad.push('L' + L.n + ' ' + k + ' strip=' + sv + ' table=' + tv);
      else if (String(sv).trim() === '') bad.push('L' + L.n + ' ' + k + ' blank');
    }
    for (const k of P.stripRowsFor(L)) if (val(s, k) !== val(t, k)) bad.push('L' + L.n + ' ' + k + ' disagrees');
  }
  chk('every custom row of every level reaches the strip with the table’s own text',
    bad.length === 0, bad.length ? bad.slice(0, 4).join(' | ') : withHud.map(l => 'L' + l.n).join(' '));
  /* Order matters for reading: the level's rows come after the stock ones, as on the desktop. */
  P.startLevel(P.LEVELS.find(l => l.n === 17)); P.UI.updateHud();
  chk('the level’s own rows sit after ALT/AP/PE, in the level’s order',
    stripPairs(P).map(p => p[0]).join(',') === 'ALT,AP,PE,RESIDUAL,TUG,SIGHT');
}
{
  /* Changing level must rebuild, not leave the previous level's rows on screen. */
  const P = boot('?mission=17&go=1', ...PHONE);
  P.UI.updateHud();
  chk('L17 shows six cells', stripPairs(P).length === 6);
  P.startLevel(P.LEVELS.find(l => l.n === 5)); P.UI.updateHud();
  chk('switching to a level with no custom rows drops them again',
    stripPairs(P).map(p => p[0]).join(',') === 'ALT,AP,PE');
}

/* ---------------------------------------------------------------- */
console.log('\n--- 4. tap to expand ---');
{
  const P = boot('?mission=17&go=1', ...PHONE);
  P.UI.updateHud();
  const more = P.getEl('telStrip').children.find(c => c.classList.contains('tmore'));
  chk('the strip carries a visible affordance, not a secret tap target',
    !!more && /ALL/.test(more.textContent), more && more.textContent);
  chk('the full table starts closed', P.UI.telOpen === false && P.getEl('telemetry').style.display === 'none');
  chk('the click handler is bound to the strip', P.fire('telStrip', 'click', { target: more }) > 0);
  chk('tapping it opens the full table over the strip',
    P.UI.telOpen === true && P.getEl('telemetry').style.display === 'block');
  chk('…and the expanded table is the whole set, not the summary',
    tablePairs(P).length === 9 && val(tablePairs(P), 'PERIOD') !== null);
  chk('the chevron says how to close it', /LESS/.test(more.textContent), more.textContent);
  P.fire('telStrip', 'click', { target: more });
  chk('tapping again closes it', P.UI.telOpen === false && P.getEl('telemetry').style.display === 'none');
  /* A tap on a readout must not toggle the sheet — those cells belong to Explain Mode. */
  const cell = P.getEl('telStrip').children[0];
  P.fire('telStrip', 'click', { target: cell });
  chk('a tap on a readout does not toggle the sheet', P.UI.telOpen === false);
  P.fire('telStrip', 'click', { target: more });
  P.startLevel(P.LEVELS.find(l => l.n === 5)); P.UI.updateHud();
  chk('every level opens compact, whatever the last one was left as',
    P.UI.telOpen === false && P.getEl('telemetry').style.display === 'none');
}

/* ---------------------------------------------------------------- */
console.log('\n--- 5. Explain Mode reaches the strip ---');
{
  const P = boot('?mission=17&go=1', ...PHONE);
  P.UI.updateHud();
  const cells = P.getEl('telStrip').children.filter(c => !c.classList.contains('tmore'));
  const keyed = cells.map(c => [c.children[0].textContent, c.children[0].dataset.explain]);
  chk('the strip’s labels carry the same data-explain keys the table’s do',
    keyed.every(([lab, k]) => !!k) && keyed.find(x => x[0] === 'RESIDUAL')[1] === 'residual',
    keyed.map(x => x[0] + '=' + x[1]).join(' '));
  chk('every key resolves to a real registry entry with a Field Guide anchor',
    keyed.every(([, k]) => {
      const m = new RegExp("\\b" + k + ":\\s*\\{[^}]*anchor:").test(src); return m; }),
    keyed.map(x => x[1]).join(','));
}

/* ---------------------------------------------------------------- */
console.log('\n--- 6. two-finger rotate ---');
{
  const P = boot('?mission=5&go=1', ...PHONE);
  const S = P.G.S;
  const cx = 195, cy = 365, r = 80;
  /* Two fingers opposite each other; `deg` is the angle of the line between them, measured
     the way atan2 measures it on screen (y down). */
  const at = deg => { const a = deg * Math.PI / 180;
    return [{ clientX: cx - Math.cos(a) * r, clientY: cy - Math.sin(a) * r },
            { clientX: cx + Math.cos(a) * r, clientY: cy + Math.sin(a) * r }]; };
  const ev = pts => ({ touches: pts });
  chk('the canvas has touch listeners bound', (P.els.space._on.touchstart || []).length > 0);

  P.setLock('pro');
  const att0 = S.att, rot0 = S.flags.rot || 0;
  P.fire('space', 'touchstart', ev(at(0)));
  for (let d = -2; d >= -40; d -= 2) P.fire('space', 'touchmove', ev(at(d)));
  P.fire('space', 'touchend', ev([]));
  const dCCW = (S.att - att0) * 180 / Math.PI;
  /* 40 deg of twist, less the ~5 deg deadzone that keeps a straight pinch from nudging it. */
  chk('twisting counter-clockwise turns the ship counter-clockwise, like ⟲ / A',
    dCCW > 30 && dCCW < 40, dCCW.toFixed(1) + '° for a 40° twist');
  chk('the gesture clears the attitude lock, exactly as the keyboard path does', S.lock === null);
  chk('…and banks the rotation the tutorial objectives read',
    Math.abs((S.flags.rot - rot0) * 180 / Math.PI - Math.abs(dCCW)) < 0.01);

  const attMid = S.att;
  P.fire('space', 'touchstart', ev(at(0)));
  for (let d = 2; d <= 40; d += 2) P.fire('space', 'touchmove', ev(at(d)));
  P.fire('space', 'touchend', ev([]));
  const dCW = (S.att - attMid) * 180 / Math.PI;
  chk('twisting the other way turns it the other way, by the same amount',
    Math.abs(dCW + dCCW) < 0.01, dCW.toFixed(1) + '°');

  /* A pinch is not a twist. Crucially the fingers must WANDER while they spread — a pinch
     held at a mathematically constant angle would pass even with no deadzone at all, which
     is not a test of anything. This one drifts 3°, under the ~5° threshold, so it is the
     deadzone and nothing else that keeps the attitude still. */
  const attB = S.att, zoomB = P.G.cam.zoom;
  const spread = (s, deg) => { const a = deg * Math.PI / 180;
    return [{ clientX: cx - Math.cos(a) * s, clientY: cy - Math.sin(a) * s },
            { clientX: cx + Math.cos(a) * s, clientY: cy + Math.sin(a) * s }]; };
  P.fire('space', 'touchstart', ev(spread(60, 0)));
  for (let i = 1; i <= 12; i++) P.fire('space', 'touchmove', ev(spread(60 + i * 7, i * 0.25)));
  P.fire('space', 'touchend', ev([]));
  chk('a pinch whose fingers drift 3° leaves the attitude untouched — the deadzone holds',
    S.att === attB, ((S.att - attB) * 180 / Math.PI).toFixed(3) + '° of leak');
  chk('…but it does still zoom', P.G.cam.zoom !== zoomB, zoomB.toExponential(2) + ' -> ' + P.G.cam.zoom.toExponential(2));
  /* And the threshold is a threshold, not a mute: just past it, the ship turns. */
  const attC = S.att;
  P.fire('space', 'touchstart', ev(at(0)));
  for (let d = 1; d <= 9; d++) P.fire('space', 'touchmove', ev(at(-d)));
  P.fire('space', 'touchend', ev([]));
  chk('a 9° twist is past the deadzone and does turn the ship',
    (S.att - attC) > 0.001, ((S.att - attC) * 180 / Math.PI).toFixed(2) + '°');

  /* Two fingers must not also pan: finger one's pointerdown had already armed a drag. */
  const panB = [P.G.cam.panX, P.G.cam.panY];
  P.fire('space', 'pointerdown', { clientX: 100, clientY: 100 });
  P.fire('space', 'touchstart', ev(at(0)));
  P.fire('space', 'pointermove', { clientX: 180, clientY: 220 });
  chk('a second finger cancels the pan the first one started',
    P.G.cam.panX === panB[0] && P.G.cam.panY === panB[1]);
  P.fire('space', 'touchend', ev([]));
  P.fire('space', 'pointerdown', { clientX: 100, clientY: 100 });
  P.fire('space', 'pointermove', { clientX: 180, clientY: 220 });
  chk('…and one finger pans again once the other lifts',
    P.G.cam.panX === panB[0] + 80 && P.G.cam.panY === panB[1] + 120);
}
{
  /* The gesture is a flight control; it must not reach into a demo or a finished level. */
  const P = boot('', ...PHONE);
  const att0 = P.G.S ? P.G.S.att : null;
  const at = deg => { const a = deg * Math.PI / 180;
    return [{ clientX: 195 - Math.cos(a) * 80, clientY: 365 - Math.sin(a) * 80 },
            { clientX: 195 + Math.cos(a) * 80, clientY: 365 + Math.sin(a) * 80 }]; };
  P.fire('space', 'touchstart', { touches: at(0) });
  for (let d = -2; d >= -40; d -= 2) P.fire('space', 'touchmove', { touches: at(d) });
  chk('twisting during the title-screen demo turns nothing',
    P.G.demo === true && (P.G.S === null || P.G.S.att === att0));
}

/* ---------------------------------------------------------------- */
console.log('\n--- 7. the desktop is exactly as it was ---');
{
  const P = boot('?mission=17&go=1', ...DESK);
  P.UI.updateHud();
  chk('the side panel is up and the strip was never even built',
    P.getEl('telemetry').style.display === 'block' && P.getEl('telStrip').style.display === 'none'
      && P.getEl('telStrip').children.length === 0);
  chk('the full nine-row table is what a desktop shows, unchanged',
    tablePairs(P).length === 9 && val(tablePairs(P), 'RESIDUAL') !== null);
  chk('no per-frame strip work happens off a phone', P.UI.stripKey === '');
  P.frames(30);
  chk('thirty frames later it still has not been built', P.getEl('telStrip').children.length === 0);
}
{
  /* A phone that rotates, or a window dragged across the breakpoint, has to follow. */
  const P = boot('?mission=17&go=1', ...DESK);
  P.UI.updateHud();
  chk('starts wide, on the panel', P.getEl('telemetry').style.display === 'block'
    && P.getEl('telStrip').style.display === 'none');
  P.win.innerWidth = 390; P.UI.layoutHud(); P.UI.updateHud();
  chk('narrowing the viewport swaps the panel for a populated strip',
    P.getEl('telemetry').style.display === 'none' && P.getEl('telStrip').style.display === 'flex'
      && stripPairs(P).length === 6 && val(stripPairs(P), 'RESIDUAL') !== null,
    stripPairs(P).map(p => p[0]).join(','));
  P.win.innerWidth = 1440; P.UI.layoutHud(); P.UI.updateHud();
  chk('widening it again hands the panel back, with every row',
    P.getEl('telemetry').style.display === 'block' && P.getEl('telStrip').style.display === 'none'
      && tablePairs(P).length === 9);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 8. the stylesheet no longer deletes readouts at phone widths ---');
{
  // This stylesheet is heavily commented, and a malformed comment fails silently: CSS
  // recovery skips to the next block and DROPS the rule after it. That happened once, live —
  // a stray comment-close left mid-block killed the sticky lab nav, and the only symptom was
  // a nav that was not pinned, with nothing anywhere saying why.
  // Two guards, and it is worth being honest about what each is worth: the balance check
  // catches an unclosed comment but NOT prose stranded between two closed ones, which is the
  // case that actually bit. What protects against that is naming the rules this slice needs
  // and checking they survived — the assertions further down, and the sentence check here.
  const raw = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const bare = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  chk('every CSS comment is closed', !bare.includes('*/') && !bare.includes('/*'),
    bare.includes('*/') ? 'stray */ near: ' + bare.slice(Math.max(0, bare.indexOf('*/') - 60), bare.indexOf('*/') + 4).trim()
      : 'balanced');
  chk('every rule is closed', bare.split('{').length === bare.split('}').length,
    bare.split('{').length - 1 + ' open, ' + (bare.split('}').length - 1) + ' close');
  // And the case the balance check misses: prose stranded between two closed comments, which
  // a browser skips past — taking the following rule with it. No heuristic needed. Stripped
  // of comments this stylesheet contains not one of these English fragments (verified: all
  // zero), while any stranded sentence contains several. Selector length is NOT usable here —
  // the comma-extended groups in this file run past 200 characters legitimately.
  const english = [' the ', ' a ', ' is ', ' not ', '. ', "'s ", ' so ', ' it '];
  const found = english.filter(w => bare.includes(w));
  chk('no English prose escaped a comment into the rules themselves', found.length === 0,
    found.length ? 'found ' + JSON.stringify(found) + ' near: ' +
      bare.slice(Math.max(0, bare.indexOf(found[0]) - 50), bare.indexOf(found[0]) + 40).replace(/\s+/g, ' ').trim()
      : 'none of ' + english.length + ' prose markers present');
}
{
  const narrow = css.slice(css.indexOf('@media (max-width:760px)'));
  const block = narrow.slice(0, narrow.indexOf('\n  }') + 4);
  chk('the narrow block exists and is the one the game ships', block.length > 200 && /telStrip|telemetry/.test(css));
  const hides = [...block.matchAll(/([#.][\w\-#., >:()\[\]]*?)\{[^}]*display:\s*none[^}]*\}/g)].map(m => m[1].trim());
  /* A whitelist, not a loophole. The phone stylesheet used to DELETE readouts (#telemetry
     went entirely), which is the bug the Glass Diet existed to end. Each entry here must be
     either a keyboard hint or a LABEL/DUPLICATE whose data is still on the strip: the cannon
     pod's title is decoration, .cshift is a keyboard hint (there is no SHIFT key on glass, and
     the touch equivalent is shift-click), and #cannLast repeats the LAST row the level already
     puts on the strip. */
  const allowedHides = ['.kbtn small', '#cannonPod .ntitle,#cannLast,.cshift'];
  chk('nothing in it deletes a readout — every hide is a hint, a label or a duplicate',
    hides.every(h => allowedHides.includes(h)) && hides.length === allowedHides.length,
    hides.length ? hides.join(' | ') : '(none)');
  /* The three lab tables were the other half of the same bug. */
  for (const t of ['#wTable', '#hTable', '#nTable'])
    chk(t + ' is laid out, not hidden, at phone width',
      new RegExp('#wTable,#hTable,#nTable\\{display:flex').test(block.replace(/\s/g, '')) &&
      !new RegExp(t + '[^{]*\\{[^}]*display:\\s*none').test(block));
  chk('the Horizon lab, which had no narrow rules at all, now has them',
    /#wLesson,#hLesson,#nLesson\{/.test(block.replace(/\s+/g, '')) && /#wEnergy,#hSide,#nSide\{/.test(block.replace(/\s+/g, '')));
  /* Touch targets are geometry the stub cannot measure; the browser run did (all 15 bottom-bar
     controls >= 44x44 at 390px). What is assertable here is that the rule exists and is keyed
     off the pointer, so a mouse at any width never sees it. */
  chk('the 44px rule is keyed off (pointer:coarse) as well as width, and off nothing else',
    /@media \(max-width:760px\),\(pointer:coarse\)\{[\s\S]*?\.kbtn\{min-height:44px;min-width:44px\}/.test(css.replace(/\n\s*/g, '')));
  /* Named explicitly because a dropped comment took this exact rule out once, and the only
     symptom was a lab nav you had to scroll the lesson prose to reach. */
  chk('the lab nav is pinned to its card at phone width, so BACK / 🔗 LINK / NEXT stay reachable',
    /\.wnav\{position:sticky/.test(block.replace(/\s+/g, '')), 'in the narrow block');
}

/* ---------------------------------------------------------------- */
console.log('\n--- 9. debt R3: ?journey=3 really does scroll ---');
/* R3 asked for this to be confirmed or replaced. It was CONFIRMED in a real browser at
   390x730: the Journey card is scrollable there (scrollHeight 2895 vs clientHeight 626), and
   ?journey=3 left Act III's header 1px below the top of it. scrollIntoView() is kept.
   What is worth pinning headlessly is the assumption that call rests on — that
   jnyTimeline.children[act-1] IS the act. The timeline is built by innerHTML, so the stub has
   no children to index; assert on the markup instead, which is the thing that would change if
   someone wrapped the acts in a container and silently broke the indexing. */
{
  const PLAYED = { unlocked: 9, stars: { l1: 3, l2: 3 }, best: {}, muted: false, explain: false,
    kepler: false, journal: {}, hints: {}, done: {}, wellDone: true, holeDone: false,
    wanderDone: true, ehtSeen: false, epilogueSeen: false, holeMax: -1, acts: {} };
  const P = boot('?journey=3', ...PHONE, PLAYED);
  const tlHtml = P.getEl('jnyTimeline').innerHTML;
  chk('?journey=3 opens the Journey without throwing on a viewport that can scroll',
    P.G.mode === 'journey' && P.ROUTE.deep === true);
  const acts = (tlHtml.match(/<div class="jnyAct/g) || []).length;
  chk('the timeline emits exactly one top-level element per act, so children[act-1] is the act',
    acts === P.JOURNEY.ACTS.length && tlHtml.startsWith('<div class="jnyAct'),
    acts + ' act elements for ' + P.JOURNEY.ACTS.length + ' acts');
  chk('Act III is the third of them, in order',
    tlHtml.split('<div class="jnyAct')[3].indexOf('ACT III') >= 0);
  const P3 = boot('?journey=99', ...PHONE, PLAYED);
  chk('an out-of-range act still lands on the Journey rather than throwing',
    P3.G.mode === 'journey' && P3.ROUTE.deep === true);
  const P0 = boot('?journey', ...PHONE, PLAYED);
  chk('a bare ?journey is unaffected', P0.G.mode === 'journey' && P0.ROUTE.deep === true);
}

/* ---------------------------------------------------------------- */
console.log('\n--- 10. debt R2: chrome=min in a narrow viewport ---');
{
  const P = boot('?lab=horizon&lesson=4&chrome=min', ...PHONE);
  chk('embed mode still routes to the thing it names at phone width',
    P.ROUTE.min === true && P.ROUTE.deep === true && P.G.mode === 'hole');
  chk('the doors out are suppressed', P.docEl.classList.contains('chromeMin'));
  chk('and saving is untouched — a student in an iframe keeps the star',
    (() => { const raw = P.store['orbit-academy-v1']; return !!raw && JSON.parse(raw).holeMax >= 3; })(),
    P.store['orbit-academy-v1'] ? 'holeMax=' + JSON.parse(P.store['orbit-academy-v1']).holeMax : 'no save');
}

/* ---------------------------------------------------------------- */
console.log('\n--- 11. the glass diet (Payoff P4, debt R5): the pointer decides, never the width ---');
{
  /* Coarse pointer at phone width: the seven secondary controls live in the sheet. */
  const P = boot('?mission=5&go=1', ...PHONE, null, true);
  chk('a coarse pointer folds the seven secondary controls', P.GLASS.folded === true &&
    P.getEl('moreSheet').children.length === 7,
    P.getEl('moreSheet').children.map(c => c.id).join(','));
  chk('every folded control is still reachable — same nodes, same handlers',
    P.GLASS.FOLD.every(id => P.getEl('moreSheet').children.includes(P.getEl(id)) &&
      typeof P.getEl(id).onclick === 'function'));
  P.GLASS.toggle(true);
  chk('the sheet opens as a flex row and closes to none — GLASS is its one display writer',
    P.getEl('moreSheet').style.display === 'flex' &&
    (P.GLASS.toggle(false), P.getEl('moreSheet').style.display === 'none'));
  /* A NARROW window with a fine pointer folds nothing: R5's fix is keyed off the pointer,
     exactly as the 44 px rule is — a small desktop window is not a phone. */
  const N = boot('?mission=5&go=1', ...PHONE);
  chk('a narrow FINE-pointer window folds nothing — the pointer decides, not the width',
    N.GLASS.folded === false && N.getEl('moreSheet').children.length === 0);
  const D = boot('?mission=5&go=1', ...DESK);
  chk('the desktop bar is untouched', D.GLASS.folded === false &&
    D.getEl('moreSheet').children.length === 0);
  /* The sheet's own geometry keys off the measured bar, like everything since Hands. */
  chk('the sheet positions off --barH, not a guessed constant',
    /#moreSheet\{[^}]*bottom:calc\(var\(--barH/.test(css.replace(/\n\s*/g, '')));
  chk('the folded buttons keep the 44px floor — they are still .kbtn under the coarse rule',
    P.GLASS.FOLD.every(id => new RegExp('id="' + id + '"').test(html) &&
      new RegExp('class="kbtn[^"]*"[^>]*id="' + id + '"|id="' + id + '"[^>]*class="kbtn').test(html)));
}
{
  /* R6: canvas text clears the wrapped bar by the MEASURED height. UI.barClear() is the
     one gate — the measured bar at a narrow width, zero on a desktop and zero headlessly
     (fitHud is inert with no layout, so canvas offsets are unchanged in every stub). */
  const P = boot('?mission=5&go=1', ...PHONE);
  chk('barClear is zero where there is nothing measured (the stub, and any fresh boot)',
    P.UI.barClear() === 0);
  P.UI.fit = { stripH: 40, barH: 150, sideH: 0 };
  chk('…serves the measured bar height at a narrow width', P.UI.barClear() === 150);
  const D = boot('?mission=5&go=1', ...DESK);
  D.UI.fit = { stripH: 0, barH: 150, sideH: 0 };
  chk('…and zero on a desktop, where the committed layout stands', D.UI.barClear() === 0);
  const calls = (src.match(/UI\.barClear\(\)/g) || []).length;
  chk('the Horizon sim-note and the Wanderer captions read it (R6\'s three call sites)',
    calls >= 3, calls + ' call sites');
}

/* ---------------------------------------------------------------- */
console.log('\n--- 12. the first five minutes: a lesson can be followed on glass ---');
/* None of these could have been written from the desktop. Gravity 1 is read by ALT and VEL
   — how high the shot is and how fast — and on a phone VEL was not on the strip at all,
   while ALT was rounded to a whole kilometre it did not reach for ten seconds. Derived from
   the level, never quoted. */
{
  const P = boot('?basics=1&go=1', ...PHONE);
  const L = P.G.L;
  chk('the level under test is Gravity 1, and it is engine-less by design',
    L.n === -4 && L.dv === 0 && L.accel === 0);

  /* The regression guard is the OVERRIDE itself: a shipped lesson must actually be exercising
     stripRowsFor, or the mechanism is dead code and the bug can walk straight back in. */
  const subject = P.stripRowsFor(L);
  chk('this lesson names its own strip rows rather than taking the global default',
    L.strip !== undefined && subject.join(',') === 'ALT,VEL' &&
    subject.join(',') !== P.STRIP_CORE.join(','), subject.join(','));
  P.UI.updateHud();
  const s = stripPairs(P);
  chk('both numbers the lesson teaches are on the strip, unexpanded',
    subject.every(k => val(s, k) !== null), s.map(p => p[0]).join(','));
  chk('…and the strip is a summary, not the whole table dumped onto a phone',
    val(s, 'ECC') === null && val(s, 'PERIOD') === null);
  chk('…while the level’s OWN rows still ride along, unfiltered as always',
    L.hud(P.G.S, L).every(r => val(s, r[0]) !== null), s.map(p => p[0]).join(','));

  /* ALT has to MOVE. Integrate the level's own setup with the game's own rk4 and read the
     formatted string the player would actually see, once per rendered second. */
  const st = L.setup();
  let S = [st.x, st.y, st.vx, st.vy], t = 0;
  const seen = [];
  for (let sec = 0; sec <= 10; sec++) {
    seen.push(P.fmtKm(P.hyp(S[0], S[1]) - P.R_E));
    const target = t + 1;
    while (t < target) { const dt = Math.min(P.adaptDt(L, S[0], S[1], t), target - t);
      S = P.rk4(L, S, t, dt, null); t += dt; }
  }
  const distinct = new Set(seen).size;
  chk('ALT changes on screen inside the first two seconds of the first lesson',
    seen[0] !== seen[2], seen.slice(0, 3).join(' -> '));
  chk('…and keeps changing — at least 8 distinct readings in the first 10 s',
    distinct >= 8, distinct + ' distinct: ' + seen.slice(0, 5).join(' ') + '…');

  /* The precision is bought only where it is needed: nothing at cruise altitude moves. */
  chk('sub-km resolution is confined to low altitude — 200 km and up is unchanged',
    P.fmtKm(200) === '200 km' && P.fmtKm(1234) === '1,234 km' && P.fmtKm(-6371) === '-6,371 km',
    [P.fmtKm(200), P.fmtKm(1234), P.fmtKm(-6371)].join(' | '));
}
{
  /* Onboarding tips queue instead of stacking. This is the real path, not a synthetic one:
     on a coarse pointer startLevel fires hintTwist AND hintExplain in the same tick, which is
     how two dense multi-line toasts came to cover the mission panel on the smallest screen. */
  const P = boot('?basics=1&go=1', 390, 730, null, true);   // coarse pointer, first-ever visit
  const tips = () => P.els.toasts.children.filter(c => c.textContent.includes('TIP')).length;
  chk('arriving on glass really does fire more than one first-run hint',
    tips() + P.HINTS.q.length >= 2, tips() + ' live + ' + P.HINTS.q.length + ' queued');
  chk('but only ONE is on screen — they do not cover the panel they explain',
    tips() === 1, tips() + ' live, ' + P.HINTS.q.length + ' queued');
  const queued = P.HINTS.q.length;
  P.drainTimers(P.HINTS.GAP + 1);
  chk('…and the rest arrive once it has cleared, none dropped',
    tips() === 1 + queued, tips() + ' live after draining ' + queued);
  chk('a hint already claimed never returns', P.HINTS.show('explain', 'again') === false);

  /* …and the surviving toast must not sit ON the panel either. The stub has no layout, so
     what is provable here is the mechanism: the offset exists, is written unconditionally
     (a stale one would push toasts down a screen with no panel), and is zero on a desktop
     where the panel is beside the toast. The geometry itself is browser-verified. */
  chk('the narrow toast rule is offset by the measured panel height',
    /#toasts\{top:calc\([^}]*--panelH/.test(css), (css.match(/#toasts\{[^}]*\}/g) || []).join(' '));
  chk('--panelH is written unconditionally, so it cannot go stale',
    /de\.style\.setProperty\('--panelH'/.test(src) && !/if\(nh\)/.test(src));
  const D = boot('?basics=1&go=1', ...DESK);
  D.UI.fitHud();
  chk('…and it is zero on a desktop, where the panel is beside the toast, not under it',
    D.UI.fit.panelH === 0, String(D.UI.fit.panelH));
}

// ALIGN / CLEAR sat under the wrapped bar at a fixed 148px; on a phone the pod rides the bar
chk('the node planner sits above the measured bar on a phone, not at a fixed offset',
  (() => { const blk = css.slice(css.indexOf('@media (max-width:760px){'));
    return /#nodePod\{bottom:calc\(var\(--barH/.test(blk.slice(0, blk.indexOf('\n  }'))); })());

// On glass, no instruction names a key: every objective, tip and lab hint is rewritten to the
// button that does the same job. The desktop keeps its keys, byte for byte.
{
  const T = boot('', 390, 844, null, true), D = boot('', 1440, 900);
  const keyish = /\b(press|Press|hold|HOLD) [A-Z.,?⏎]\b|\((W|Q|E|J|K|R|N|X|F|,|\.)\)|W \/ SPACE|⏎|SHIFT|\bclick|\bscroll|A ?\/ ?D|← →|\bkey\b/;
  const texts = [];
  T.LEVELS.forEach(L => { L.objectives.forEach(o => texts.push(o.label)); texts.push(L.brief.tip); });
  [T.WELL, T.HOLE, T.WAND].forEach(M => (M.LESSONS || []).forEach(l => texts.push(l.hint || '')));
  const left = texts.map(t => T.forTouch(t)).filter(t => keyish.test(t));
  chk('on a touch device no objective, tip or lab hint still names a keyboard key', left.length === 0,
    left.slice(0, 3).join(' | '));
  chk('…and a desktop reads them unchanged', texts.every(t => D.forTouch(t) === t));
}

// A tip waits while a phone's mission panel is tall (an open PREDICT FIRST card): "below the
// panel" is then on top of the pods. It lands once the panel tucks away.
{
  const H = boot('?mission=4&go=1', 390, 844);
  H.frames(2); H.drainTimers(30000);                      // let the level's own opening tips clear
  const panel = H.getEl('missionPanel'); panel.offsetHeight = 500;
  H.HINTS.q.length = 0; H.HINTS.showing = false;             // nothing ahead of it: only the hold can delay it
  H.HINTS.show('zzTest', 'HELD-TIP');
  const shown = () => H.getEl('toasts').children.some(c => /HELD-TIP/.test(c.textContent));
  H.drainTimers(3000);
  const waited = !shown();
  panel.classList.add('clps'); for (let i = 0; i < 30; i++) H.drainTimers(1000);
  chk('a tip waits while the phone mission panel is tall, then lands once it tucks away',
    waited && shown(), 'waited=' + waited + ' shown=' + shown());
}

console.log(ok ? '\nMOBILE: ALL PASS' : '\nMOBILE: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
