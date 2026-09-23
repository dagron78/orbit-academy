#!/usr/bin/env node
/* Headless test for the VISIBILITY slice (debts R13/R14/R15 — PLAN-STATUS-reach.md §4).
 *
 * Three claims, each re-derived rather than quoted:
 *   1. R13 — every HUD/lesson panel collapses to a titled chip and comes back; the state
 *      survives a reload; a collapse never touches #telemetry's display (UI.layoutHud()
 *      stays its one writer); a collapsed panel always keeps a .pkeep child on screen, so
 *      no collapse can blank a panel; the collapsed mission panel carries a live
 *      objectives count derived from G.objDone, not from a second bookkeeping path.
 *   2. R14 — with the real panel geometry installed (352px lesson card left, 262px readout
 *      panel right), The Wanderer's overhead map centres on the CLEAR SPAN between them,
 *      and every Sun/Earth/Mars label anchor stays inside that span across a full synodic
 *      period in BOTH standpoints — swept, not sampled at a lucky phase. Remove the
 *      furniture and the map re-centres on the window, byte-identical to the old layout.
 *   3. R15 — SHIFT+F and a double-click zero a stray pan without moving the focus; the
 *      RECENTER chip appears only past the threshold and is written by updateHud alone;
 *      the persistent FOCUS label always equals focusName().
 *
 * Usage: node test-visibility.js  ->  VISIBILITY: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

let clock = 1000;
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
    _on: {}, _attrs: {},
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
    closest(sel) { let e = this;
      while (e) {
        if (sel[0] === '.' ? e.classList.contains(sel.slice(1))
          : sel[0] === '#' ? e.id === sel.slice(1)
          : sel === '[data-explain]' ? !!(e.dataset && e.dataset.explain) : false) return e;
        e = e._parent;
      }
      return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return (k in this._attrs) ? this._attrs[k] : null; },
    removeAttribute(k) { delete this._attrs[k]; },
    scrollIntoView() {},
    getContext: () => ctxStub(),
    /* No layout in a stub: a zero rect, so clearSpan()'s guard has to fall back to the
       full window unless a test installs real geometry. */
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0, right: 0 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}

const htmlPath = path.join(__dirname, '..', 'orbit-academy.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__V={G,SAVE,UI,CLPS,WAND,STR,LEVELS,JOURNEY,startLevel,focusName,recenterCam,focusList};\n';

function boot(url, w, h, seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const u = String(url || '');
  const docEl = elStub('html');
  docEl.style.setProperty = function (k, v) { (this._vars = this._vars || {})[k] = v; };
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {},
    body: elStub('body'), documentElement: docEl };
  const raf = { cb: null };
  const winL = {};
  const win = { innerWidth: w, innerHeight: h, devicePixelRatio: 2,
    addEventListener(t, fn) { (winL[t] = winL[t] || []).push(fn); }, removeEventListener() {},
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search: u, hash: '', href: 'http://x/orbit-academy.html' + u },
    URLSearchParams, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  const key = (k, opts) => { const ev = { key: k, shiftKey: !!(opts && opts.shift), repeat: false,
    preventDefault() { ev.pd = true; }, pd: false };
    (winL.keydown || []).forEach(fn => fn(ev)); return ev.pd; };
  const fire = (id, type, ev) => { const l = (els[id] && els[id]._on[type]) || [];
    l.forEach(fn => fn(ev)); return l.length; };
  return { ...sb.__V, els, store, frames, key, fire, win, getEl: id => doc.getElementById(id) };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ---------------------------------------------------------------- */
console.log('--- 1. R13: every panel collapses, comes back, and persists ---');
{
  const P = boot('?mission=1&go=1', 1440, 900);
  P.frames(4);
  const ids = P.CLPS.PANELS;
  /* tutPrompt joined on 3 Sep 2026: it sits bottom-centre over the planet, and a level framed
     on the whole globe puts it across the limb the lesson is asking you to watch. */
  const expected = ['missionPanel','telemetry','nodePod','tutPrompt',
    'wLesson','wEnergy','hLesson','hSide','nLesson','nSide'];
  chk('the collapse registry names every panel, and only those',
    ids.length === expected.length && expected.every(x => ids.includes(x)), ids.join(','));
  chk('every panel got a real collapse button, expanded and named',
    ids.every(id => { const b = P.CLPS.btns[id];
      return b && b.textContent === '−' && b.getAttribute('aria-expanded') === 'true' &&
        !!b.getAttribute('aria-label'); }));
  /* No collapse may blank a panel: the static DOM must give every registered panel a
     .pkeep child for the CSS to keep. Asserted against the shipped markup, not the stub. */
  const domHtml = html.slice(0, html.indexOf('<script>\n'));
  const panelBlock = id => { const i = domHtml.indexOf('id="' + id + '"');
    const j = domHtml.indexOf('id="', i + 8);
    return domHtml.slice(i, j < 0 ? undefined : j + 400); };
  chk('every registered panel keeps a .pkeep title row in the shipped markup',
    ids.every(id => /pkeep/.test(panelBlock(id))),
    ids.filter(id => !/pkeep/.test(panelBlock(id))).join(',') || 'all nine');
  chk('the CSS rule that does the collapsing is the one the game ships',
    css.includes('.clps>:not(.pkeep):not(.clpsBtn){display:none!important}'));
  chk('the collapse button is in the coarse-pointer 44px block',
    (() => { const blk = css.slice(css.indexOf('@media (max-width:760px),(pointer:coarse)'));
      return blk.slice(0, blk.indexOf('\n  }') + 4).includes('.clpsBtn'); })());

  const telBefore = P.getEl('telemetry').style.display;
  P.CLPS.toggle('telemetry');
  chk('collapsing telemetry sets the class and flips the button',
    P.getEl('telemetry').classList.contains('clps') &&
    P.CLPS.btns.telemetry.textContent === '▸' &&
    P.CLPS.btns.telemetry.getAttribute('aria-expanded') === 'false');
  chk('...and never touches its display — UI.layoutHud() stays the one writer',
    P.getEl('telemetry').style.display === telBefore, 'display=' + P.getEl('telemetry').style.display);
  chk('...and the preference is in the save',
    JSON.parse(P.store['orbit-academy-v1']).ui.telemetry === true);
  P.CLPS.toggle('telemetry');
  chk('expanding it again clears class, button and save',
    !P.getEl('telemetry').classList.contains('clps') &&
    P.CLPS.btns.telemetry.textContent === '−' &&
    JSON.parse(P.store['orbit-academy-v1']).ui.telemetry === false);

  /* The collapsed mission panel still tells you where you stand: the count is derived
     from G.objDone itself, and moves when it does. */
  P.UI.refreshObjectives();
  const total = P.G.objDone.length;
  chk('the mission chip starts at 0 of the level\'s own objective count',
    total > 0 && P.getEl('mpMini').textContent === P.STR.f('objCount', { done: 0, total }),
    P.getEl('mpMini').textContent);
  P.G.objDone[0] = true; P.UI.refreshObjectives();
  chk('...and follows G.objDone when an objective goes green',
    P.getEl('mpMini').textContent === P.STR.f('objCount', { done: 1, total }));
  P.G.objDone[0] = false; P.UI.refreshObjectives();

  /* A collapsed lesson card must not strand the keyboard: the lab focus walk skips into
     the bar, whose EXIT button never collapses. */
  chk('the lab focus candidates end on a bar button that cannot collapse',
    ['wExit', 'hExit', 'nExit'].every(x =>
      [P.UI.FOCUS.wellScreen, P.UI.FOCUS.holeScreen, P.UI.FOCUS.wandScreen].some(l => l.includes(x))));
}
{
  // Flight School: no predict card, so nothing overrides the saved choice
  const P = boot('?school&go=1', 1440, 900, { unlocked: 3, stars: {}, best: {}, ui: { nLesson: true, missionPanel: true } });
  P.frames(2);
  chk('a reload restores the collapsed state from the save',
    P.getEl('nLesson').classList.contains('clps') && P.getEl('missionPanel').classList.contains('clps') &&
    P.CLPS.btns.nLesson.textContent === '▸' && !P.getEl('telemetry').classList.contains('clps'));
  chk('the chip counts an objective completed in flight, through the real completion path',
    (() => { const Q = boot('?school&go=1', 1440, 900, { unlocked: 3, stars: {}, best: {} });
      Q.frames(2); Q.G.L.objectives[0].test = () => true; Q.frames(3);
      return /^OBJECTIVES 1\/9/.test(Q.getEl('mpMini').textContent); })());
  chk('an unanswered PREDICT FIRST card holds a collapsed mission panel open',
    (() => { const Q = boot('?mission=1&go=1', 1440, 900, { unlocked: 3, stars: {}, best: {}, ui: { missionPanel: true } });
      Q.frames(2); return !Q.getEl('missionPanel').classList.contains('clps'); })());
  chk('on a phone the mission panel and lab side panels start collapsed; the lesson cards do not',
    (() => { const Q = boot('?school&go=1', 390, 844, { unlocked: 3, stars: {}, best: {} });
      Q.frames(2); return Q.getEl('missionPanel').classList.contains('clps') &&
        ['wEnergy','hSide','nSide'].every(id => Q.CLPS.on(id)) && !Q.CLPS.on('wLesson'); })());
  chk('an old save with no ui key boots with everything expanded',
    (() => { const O = boot('', 1440, 900, { unlocked: 5, stars: { l1: 3 } });
      return O.CLPS.PANELS.every(id => !O.getEl(id).classList.contains('clps')); })());
}

/* ---------------------------------------------------------------- */
console.log('--- 2. R14: the Wanderer fits the clear span, swept over a full synodic period ---');
{
  const P = boot('', 1440, 900);
  P.WAND.open();
  P.WAND.W = 1440; P.WAND.H = 900;
  /* The real desktop geometry: lesson card 12..364 on the left, readout panel
     1166..1428 on the right — the numbers straight from the stylesheet's widths. */
  const rect = (l, w) => () => ({ left: l, top: 12, width: w, height: 600, right: l + w });
  P.els.nLesson.getBoundingClientRect = rect(12, 352);
  P.els.nSide.getBoundingClientRect = rect(1166, 262);
  chk('clearSpan reads the furniture off the DOM', String(P.WAND.clearSpan()) === '364,1166');

  const rec = { texts: [], arcs: [] };
  const probe = (() => { const c = ctxStub();
    c.fillText = (s, x, y) => rec.texts.push([x, y, String(s)]);
    c.arc = (x, y, r) => rec.arcs.push([x, y, r]);
    return c; })();
  const realCtx = P.WAND.g; P.WAND.g = probe;
  const DAY = 86400, syn = P.WAND.synodic();
  const bad = [];
  let sunAt = null;
  for (const stand of [1, 0]) {
    P.WAND.stand = stand; P.WAND.blend = stand;
    for (let t = 0; t <= syn; t += 7 * DAY) {
      P.WAND.t = t;
      rec.texts.length = 0; rec.arcs.length = 0;
      P.WAND.render();
      for (const lbl of ['MARS', 'EARTH  (YOU)', 'SUN']) {
        const hit = rec.texts.find(x => x[2] === lbl);
        if (!hit) { bad.push('missing ' + lbl); continue; }
        if (hit[0] < 364 || hit[0] > 1166)
          bad.push(lbl + '@' + hit[0].toFixed(0) + ' t=' + (t / DAY).toFixed(0) + 'd s=' + stand);
      }
      if (stand === 0 && sunAt === null) {
        // the Sun's core dot: r=5.5 in the MAP region (the sky marker is r=5.5 too, above skyH=232)
        const dot = rec.arcs.find(a => a[2] === 5.5 && a[1] > 232);
        sunAt = dot ? dot[0] : NaN;
      }
    }
  }
  chk('every Sun/Earth/Mars label stays inside the clear span, both standpoints, all year',
    bad.length === 0, bad.slice(0, 4).join(' | ') || (2 * Math.ceil(syn / (7 * DAY))) + ' renders swept');
  chk('in Sun view the Sun sits at the centre of the span, not of the window',
    Math.abs(sunAt - (364 + 1166) / 2) < 1, 'sun@' + sunAt);

  /* Collapse the lesson card (R13) and the span widens to match — the two fixes compose. */
  P.els.nLesson.getBoundingClientRect = rect(12, 150);
  chk('collapsing the card hands its width back to the map',
    String(P.WAND.clearSpan()) === '162,1166');

  /* No furniture (or a stub with no layout): the guard falls back to the full window and
     the map centres exactly where it always did. */
  P.els.nLesson.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0, right: 0 });
  P.els.nSide.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0, right: 0 });
  P.WAND.stand = 0; P.WAND.blend = 0;
  rec.arcs.length = 0; P.WAND.render();
  const dot = rec.arcs.find(a => a[2] === 5.5 && a[1] > 232);
  chk('with no furniture the map centres on the window — the old geometry, untouched',
    dot && Math.abs(dot[0] - 720) < 1, 'sun@' + (dot && dot[0]));
  P.WAND.g = realCtx;
  P.WAND.close();
}

/* ---------------------------------------------------------------- */
console.log('--- 3. R15: a stray pan has three ways back, and the focus is always named ---');
{
  const P = boot('?mission=5&go=1', 1440, 900);
  P.frames(4);
  chk('the mission opens with the focus label naming the level\'s own start focus',
    P.getEl('focusVal').textContent === P.focusName(), P.getEl('focusVal').textContent);

  P.G.cam.panX = 120; P.G.cam.panY = -30;
  P.UI.updateHud();
  chk('a panned camera shows the RECENTER chip', P.getEl('recenterBtn').style.display === '');
  const focusBefore = P.G.cam.focus;
  P.key('f', { shift: true });
  chk('SHIFT+F zeros the pan without touching the focus',
    P.G.cam.panX === 0 && P.G.cam.panY === 0 && P.G.cam.focus === focusBefore);
  chk('...and says so through the STR template',
    (() => { const t = P.getEl('toasts').children; const last = t[t.length - 1];
      return last && last.textContent === P.STR.f('recentered', { name: P.focusName() }); })());
  P.UI.updateHud();
  chk('the chip leaves with the pan', P.getEl('recenterBtn').style.display === 'none');

  P.G.cam.panX = 20; P.G.cam.panY = 15;
  P.UI.updateHud();
  chk('a nudge below the threshold never shows the chip',
    P.getEl('recenterBtn').style.display === 'none');

  P.G.cam.panX = 300;
  P.fire('space', 'dblclick', { clientX: 700, clientY: 400 });
  chk('double-click on empty space recenters too', P.G.cam.panX === 0);

  P.key('f');
  const l = P.focusList();
  chk('plain F still cycles the focus, and the label follows it',
    P.G.cam.focus === l[(l.indexOf(focusBefore) + 1) % l.length] &&
    P.getEl('focusVal').textContent === P.focusName(),
    P.getEl('focusVal').textContent);

  chk('the chip itself recenters', (() => {
    P.G.cam.panX = 200; const b = P.getEl('recenterBtn');
    if (b.onclick) b.onclick(); return P.G.cam.panX === 0; })());
}

console.log(ok ? '\nVISIBILITY: ALL PASS' : '\nVISIBILITY: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
