#!/usr/bin/env node
/* Headless test for OPEN DOORS (slice 5 of PLAN-reach.md) — the accessibility pass.
 *
 * THE RULE THIS SUITE IS BUILT ON: assert the semantics, never the styling. There is no
 * stylesheet here and no layout engine, so this file cannot tell you a focus ring is visible
 * or that a button is 44px tall — and a test that claimed to would be worse than no test,
 * because it would pass on a blank screen. What a stub DOM *can* judge is meaning:
 *
 *   1. THE PALETTE IS MEASURABLY BETTER. Not "a variant exists" — the suite simulates
 *      deuteranopia, protanopia and tritanopia and measures every pair of meaning-bearing
 *      tokens in CIE Lab. It also requires the DEFAULT palette to FAIL that check, because a
 *      colour-blind mode nobody can measure a difference in is decoration. The palette in
 *      the game was chosen by running this arithmetic, not by eye.
 *   2. NO STATE IS TOLD BY COLOUR ALONE. The stylesheet is parsed, every rule that signals a
 *      state with nothing but colour declarations is found, and each one must be claimed by
 *      a SIGNALS entry naming its glyph, word or shape. Add a colour-only state class and
 *      this suite fails until its cue exists. Then the cues are checked to be real.
 *   3. EVERY CONTROL IS REACHABLE AND NAMED. Including the two that were not: the strip's
 *      ▾ chip (a div until this slice) and the maneuver node (mouse-only until this slice).
 *   4. THE LIVE REGION SAYS WHAT CHANGED — and, the part that matters, SHUTS UP. updateHud
 *      runs at 8 Hz; the suite runs it 200 times and requires a handful of utterances, not
 *      two hundred.
 *   5. THE STRING TABLE COVERS THE CHROME, with no dead entries and no inline literal left
 *      at a user-facing sink outside the content tables.
 *   6. lang IS SET, AND REDUCED MOTION REACHES PAST THE TOAST.
 *
 * Six deliberate mutations were run against it; see PLAN-STATUS-reach.md §2.
 *
 * Usage: node test-access.js  ->  ACCESS: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

/* ================================================================= *
 * colour vision arithmetic — the whole basis of §1                  *
 * ================================================================= */
const hex2rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const del = c => { c = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, c)) * 255); };
/* sRGB -> LMS and back (Viénot, Brettel & Mollon 1999). The three CVD matrices below are the
   standard reduced forms: a dichromat's missing cone is reconstructed from the other two. */
function rgb2lms(r, g, b) { const R = lin(r), G = lin(g), B = lin(b);
  return [17.8824 * R + 43.5161 * G + 4.11935 * B, 3.45565 * R + 27.1554 * G + 3.86714 * B,
    0.0299566 * R + 0.184309 * G + 1.46709 * B]; }
function lms2rgb(L, M, S) {
  return [del(0.0809444479 * L - 0.130504409 * M + 0.116721066 * S),
    del(-0.0102485335 * L + 0.0540193266 * M - 0.113614708 * S),
    del(-0.000365296938 * L - 0.00412161469 * M + 0.693511405 * S)]; }
const CVD = {
  normal: l => l,
  deuteranopia: ([L, M, S]) => [L, 0.494207 * L + 1.24827 * S, S],
  protanopia:   ([L, M, S]) => [2.02344 * M - 2.52581 * S, M, S],
  tritanopia:   ([L, M, S]) => [L, M, -0.395913 * L + 0.801109 * M],
};
const sim = (hex, t) => { const [r, g, b] = hex2rgb(hex); return lms2rgb(...CVD[t](rgb2lms(r, g, b))); };
function lab(r, g, b) { const R = lin(r), G = lin(g), B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047,
    Y = 0.2126 * R + 0.7152 * G + 0.0722 * B,
    Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; }
const dE = (a, b) => { const A = lab(...a), B = lab(...b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => { const L1 = lum(a), L2 = lum(b);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };

/* ================================================================= *
 * the stub DOM                                                      *
 * ================================================================= */
let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over',
    textAlign: 'left', lineWidth: 1, font: '', _fills: [], _strokes: [],
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }) };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
    'fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse',
    'quadraticCurveTo','bezierCurveTo','rect','fill','stroke','clip','fillText','strokeText',
    'setLineDash','drawImage']) c[m] = () => {};
  return c;
}
/* The other suites' element stub, plus the three things an accessibility suite cannot do
   without: attributes that are really stored (so aria-* can be read back), a focus() that
   moves document.activeElement (so the "is the keyboard talking to a control" rule can be
   exercised), and remembered listeners (so a key can actually be pressed). */
let ACTIVE = null;
function elStub(id, tag) {
  const e = {
    id, tagName: (tag || 'div').toUpperCase(), style: {}, dataset: {}, children: [],
    textContent: '', value: '', disabled: false, onclick: null, _on: {}, _scrolled: 0, _attrs: {},
    _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); },
      remove(...c) { c.forEach(x => this.s.delete(x)); }, contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f;
        on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { k._parent = this; this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {},
    closest(sel) { let x = this;
      while (x) {
        if (sel[0] === '.' ? x.classList.contains(sel.slice(1))
          : sel[0] === '#' ? x.id === sel.slice(1)
          : sel === '[data-explain]' ? !!(x.dataset && x.dataset.explain) : false) return x;
        x = x._parent;
      } return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { this._attrs[k] = String(v); },
    removeAttribute(k) { delete this._attrs[k]; },
    getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; },
    scrollIntoView() { this._scrolled++; },
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 800 }),
    /* Enough of querySelectorAll for the two things that use it: JOURNEY.build() wiring the
       MORE buttons, and UI.focusScreen() finding the first enabled mission card. Matches a
       bare tag name or a single .class, walking the subtree the stub actually holds. */
    querySelectorAll(sel) {
      const out = [], want = String(sel).trim();
      const hit = e => want[0] === '.' ? e.classList.contains(want.slice(1))
        : e.tagName === want.toUpperCase();
      (function walk(e) { for (const k of e.children) { if (hit(k)) out.push(k); walk(k); } })(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    focus() { ACTIVE = this; }, blur() { if (ACTIVE === this) ACTIVE = null; },
  };
  return e;
}

const htmlPath = path.join(__dirname, '..', 'orbit-academy.html');
const html = fs.readFileSync(htmlPath, 'utf8');
/* Rules only. The comments in this stylesheet quote the rules they replaced and describe the
   states they signal, so an assertion about what the game SHIPS must not be satisfiable by
   prose about it — the same trap test-mobile.js §8 was written for. */
const cssRaw = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const domHtml = html.slice(html.indexOf('</style>'), html.indexOf('<script>'));
const scriptSrc = html.match(/<script>\n([\s\S]*)<\/script>/)[1];
/* CODE ONLY. This suite kept passing on its own prose: the palette module's comment explains
   the trap by quoting `#5fd0ff`, the lang comment says "this file has no <html> element", and
   both satisfied greps that were supposed to be reading the code. That is test-mobile.js §8's
   lesson (a stylesheet's comments quote the rules they replaced) arriving in JavaScript. Every
   assertion about what the code DOES reads this; only assertions about the table of contents
   read the commented source. */
const codeOnly = scriptSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const src = scriptSrc +
  '\n;globalThis.__M={G,LEVELS,SAVE,UI,EXP,JOURNEY,ROUTE,startLevel,warpVal,warpLadderMax,' +
  'narrowView,coarsePointer,NARROW_W,STRIP_CORE,setLock,elements,dominant,relTo,' +
  'PAL,PC,MOTION,SIGNALS,SIGNAL,STR,STRINGS,ACCESS,NODE,press,inControl,RPL,DEBRIEF,SHARE,' +
  'HINTS,JRNL,WELL,HOLE,WAND,EXPLAIN,spawnBoom,missionTag,GLASS,MIRROR,fmtKm,fmtMET};\n';

/* Element tags, taken from the shipped markup. The other suites make every element a div,
   which is harmless when you only read values — but §3 asks "is the keyboard talking to a
   control?", and that question is answered from tagName. A stub where every node is a div
   would answer "no" for every button in the game and the assertion would pass on nothing. */
const TAGS = {};
for (const m of domHtml.matchAll(/<(button|a|canvas|input|textarea|select|div|span|ul|li|table)\b[^>]*\bid="([^"]+)"/g))
  TAGS[m[2]] = m[1];

function boot(url, opts) {
  opts = opts || {};
  const els = {}, store = {};
  if (opts.seed) store['orbit-academy-v1'] = JSON.stringify(opts.seed);
  const u = String(url || ''), hashAt = u.indexOf('#');
  ACTIVE = null;
  const docEl = elStub('html', 'html');
  docEl.style.setProperty = function (k, v) { (this._vars = this._vars || {})[k] = v; };
  const body = elStub('body', 'body');
  const doc = {
    getElementById(id) { return els[id] || (els[id] = elStub(id, (opts.tags && opts.tags[id]) || TAGS[id])); },
    createElement(tag) { return elStub(tag, tag); },
    _on: {}, addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    body, documentElement: docEl,
    get activeElement() { return ACTIVE || body; },
  };
  const raf = { cb: null };
  const win = { innerWidth: opts.w || 1200, innerHeight: opts.h || 800, devicePixelRatio: 2,
    _on: {}, addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {},
    requestAnimationFrame(cb) { raf.cb = cb; return 1; },
    matchMedia: q => ({ matches: !!(opts.media && opts.media[q]), media: q }),
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); },
      removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search: hashAt < 0 ? u : u.slice(0, hashAt), hash: hashAt < 0 ? '' : u.slice(hashAt),
      href: 'http://x/orbit-academy.html' + u, origin: 'http://x', pathname: '/orbit-academy.html' },
    URLSearchParams, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map,
    Error, RegExp, navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  const frames = n => { for (let i = 0; i < n; i++) { const cb = raf.cb; raf.cb = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } };
  const key = (k, type, extra) => {          // press a key at the window, as a browser would
    let prevented = false;
    const ev = Object.assign({ key: k, repeat: false, preventDefault() { prevented = true; } }, extra || {});
    (win._on[type || 'keydown'] || []).forEach(fn => fn(ev));
    return prevented;
  };
  const fire = (id, type, ev) => { const l = (els[id] && els[id]._on[type]) || [];
    l.forEach(fn => fn(ev)); return l.length; };
  return { ...sb.__M, els, store, docEl, body, doc, frames, key, fire, win,
    getEl: id => doc.getElementById(id), active: () => ACTIVE };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ================================================================= *
 * 1. the palette, measured                                          *
 * ================================================================= */
console.log('--- 1. the palette is measurably safer, and the default is measurably not ---');
{
  const P = boot('');
  const SETS = P.PAL.SETS, MEAN = P.PAL.MEAN;

  chk('three palettes, and `std` is the default',
    Object.keys(SETS).join(',') === 'std,cb,hc' && P.PAL.name === 'std');

  /* The design is committed (README §Design system). A slice that "improved" the default
     would be changing the game, not opening it — so the shipped values are pinned. */
  chk('`std` is byte-for-byte the palette that shipped',
    SETS.std.amber === '#ffb457' && SETS.std.cyan === '#5fd0ff' && SETS.std.good === '#57e08d' &&
    SETS.std.bad === '#ff6f61' && SETS.std.gold === '#ffd76a' && SETS.std.bg === '#04070e');

  /* The stylesheet states the default twice — as literals, for the moment before script
     runs, and again through PAL. If those drift, the page flashes a different palette. */
  const rootBlock = css.slice(css.indexOf(':root{'), css.indexOf('}', css.indexOf(':root{')));
  const rootAgrees = P.PAL.HEX.concat(['bg']).every(t => {
    const m = new RegExp('--' + t + ':\\s*([^;]+)').exec(rootBlock);
    return m && m[1].trim() === SETS.std[t];
  });
  chk('the :root literals and PAL.SETS.std agree token for token', rootAgrees);
  const rgbAgrees = MEAN.concat(['bg']).every(t => {
    const m = new RegExp('--' + t + 'RGB:\\s*([^;]+)').exec(rootBlock);
    return m && m[1].trim() === P.PAL.rgb(SETS.std[t]);
  });
  chk('every --xRGB triple in :root is the triple of its own hex', rgbAgrees);

  /* The measurement. ΔE is CIE76 in Lab, under normal vision and the three dichromacies.
     CRITICAL pairs are the ones that actually co-occur as opposed states; amber/gold are a
     hierarchy pair (accent vs stars) that never encode opposite meanings, and every star is
     drawn as ★ or ☆ regardless, so they are held to the lower bar. */
  const CRITICAL = [['good','bad'],['cyan','good'],['amber','bad'],['amber','good'],['cyan','bad']];
  const worst = (pal, pairs) => {
    let w = 1e9, at = '';
    for (const t of Object.keys(CVD)) for (const [a, b] of pairs) {
      const d = dE(sim(pal[a], t), sim(pal[b], t));
      if (d < w) { w = d; at = t + ' ' + a + '/' + b; }
    } return { w, at };
  };
  const allPairs = [];
  for (let i = 0; i < MEAN.length; i++) for (let j = i + 1; j < MEAN.length; j++)
    allPairs.push([MEAN[i], MEAN[j]]);

  const stdC = worst(SETS.std, CRITICAL);
  /* THE ASSERTION THAT MAKES THE OTHERS MEAN SOMETHING. If the shipped palette already
     separated under simulated colour blindness, this whole slice would be decoration —
     and a variant that measured no better than the default would be a lie told in a
     settings screen. */
  chk('the DEFAULT palette fails the separation check — which is why the variants exist',
    stdC.w < 10, 'worst critical pair ' + stdC.at + ' ΔE=' + stdC.w.toFixed(1));

  for (const name of ['cb', 'hc']) {
    const c = worst(SETS[name], CRITICAL), a = worst(SETS[name], allPairs);
    chk('`' + name + '`: every pair that encodes opposite meanings stays apart under all three dichromacies',
      c.w >= 10, 'worst ' + c.at + ' ΔE=' + c.w.toFixed(1));
    chk('`' + name + '`: no two meaning-bearing tokens collide outright',
      a.w >= 8, 'worst ' + a.at + ' ΔE=' + a.w.toFixed(1));
  }
  chk('`cb` separates its critical pairs at least twice as well as `std` does',
    worst(SETS.cb, CRITICAL).w >= stdC.w * 2,
    stdC.w.toFixed(1) + ' -> ' + worst(SETS.cb, CRITICAL).w.toFixed(1));

  /* Legibility, not just distinguishability. */
  for (const name of ['std', 'cb', 'hc']) {
    const bg = hex2rgb(SETS[name].bg);
    const low = MEAN.map(t => [t, contrast(hex2rgb(SETS[name][t]), bg)]).sort((a, b) => a[1] - b[1])[0];
    chk('`' + name + '`: every meaning-bearing token clears 4.5:1 against its own background',
      low[1] >= 4.5, 'weakest ' + low[0] + ' ' + low[1].toFixed(2) + ':1');
  }
  /* The one WCAG failure in the shipped theme, stated as a fact rather than left to be
     rediscovered — and the reason `hc` exists at all. --faint carries keyboard hints, the
     title credit, unearned stars and every era label. */
  /* Debt R9, DECIDED 4 Aug 2026 (Payoff P4): Charlie chose to raise --faint to #6b7f9e.
     This assertion asserted the old truth (2.94:1, recorded-not-fixed) until the decision
     landed; it now asserts the new one. */
  chk('`std` --faint clears the 4.5:1 floor (R9 decided: raised to #6b7f9e, 4.95:1)',
    contrast(hex2rgb(SETS.std.faint), hex2rgb(SETS.std.bg)) >= 4.5,
    contrast(hex2rgb(SETS.std.faint), hex2rgb(SETS.std.bg)).toFixed(2) + ':1');
  chk('`hc` fixes it — --faint and --dim both clear 4.5:1',
    contrast(hex2rgb(SETS.hc.faint), hex2rgb(SETS.hc.bg)) >= 4.5 &&
    contrast(hex2rgb(SETS.hc.dim), hex2rgb(SETS.hc.bg)) >= 4.5,
    contrast(hex2rgb(SETS.hc.faint), hex2rgb(SETS.hc.bg)).toFixed(2) + ':1');
}

/* --- the trap the kickoff named: a palette that only swaps the CSS --- */
console.log('--- 1b. the canvas follows the palette, because it reads the same source ---');
{
  const P = boot('');
  chk('PC hands the canvas the current palette, not a snapshot of it',
    P.PC.cyan === P.PAL.SETS.std.cyan);
  P.PAL.set('cb');
  chk('switching palette moves what the canvas draws with',
    P.PC.cyan === P.PAL.SETS.cb.cyan && P.PC.good === P.PAL.SETS.cb.good,
    'cyan now ' + P.PC.cyan);
  chk('PC.a() builds an rgba of the CURRENT token, keeping the alpha it was asked for',
    P.PC.a('good', .32) === 'rgba(' + P.PAL.rgb(P.PAL.SETS.cb.good) + ',0.32)' ||
    P.PC.a('good', .32) === 'rgba(' + P.PAL.rgb(P.PAL.SETS.cb.good) + ',.32)',
    P.PC.a('good', .32));
  chk('the switch reaches the CSS custom properties too',
    P.docEl.style._vars['--cyan'] === P.PAL.SETS.cb.cyan &&
    P.docEl.style._vars['--cyanRGB'] === P.PAL.rgb(P.PAL.SETS.cb.cyan));
  chk('and it is persisted beside muted/explain', P.SAVE.data.palette === 'cb');
  const P2 = boot('', { seed: { palette: 'hc' } });
  chk('a saved palette is in force on the next boot, before a frame is drawn',
    P2.PAL.name === 'hc' && P2.PC.bad === P2.PAL.SETS.hc.bad);
  const P3 = boot('', { seed: { palette: 'nonsense-from-a-hand-edited-save' } });
  chk('an unknown palette falls back to the default rather than breaking every colour',
    P3.PAL.name === 'std' && P3.PC.cyan === '#5fd0ff');

  /* Grep the shipped file, not the module: the point of the rewrite was that no drawing site
     keeps its own copy of a token. The spacecraft sprite table is the documented exception —
     a hull highlight is decoration, not a state. */
  /* Everything except the two places a literal is legitimate: PAL.SETS, which is where the
     palettes are DEFINED, and the spacecraft sprite table, whose hull highlights are
     decoration rather than a state. Anything else holding its own copy of a token is a
     drawing site that will not follow a palette change — the exact trap this slice was
     warned about. */
  const setsFrom = codeOnly.indexOf('  SETS:{');
  const setsTo = codeOnly.indexOf('  name:\'std\',', setsFrom);
  const drawSrc = (codeOnly.slice(0, setsFrom) + codeOnly.slice(setsTo)).split('\n')
    .filter(l => !/solLine:'rgba\(95,208,255/.test(l) && !/amber:'#ffb457',cyan:'#5fd0ff'/.test(l))
    .join('\n');
  chk('the palette definitions were actually found and excluded, not silently skipped',
    setsFrom > 0 && setsTo > setsFrom && drawSrc.length > codeOnly.length * 0.9);
  const strays = [];
  for (const [name, hex, rgb] of [['amber', '#ffb457', '255,180,87'], ['cyan', '#5fd0ff', '95,208,255'],
    ['good', '#57e08d', '87,224,141'], ['bad', '#ff6f61', '255,111,97'], ['gold', '#ffd76a', '255,215,106']]) {
    if (drawSrc.includes(hex)) strays.push(name + ' ' + hex);
    if (drawSrc.includes('rgba(' + rgb)) strays.push(name + ' rgba(' + rgb + ')');
  }
  chk('no drawing code keeps its own copy of a meaning-bearing token', strays.length === 0,
    strays.join('; '));
  const cssStrays = ['255,180,87', '95,208,255', '87,224,141', '255,111,97', '255,215,106']
    .filter(t => css.includes('rgba(' + t));
  chk('and neither does the stylesheet — every tint interpolates --xRGB', cssStrays.length === 0,
    cssStrays.join('; '));
}

/* ================================================================= *
 * 2. never colour alone                                             *
 * ================================================================= */
console.log('--- 2. no state is distinguishable by a colour token alone ---');
{
  const P = boot('');
  /* Properties that only change how a thing is COLOURED. If a state rule sets nothing but
     these, colour is the entire signal and something else has to carry the meaning. */
  const COLOUR = new Set(['color','background','background-color','background-image','border-color',
    'border','box-shadow','opacity','text-shadow','outline-color','filter','-webkit-text-fill-color',
    'border-top-color','border-bottom-color','fill','stroke']);
  // :hover/:focus/:active/:disabled are affordances of interaction, not statements of state
  const IGNORE = /:hover|:active|:focus|:disabled|:not\(|::selection|:has\(/;
  const flat = css.replace(/@media[^{]*\{/g, '').replace(/@keyframes[^{]*\{[\s\S]*?\}\s*\}/g, '');
  const stateRules = [], contentBySel = {};
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(flat))) {
    const sels = m[1].split(',').map(s => s.trim()).filter(Boolean);
    const props = m[2].split(';').map(d => d.trim()).filter(Boolean)
      .map(d => d.slice(0, d.indexOf(':')).trim().toLowerCase());
    if (!props.length) continue;
    const content = /content\s*:\s*"([^"]*)"/.exec(m[2]);
    for (const sel of sels) {
      if (content) contentBySel[sel] = content[1];
      if (IGNORE.test(sel)) continue;
      // "an element in a state": a class or attribute qualifying a subject, not a bare class
      const stateish = /[\w\])]\.[a-zA-Z][\w-]*/.test(sel) || /\[[a-z-]+=/.test(sel);
      if (stateish && props.every(p => COLOUR.has(p))) stateRules.push(sel);
    }
  }
  const distinct = [...new Set(stateRules)];
  chk('the stylesheet really does signal states with colour (the scan is finding rules)',
    distinct.length > 40, distinct.length + ' colour-only state selectors');

  const claims = s => P.SIGNALS.find(g => g.sels.some(x => s.includes(x)));
  const unclaimed = distinct.filter(s => !claims(s));
  chk('EVERY colour-only state rule is claimed by a SIGNALS entry naming its non-colour cue',
    unclaimed.length === 0, unclaimed.slice(0, 6).join('  |  '));

  /* The other direction: a registry entry pointing at a selector that no longer exists is a
     claim about the game that has quietly stopped being true. */
  const dead = [];
  for (const g of P.SIGNALS) for (const s of g.sels) if (!css.includes(s)) dead.push(g.key + ' -> ' + s);
  chk('no SIGNALS entry points at a selector the stylesheet no longer has', dead.length === 0,
    dead.join('; '));
  chk('every SIGNALS entry names a cue and what it is for',
    P.SIGNALS.every(g => g.cue && g.cue.length && g.what && g.what.length && g.key));

  /* Cues have to be real. A text cue must be emitted somewhere — by a `content:` on one of
     its own selectors, or by the code. SHAPE/PRESS/BOLD are the three that are honestly not
     text; each is checked behaviourally below rather than by grep. */
  const NAMED = new Set(['SHAPE', 'PRESS', 'BOLD', 'DASHED']);
  const missing = [];
  for (const g of P.SIGNALS) {
    if (NAMED.has(g.cue)) continue;
    const inContent = g.sels.some(s => Object.keys(contentBySel)
      .some(k => k.includes(s) && contentBySel[k].includes(g.cue)));
    const inCode = codeOnly.includes(g.cue) || domHtml.includes(g.cue);
    if (!inContent && !inCode) missing.push(g.key + ' (' + g.cue + ')');
  }
  chk('every text cue is really emitted — by a content: rule or by the code', missing.length === 0,
    missing.join('; '));

  /* --- and now the cues in action, for the states a stub can drive --- */
  chk('a good/warn/bad toast is told apart by a glyph, not only a hue',
    /\.toast\.good::before\{content:"✓/.test(css) && /\.toast\.warn::before\{content:"⚠/.test(css) &&
    /\.toast\.bad::before\{content:"✕/.test(css));
  chk('an objective still carries ◻ / ◼ as well as going green',
    /#objectives li::before\{content:"◻"/.test(css) && /#objectives li\.done::before\{content:"◼"/.test(css));
  chk('a graded prediction answer carries ✓ / ✗ — the one place a learner is told they were wrong',
    /button\.right::before\{content:"✓ ";font-weight:700\}/.test(css) &&
    /button\.wrong::before\{content:"✗ ";font-weight:700\}/.test(css));
  chk('running low on Δv says so in words as well as red',
    /#dvPod\.low \.lab::after\{content:" · ⚠ LOW"/.test(css));

  /* dv.low, driven: the class is what a stub can see, and the class is what the colour hangs
     off — so one writer, and the ⚠ cannot appear without the red or the red without the ⚠. */
  const Q = boot('?mission=5&go=1');
  Q.frames(4);
  chk('#dvPod is not marked low with a full tank', !Q.getEl('dvPod').classList.contains('low'));
  Q.G.S.dvLeft = Q.G.L.dv / 1000 * 0.10;
  Q.UI.updateHud();
  chk('spending down to 10% sets the one class the ⚠ LOW chip and the red fill both read',
    Q.getEl('dvPod').classList.contains('low'));

  /* PRESS: a two-state control has to expose its state to something other than an eye. */
  const R = boot('?mission=5&go=1'); R.frames(4);
  R.setLock('pro');
  chk('a latched control sets aria-pressed as well as the .on class',
    R.getEl('proBtn').getAttribute('aria-pressed') === 'true' &&
    R.getEl('proBtn').classList.contains('on') &&
    R.getEl('retBtn').getAttribute('aria-pressed') === 'false');
  R.setLock(null);
  chk('and clears both together',
    R.getEl('proBtn').getAttribute('aria-pressed') === 'false' &&
    !R.getEl('proBtn').classList.contains('on'));
  /* press() is the single writer, so the two halves cannot disagree. Pinned by driving it. */
  R.press(R.getEl('kepBtn'), true);
  chk('press() writes both halves for every toggle it is given',
    R.getEl('kepBtn').classList.contains('on') &&
    R.getEl('kepBtn').getAttribute('aria-pressed') === 'true');

  /* ◉ / ◯ on the display options — the state of a radio group with the colour taken away. */
  const A = boot(''); A.ACCESS.build();
  const opts = A.getEl('palOpts').children;
  chk('each display option marks itself ◉ or ◯ and carries aria-checked',
    opts.length === 3 &&
    opts.filter(o => o.getAttribute('aria-checked') === 'true').length === 1 &&
    opts.filter(o => o.innerHTML.includes('◉')).length === 1 &&
    opts.filter(o => o.innerHTML.includes('◯')).length === 2);
  chk('the one marked ◉ is the one actually in force',
    opts[0].getAttribute('aria-checked') === 'true' && opts[0].innerHTML.includes('◉') &&
    A.PAL.name === 'std');

  /* SHAPE: the replay's two tracks. Solid vs dashed in the legend, matching the strokes. */
  chk('the replay legend distinguishes the two tracks by dash and by ● / ○, not only by hue',
    /#rpLegend i\.sl\{background:var\(--cyan\)\}/.test(css) &&
    /#rpLegend i\.gh\{background:repeating-linear-gradient/.test(css) &&
    codeOnly.includes("'<span><i class=\"sl\"></i>● '") &&
    codeOnly.includes("'<span><i class=\"gh\"></i>○ '"));
  chk('and the two moving markers differ in fill, not only in colour',
    /mark\(this\.ghost,PC\.dim,tNow,true\)/.test(codeOnly) &&
    /mark\(this\.mine,PC\.amber,tNow,false\)/.test(codeOnly) &&
    /if\(hollow\)\{ c\.strokeStyle=col/.test(codeOnly));
}

/* ================================================================= *
 * 3. every control reachable, named, and workable by keyboard        *
 * ================================================================= */
console.log('--- 3. the keyboard reaches everything, and is not fought for the keys ---');
{
  /* Reachability first: a control the browser cannot focus is a control a keyboard cannot
     use, and the two that were unreachable are the two this slice had to change. */
  const buttons = [...domHtml.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .map(m => ({ attrs: m[1], inner: m[2] }));
  chk('the static DOM is built from real <button> elements', buttons.length > 45,
    buttons.length + ' buttons');
  const nameless = buttons.filter(b => {
    if (/aria-label=/.test(b.attrs)) return false;
    const text = b.inner.replace(/<small>[\s\S]*?<\/small>/g, '').replace(/<[^>]+>/g, '').trim();
    // a name has to survive having the decorative glyphs stripped out of it
    return !/[A-Za-z0-9]/.test(text);
  });
  chk('every button has an accessible name — text that is not only a glyph, or an aria-label',
    nameless.length === 0, nameless.map(b => (/id="([^"]+)"/.exec(b.attrs) || [, '?'])[1]).join(', '));

  const P = boot('?mission=5&go=1', { w: 390, h: 730 });
  P.frames(4);
  /* The strip's ▾ ALL chip: a <div> before this slice, so on a phone the door to two-thirds
     of the telemetry was reachable by finger only. */
  const more = P.getEl('telStrip').children.find(c => c.classList.contains('tmore'));
  chk('the strip’s ▾ ALL chip is a real button, not a div', !!more && more.tagName === 'BUTTON');
  chk('and it says what it controls and whether it is open',
    more.getAttribute('aria-expanded') === 'false' && more.getAttribute('aria-controls') === 'telemetry' &&
    !!more.getAttribute('aria-label'));
  P.UI.toggleTel();
  chk('opening it flips aria-expanded, not just the arrow',
    more.getAttribute('aria-expanded') === 'true' && more.textContent === '▴ LESS');

  /* THE BUG THAT MADE THE GAME UNUSABLE BY KEYBOARD. The old handler swallowed Space and the
     arrows on every screen before knowing whether it wanted them, so a focused button never
     fired: a browser turns Space on a button into a click, and preventDefault cancels it. */
  const T = boot('');
  chk('on the title screen, Space is left alone so the focused button can be pressed',
    T.key(' ', 'keydown') === false);
  chk('and so are the arrows, so a long card can still be scrolled',
    T.key('ArrowDown', 'keydown') === false && T.key('ArrowUp', 'keydown') === false);
  const F = boot('?mission=5&go=1'); F.frames(2);
  chk('in flight, with focus on the canvas, the ship gets Space and the arrows',
    F.key(' ', 'keydown') === true && F.key('ArrowUp', 'keydown') === true);
  chk('...and Space really fires the engine', F.G.S && F.getEl('thrustBtn').classList.contains('on'));
  F.key(' ', 'keyup');
  chk('...and releasing it stops', !F.getEl('thrustBtn').classList.contains('on'));
  /* Tab to a control mid-flight and the control wins the key — which is what a keyboard user
     expects, and why the canvas is given focus when a level starts rather than left to luck. */
  F.getEl('menuBtn').focus();
  chk('with focus on a bar control, the flight keys let go of Space',
    F.inControl() === true && F.key(' ', 'keydown') === false);
  F.getEl('space').focus();
  chk('and take it back when focus returns to the flight view',
    F.inControl() === false && F.key(' ', 'keydown') === true);
  F.key(' ', 'keyup');

  /* Hold-to-act controls have to be holdable by key, or THRUST is a button that does nothing
     when you press it — the worst possible outcome for the most important control. */
  const H = boot('?mission=5&go=1'); H.frames(2);
  H.fire('thrustBtn', 'keydown', { key: ' ', repeat: false, preventDefault() {} });
  chk('a focused THRUST button can be held with Space', H.getEl('thrustBtn').classList.contains('on'));
  H.fire('thrustBtn', 'keyup', { key: ' ', preventDefault() {} });
  chk('and released', !H.getEl('thrustBtn').classList.contains('on'));
  H.fire('thrustBtn', 'keydown', { key: 'Enter', repeat: false, preventDefault() {} });
  chk('Enter holds it too', H.getEl('thrustBtn').classList.contains('on'));
  /* Losing focus mid-hold must release: otherwise the engine stays lit forever and a
     keyboard bug has become a physics bug. */
  H.fire('thrustBtn', 'blur', {});
  chk('and losing focus mid-hold releases it rather than leaving the engine on',
    !H.getEl('thrustBtn').classList.contains('on'));

  /* Focus has to land somewhere useful when a screen opens, or Tab restarts from the top of
     the document each time. */
  const S = boot('');
  S.UI.showScreen('titleScreen');
  chk('opening a screen moves focus into it', S.active() && S.active().id === 'startBtn');
  S.UI.showScreen('pauseScreen');
  chk('...to the primary action, not the first button in the markup',
    S.active().id === 'psResumeBtn');
  S.UI.showScreen('accessScreen');
  chk('...including the new display screen', S.active().id === 'accBackBtn');
  /* The mission grid is a list, and the list is the screen. Landing on TITLE meant
     shift-tabbing backwards past three lab doors to reach mission 1 — found in a browser,
     not here, which is why the browser check is a deliverable and not a formality. */
  S.UI.buildLevels(); S.UI.showScreen('levelScreen');
  chk('the mission grid focuses the first mission you are allowed to fly, not the way out',
    S.active() && S.active().className.includes('lvcard') && !S.active().disabled);
  /* ...but the Journey keeps its primary action, because it has one. */
  S.UI.showScreen('journeyScreen');
  chk('the Journey still focuses NEXT STOP rather than a stop already flown',
    S.active().id === 'jnyNextBtn');
  /* The result screen hides its primary action on a failed run, so the candidate list has to
     walk past anything not on screen — a focus() on a display:none button goes nowhere. */
  S.getEl('rsNextBtn').style.display = 'none';
  S.UI.showScreen('resultScreen');
  chk('and it skips a candidate that is hidden, rather than focusing nothing',
    S.active().id === 'rsRetryBtn');
  S.UI.hideScreens();
  chk('leaving every screen hands the keyboard back to the flight view',
    S.active().id === 'space');

  /* A MODAL HAS TO MAKE WHAT IS BEHIND IT UNREACHABLE. Tabbing off the end of the result card
     walked into ⟲ / PRO / THRUST / RET — controls under a translucent overlay that the player
     cannot see. Found by pressing Tab six times in Chrome; nothing headless would have caught
     it, because a stub has no idea what is drawn on top of what. This pins the remedy. */
  const inertIds = ['space', 'missionPanel', 'bottomBar', 'nodePod', 'surveyPod', 'telStrip'];
  S.UI.showScreen('resultScreen');
  chk('with a screen up, every HUD layer behind it is inert — out of the tab order entirely',
    inertIds.every(i => S.getEl(i).getAttribute('inert') === ''),
    inertIds.filter(i => S.getEl(i).getAttribute('inert') !== '').join(', '));
  chk('...but the toasts are NOT, because the copy fallback puts a URL in one to be selected',
    S.getEl('toasts').getAttribute('inert') === null);
  S.UI.hideScreens();
  chk('and leaving the screen gives every one of them back',
    inertIds.every(i => S.getEl(i).getAttribute('inert') === null));
  /* Order matters: un-inert has to happen before the canvas is focused, or the focus is
     silently refused and the flight keys have no owner again. */
  chk('...before the flight view is focused, not after', S.active().id === 'space' &&
    S.getEl('space').getAttribute('inert') === null);
  const L = boot('?mission=5&go=1'); L.frames(2);
  chk('starting a level focuses the flight view, so W / SPACE have an owner',
    L.active() && L.active().id === 'space');
  chk('the canvas is focusable but not in the tab order',
    /id="space"[^>]*tabindex="-1"/.test(domHtml));
  chk('the focus ring reaches links and tabindex holders, not only buttons',
    /button:focus-visible,a:focus-visible,\[tabindex\]:focus-visible/.test(css));

  /* 44px geometry is the one thing a stub genuinely cannot judge — measured in Chrome, see
     PLAN-STATUS-reach.md. What IS checkable here is that every class of primary control is
     NAMED in the coarse-pointer block. .bigbtn was missing and had been 39px on a phone since
     slice 2: that slice measured the bottom bar, and there is no .bigbtn on the bottom bar. */
  const coarse = css.slice(css.indexOf('(pointer:coarse)'));
  for (const sel of ['.kbtn', '.ghostbtn', '.bigbtn', '.optbtn', '.wnav button', '#briefBtn'])
    chk('the 44px floor names ' + sel, new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
      '\\{[^}]*min-height:44px').test(coarse));

  /* The maneuver node was the last thing in the game you could only do with a mouse. */
  const N = boot('?mission=5&go=1'); N.frames(30);
  chk('a prediction with apsides exists to plan against',
    !!(N.G.pred && N.G.pred.aps && N.G.pred.aps.length));
  chk('no node until one is asked for', N.G.node === null || N.G.node === undefined);
  N.key('n', 'keydown');
  chk('N places a maneuver node, on an apsis the game already drew a marker at', !!N.G.node);
  const t0 = N.G.node.t;
  const dvP0 = N.G.node.dvP;
  N.key(']', 'keydown');
  chk('] adds prograde Δv — 10 m/s coarse', Math.abs((N.G.node.dvP - dvP0) - 0.010) < 1e-9,
    'dvP ' + N.G.node.dvP);
  N.key('[', 'keydown'); N.key('[', 'keydown');
  chk('[ takes it away again', Math.abs((N.G.node.dvP - dvP0) + 0.010) < 1e-9);
  const dvR0 = N.G.node.dvR;
  N.key("'", 'keydown');
  chk("' and ; work the radial axis, so the keyboard reaches both axes a drag does",
    Math.abs((N.G.node.dvR - dvR0) - 0.010) < 1e-9);
  N.key(';', 'keydown'); N.key(';', 'keydown');
  chk('...in both directions', Math.abs((N.G.node.dvR - dvR0) + 0.010) < 1e-9);
  /* SHIFT is the fine throttle everywhere else in the game; it would be a wart if the node
     were the one control where it meant nothing. */
  N.key('Shift', 'keydown');
  const dvP1 = N.G.node.dvP;
  N.key(']', 'keydown');
  chk('SHIFT trims by 1 m/s, exactly as it does the throttle',
    Math.abs((N.G.node.dvP - dvP1) - 0.001) < 1e-9);
  N.key('Shift', 'keyup');
  N.key('n', 'keydown');
  chk('N again steps to the next apsis rather than re-placing the same one',
    N.G.node && Math.abs(N.G.node.t - t0) > 1e-6, 't ' + t0 + ' -> ' + (N.G.node && N.G.node.t));
  /* Keep pressing. The point of the design is that ONE key is the whole feature — it walks
     the apsides and then takes the node away again — so a player who has read nothing can
     find all of it by pressing N repeatedly. Bounded by the number of apsides on the line
     plus one, because a cycle that never came back round would be a trap. */
  const nAps = N.G.pred.aps.length;
  let presses = 0;
  while (N.G.node && presses < nAps + 2) { N.key('n', 'keydown'); presses++; }
  chk('pressing N past the last apsis clears the node — so one key is the whole feature',
    !N.G.node, 'cleared after ' + presses + ' further presses, ' + nAps + ' apsides');
  N.key('n', 'keydown');
  chk('and it can be placed again afterwards', !!N.G.node);
  N.key('Backspace', 'keydown');
  chk('Backspace clears it outright', !N.G.node);
  /* J was already keyed. Worth pinning that it still is, since the node is now reachable by
     people who will need it. */
  N.key('n', 'keydown'); N.key(']', 'keydown'); N.key('j', 'keydown');
  chk('J still aligns the nose to the plan', N.G.S.lock === 'node' &&
    N.getEl('nodeAlignBtn') && true);

  /* The game documents its own keyboard on the pause screen. If that list stops matching the
     handler, the documentation is the bug. */
  for (const k of ['N plan a burn', '[ ] node prograde', "; ' node radial", 'TAB reaches every control'])
    chk('the pause screen tells the player about: ' + k, domHtml.includes(k));
}

/* ================================================================= *
 * 4. the spoken HUD                                                 *
 * ================================================================= */
console.log('--- 4. the live region says what changed, and otherwise says nothing ---');
{
  chk('there is a polite live region, and it is offscreen rather than display:none',
    /id="telLive"[^>]*aria-live="polite"/.test(domHtml) && /id="telLive"[^>]*class="srOnly"/.test(domHtml) &&
    /\.srOnly\{position:absolute;width:1px;height:1px/.test(css));
  chk('...and it is atomic, so a changed number is read as one sentence not a diff',
    /id="telLive"[^>]*aria-atomic="true"/.test(domHtml));

  const P = boot('?mission=5&go=1');
  P.frames(4);
  const live = P.getEl('telLive');
  chk('starting a mission announces which mission, and the first objective',
    live.textContent.includes('MISSION 05') && live.textContent.length > 30, live.textContent);

  /* THE ASSERTION THE KICKOFF ASKED FOR. updateHud runs at 8 Hz. A region wired straight to
     it would speak ~500 times a minute; a screen reader does not read faster, it queues, and
     the player ends up minutes behind their own ship. Coasting is silence. */
  const before = live.textContent;
  let spoke = 0, last = before;
  for (let i = 0; i < 200; i++) { P.UI.updateHud();
    if (live.textContent !== last) { spoke++; last = live.textContent; } }
  chk('200 HUD updates in the same instant produce no torrent of speech', spoke <= 2,
    spoke + ' utterances');

  chk('...and what it is still saying is the mission, not a queue of numbers',
    live.textContent === before);

  /* Past the gate it does speak, and what it says is the telemetry. */
  clock += 5000;
  P.G.S.x *= 1.4; P.G.S.y *= 1.4;
  P.UI.updateHud();
  chk('once the gate opens it speaks, and says the values that moved',
    /ALT/.test(live.textContent) && /AP/.test(live.textContent) && /PE/.test(live.textContent),
    live.textContent);

  /* Time throttle. Move the ship again and ask immediately: it waits its turn rather than
     interrupting itself. */
  const said = live.textContent;
  P.G.S.x *= 1.4; P.G.S.y *= 1.4;
  P.UI.updateHud();
  chk('a further change one frame later waits its turn rather than interrupting',
    live.textContent === said);

  /* ...and past the gate that change is announced. */
  clock += 5000;
  P.UI.updateHud();
  const afterMove = live.textContent;
  chk('past the time gate, a moved ship is announced again', afterMove !== said, afterMove);

  /* Meaning throttle: the gate is open, the ship is where it was, so there is nothing to say.
     This is the assertion that separates "throttled" from "scoped to what changed". */
  clock += 5000;
  P.UI.updateHud();
  chk('but with the gate open and the numbers unmoved it stays silent',
    live.textContent === afterMove, live.textContent);
  /* And a 5% move is enough to be worth a sentence again. */
  clock += 5000;
  P.G.S.x *= 1.5; P.G.S.y *= 1.5;
  P.UI.updateHud();
  chk('a meaningful move speaks again', live.textContent !== afterMove, live.textContent);

  /* Events are the things you cannot infer from silence, so they jump the queue. */
  const E = boot('?mission=1&go=1'); E.frames(4);
  const el2 = E.getEl('telLive');
  E.UI.announce('a specific event');
  chk('an event is announced immediately, without waiting for the throttle',
    el2.textContent === 'a specific event');
  chk('and the same event twice running is not repeated',
    E.UI.announce('a specific event') === false);
  E.G.objDone[0] = true; E.UI.refreshObjectives();
  chk('an objective going green is announced — it was the loudest silent event in the game',
    el2.textContent.startsWith('Objective met —'), el2.textContent);
  E.UI.refreshObjectives(); E.UI.refreshObjectives();
  const t = el2.textContent;
  E.UI.refreshObjectives();
  chk('...once, on the edge, though refreshObjectives runs every substep',
    el2.textContent === t);
  /* Low fuel, announced on the crossing rather than every tick it stays low. */
  const D = boot('?mission=5&go=1'); D.frames(4);
  D.G.S.dvLeft = D.G.L.dv / 1000 * 0.10;
  D.UI.updateHud();
  chk('crossing into low Δv is spoken', D.getEl('telLive').textContent.includes('Delta-v low'));
  D.UI.announce('something else');
  for (let i = 0; i < 20; i++) D.UI.updateHud();
  chk('and staying low does not become a stuck alarm',
    !D.getEl('telLive').textContent.includes('Delta-v low'));
}

/* ================================================================= *
 * 5. the string table                                               *
 * ================================================================= */
console.log('--- 5. the chrome is in one table, and nothing user-facing is left inline ---');
{
  const P = boot('');
  const STR = P.STR;
  const keys = Object.keys(STR).filter(k => typeof STR[k] === 'string');
  chk('there is a string table with the chrome in it', keys.length > 45, keys.length + ' strings');
  chk('every home of user-facing text is named in one place',
    Object.keys(P.STRINGS).length >= 8 &&
    Object.keys(P.STRINGS).every(k => { const v = P.STRINGS[k](); return v && (v.length || Object.keys(v).length); }),
    Object.keys(P.STRINGS).join(', '));

  /* A dead entry is a string a translator would translate for nothing. */
  const dead = keys.filter(k => !new RegExp('STR\\.' + k + '\\b').test(scriptSrc) &&
    !new RegExp("'" + k + "'").test(scriptSrc));
  chk('no dead entries — every string in the table is actually used', dead.length === 0,
    dead.join(', '));

  /* The part that makes translation possible rather than merely tidy: word order has to be
     the translator's to change. A concatenation welds it into the source. */
  const templated = keys.filter(k => STR[k].includes('{'));
  chk('interpolated strings are templates with named placeholders, not concatenations',
    templated.length >= 12, templated.length + ' templates');
  chk('STR.f substitutes by name', P.STR.f('camera', { name: 'MOON' }) === 'Camera: MOON');
  chk('...and leaves an unknown placeholder visible instead of silently blanking it',
    P.STR.f('camera', {}) === 'Camera: {name}');
  chk('...and a missing key degrades to the key rather than to "undefined"',
    P.STR.f('noSuchKey', {}) === 'noSuchKey');

  /* THE COVERAGE CLAIM. Every literal that reaches a user-facing sink must either be in STR
     or live in one of the content tables (LEVELS, the three LESSONS arrays, JOURNEY, EXPLAIN,
     JRNL) — which are themselves registered in STRINGS, so a translator can find them. The
     content set is collected from the RUNTIME objects, not from the source, so a string that
     has been moved out of a table is caught. */
  const content = new Set();
  const walk = (v, d) => {
    if (d > 8 || v == null) return;
    if (typeof v === 'string') { content.add(v); return; }
    if (Array.isArray(v)) { v.forEach(x => walk(x, d + 1)); return; }
    if (typeof v === 'object') { for (const k in v) { try { walk(v[k], d + 1); } catch (e) {} } }
  };
  for (const k in P.STRINGS) { try { walk(P.STRINGS[k](), 0); } catch (e) {} }
  chk('the content tables really do hold the prose', content.size > 400, content.size + ' strings');

  /* Scanned over the CHROME, which is everything outside the LEVELS literal. A mission's own
     coaching ("Transfer window opening — Mars lead 44°") belongs to the mission and lives in
     its config, where a translator following STRINGS.missions will find it; hoisting it into a
     shared table would scatter one level's voice across two files. What must not survive is a
     chrome string written at the point of use, reachable only by grep. */
  const lvFrom = codeOnly.indexOf('const LEVELS=[');
  const lvTo = codeOnly.indexOf('LEVELS.forEach(L=>{ L.mu=');   // the μ assignment, just below the literal
  chk('the LEVELS literal was located, so the scan below really is scanning the chrome',
    lvFrom > 0 && lvTo > lvFrom);
  const chromeSrc = codeOnly.slice(0, lvFrom) + codeOnly.slice(lvTo);
  const sinks = /(?:UI\.toast|UI\.announce|this\.announce|HINTS\.show\('[a-z]+',)\(?\s*'((?:[^'\\]|\\.){6,}?)'/g;
  const inline = [];
  let m;
  while ((m = sinks.exec(chromeSrc))) {
    const s = m[1];
    if (!/[a-z]{3}/.test(s)) continue;                       // not prose: a key, a class, a glyph
    if (content.has(s) || keys.some(k => STR[k] === s)) continue;
    inline.push(s.slice(0, 58));
  }
  chk('no user-facing literal is left inline at a toast, an announcement or a hint',
    inline.length === 0, inline.slice(0, 4).join('  |  '));

  /* The strings really are the ones on screen — the table is not a parallel copy that has
     drifted from what the code writes. */
  const R = boot('?mission=5&go=1'); R.frames(4);
  R.G.over = { win: true, stars: 3 }; R.UI.showResult();
  chk('the result card reads its title out of the table',
    R.getEl('rsTitle').textContent === STR.missionComplete);
  R.G.over = { win: false, msg: 'x' }; R.UI.showResult();
  chk('...both of them', R.getEl('rsTitle').textContent === STR.missionFailed);
  const shown = R.getEl('telTitle').textContent;
  const body = shown.replace(/^ORBIT · /, '');
  chk('and the telemetry header is a template, filled with the body it is orbiting',
    shown === STR.f('orbitOf', { body: body }) && body.length > 2 && STR.orbitOf.includes('{body}'),
    shown);
}

/* ================================================================= *
 * 6. lang, and motion                                               *
 * ================================================================= */
console.log('--- 6. lang is set, and reduced motion reaches past the toast ---');
{
  /* This file has no <html> element by design — the Artifact pipeline wraps it at publish
     time — so `lang` cannot be written as an attribute and has to be set on documentElement.
     Pinned in both directions: the attribute is set, and there is still no <html> tag to
     have put it on. */
  const P = boot('');
  chk('lang is set on the document element', P.docEl.lang === 'en');
  chk('...and it had to be, because this file still has no <html> element to write it on',
    !/<html[\s>]/i.test(html.replace(/\/\*[\s\S]*?\*\//g, '')));
  chk('the page declares a viewport and a title', /<meta name="viewport"/.test(html) &&
    /<title>Orbit Academy<\/title>/.test(html));

  chk('by default the OS decides', P.SAVE.data.motion === 'auto' && P.MOTION.reduced() === false);
  const M = boot('', { media: { '(prefers-reduced-motion: reduce)': true } });
  chk('an OS asking for reduced motion is obeyed without being asked twice',
    M.MOTION.sys === true && M.MOTION.reduced() === true);
  chk('...and it marks the body, so the CSS half follows the JS half',
    M.body.classList.contains('reduceMotion'));
  const F = boot('', { media: { '(prefers-reduced-motion: reduce)': true }, seed: { motion: 'full' } });
  chk('an explicit "full" overrides the OS — for the player whose OS never asked them',
    F.MOTION.reduced() === false && !F.body.classList.contains('reduceMotion'));
  const O = boot('', { seed: { motion: 'reduce' } });
  chk('and an explicit "reduce" works on an OS that says nothing', O.MOTION.reduced() === true);
  chk('the choice is persisted beside the palette',
    (() => { const X = boot(''); X.MOTION.set('reduce'); return X.SAVE.data.motion === 'reduce'; })());

  /* Past the toast. The kickoff named the starfield and the particles specifically; the
     replay animation and the two pulsing controls are the rest of it. */
  chk('the reduced-motion rule reaches the survey pulse and the standpoint button, not just the toast',
    /body\.reduceMotion #surveyPod\.abeam #exposeBtn/.test(css) &&
    /body\.reduceMotion #nFlip\.live\{animation:none\}/.test(css) &&
    /body\.reduceMotion \*\{transition-duration/.test(css));
  chk('...and it works from the media query too, for a page whose script never ran',
    /@media \(prefers-reduced-motion: reduce\)\{[\s\S]*?#surveyPod\.abeam #exposeBtn/.test(css));

  const B = boot('?mission=2&go=1', { media: { '(prefers-reduced-motion: reduce)': true } });
  B.frames(4);
  B.G.S.x = 1; B.G.S.y = 1;                 // somewhere to throw sparks from
  B.spawnBoom();
  chk('under reduced motion a destroyed ship does not throw 30 flying sparks',
    B.G.particles.length === 0);
  const B2 = boot('?mission=2&go=1'); B2.frames(4);
  B2.G.S.x = 1; B2.G.S.y = 1; B2.spawnBoom();
  chk('...and normally it does — the suppression is conditional, not a deletion',
    B2.G.particles.length === 30);
  chk('the starfield parallax is pinned rather than the stars removed',
    /const par=MOTION\.on\(\)\?0\.00002:0;/.test(codeOnly));

  /* The replay: drawn complete instead of animated. Both tracks and the whole debrief are
     still there — the information is not what is being reduced. */
  const RP = boot('?mission=5&go=1', { media: { '(prefers-reduced-motion: reduce)': true } });
  chk('the result-screen replay is drawn finished rather than animated',
    /if\(MOTION\.reduced\(\)\)\{ this\.playing=false; this\.draw\(this\.dur\(\)\); return; \}/.test(codeOnly));
  /* §2.15: there is exactly ONE frame loop. Five call sites re-schedule it (the three labs
     return early and each re-arms), so the contract is that every one of them passes the same
     callback — a second callback is what silently replaced frame() and stopped the game. */
  const rafs = codeOnly.match(/requestAnimationFrame\((\w+)\)/g) || [];
  chk('...and every requestAnimationFrame in the file re-arms the same one loop',
    rafs.length >= 1 && rafs.every(r => r === 'requestAnimationFrame(frame)'),
    rafs.length + ' call sites: ' + [...new Set(rafs)].join(', '));
}

/* ================================================================= *
 * 7. the display screen is findable                                 *
 * ================================================================= */
console.log('--- 7. a setting nobody can find is a setting nobody has ---');
{
  const P = boot('');
  chk('◐ DISPLAY is on the title screen, before you fly',
    /id="accessBtn"[^>]*>◐ DISPLAY</.test(domHtml));
  chk('...and on the pause screen, once you are flying and can see what it changes',
    /id="psAccessBtn"[^>]*>◐ DISPLAY</.test(domHtml));
  chk('it is not another control on the bottom bar, which is already 190px of a phone (debt R5)',
    !/id="bottomBar"[\s\S]*?accessBtn[\s\S]*?<\/div>\s*<div class="hud" id="explainTip"/.test(domHtml));
  P.ACCESS.open('title');
  chk('opening it shows the screen and takes the game out of play',
    !P.getEl('accessScreen').classList.contains('hidden') && P.G.mode === 'access');
  chk('both groups are built, and both are labelled for a screen reader',
    P.getEl('palOpts').children.length === 3 && P.getEl('motOpts').children.length === 3 &&
    /id="palOpts"[^>]*aria-label="Colour palette"/.test(domHtml) &&
    /id="motOpts"[^>]*aria-label="Motion"/.test(domHtml));
  chk('each palette option shows what it does to the five colours that mean something',
    P.getEl('palOpts').children.every(o => (o.innerHTML.match(/<i style="background:#/g) || []).length === 5));
  P.getEl('palOpts').children[1].onclick();
  chk('choosing one applies it, marks it, and says so',
    P.PAL.name === 'cb' && P.getEl('palOpts').children[1].getAttribute('aria-checked') === 'true' &&
    P.getEl('palOpts').children[0].getAttribute('aria-checked') === 'false' &&
    P.getEl('telLive').textContent.includes('Palette'));
  P.ACCESS.close();
  chk('DONE goes back where it came from', P.G.mode === 'title' &&
    !P.getEl('titleScreen').classList.contains('hidden'));
  const Q = boot(''); Q.ACCESS.open('paused'); Q.ACCESS.close();
  chk('...including back into a paused flight rather than out to the title',
    Q.G.mode === 'paused' && !Q.getEl('pauseScreen').classList.contains('hidden'));
  /* The screen has to be part of the one screen funnel, or it will not hide when something
     else opens — the bug that a twelfth screen in an eleven-screen list would produce. */
  chk('it is in UI.showScreen’s list, so anything else opening closes it',
    (() => { const X = boot(''); X.ACCESS.open('title'); X.UI.showScreen('levelScreen');
      return X.getEl('accessScreen').classList.contains('hidden'); })());
  /* And the promise the screen makes about the rest of the game has to be true. */
  chk('the screen tells the truth: nothing in the game is told by colour alone',
    domHtml.includes('Nothing in this game is told by colour alone'));
}

/* ================================================================= *
 * 8. the glass diet and the marker mirror (Payoff P4)               *
 * ================================================================= */
console.log('\n--- 8. the glass diet (R5) and the marker mirror (R10) ---');
{
  /* Coarse pointer: the warp pod's seven secondary controls fold behind ···. The
     disclosure follows the ▾ ALL chip's grammar — aria-expanded on the trigger, focus in
     on open and back on close, ESC closes — and the sheet joins the HUD's inert list. */
  const P = boot('?mission=5&go=1', { media: { '(pointer:coarse)': true } });
  const btn = P.getEl('moreBtn'), sheet = P.getEl('moreSheet');
  chk('a coarse pointer folds the seven secondary controls into the sheet',
    P.GLASS.folded === true && sheet.children.length === 7 &&
    P.GLASS.FOLD.every(id => sheet.children.includes(P.getEl(id))),
    sheet.children.map(c => c.id).join(','));
  chk('the ··· trigger is a named button carrying the disclosure grammar in the markup',
    TAGS.moreBtn === 'button' &&
    /id="moreBtn"[^>]*aria-expanded="false"[^>]*aria-controls="moreSheet"/.test(domHtml) &&
    /id="moreBtn"[^>]*aria-label="[^"]+"/.test(domHtml));
  P.GLASS.toggle(true);
  chk('opening shows the sheet, flips aria-expanded, and moves focus into it',
    sheet.style.display === 'flex' && btn.getAttribute('aria-expanded') === 'true' &&
    P.active() === sheet.children[0]);
  chk('ESC closes it and hands focus back to the trigger',
    P.key('Escape') === true && P.GLASS.open === false && sheet.style.display === 'none' &&
    btn.getAttribute('aria-expanded') === 'false' && P.active() === btn);
  P.GLASS.toggle(true);
  P.fire('moreSheet', 'click', { target: sheet.children[2] });
  chk('a tapped control closes the sheet behind itself', P.GLASS.open === false);
  chk('the sheet is on the inert list — a screen makes it unreachable like any HUD layer',
    P.UI.INERT.includes('moreSheet'));
  /* Fine pointer: nothing folds, at any width — the committed desktop design stands. */
  const D = boot('?mission=5&go=1');
  chk('a fine pointer folds nothing — the desktop bar is the committed design',
    D.GLASS.folded === false && D.getEl('moreSheet').children.length === 0);
}
{
  /* The marker mirror: every annotation the renderer draws on the trajectory, as srOnly
     text — carrying exactly the prediction's own markers, emptying when they do, and
     reading the rival from G.rival (the render pass's named home), never a second
     computation. */
  chk('the mirror region ships srOnly in the markup, and is not a live region',
    /id="trkMirror" class="srOnly"/.test(domHtml) && !/id="trkMirror"[^>]*aria-live/.test(domHtml));
  const P = boot('?mission=5&go=1');
  P.frames(30);
  const mir = P.getEl('trkMirror');
  const bits = P.G.pred.aps.map(a => a.type + ' ' + P.fmtKm(a.alt));
  chk('the mirror carries exactly the prediction\'s own markers',
    bits.length > 0 && bits.every(b => mir.textContent.includes(b)),
    mir.textContent.slice(0, 90));
  P.G.over = { win: true }; P.frames(12);       // past the 140 ms HUD cadence
  chk('…and empties when the flight is over', mir.textContent === '');
  const N = boot('?mission=14&go=1');
  N.frames(30);
  chk('a no-prediction mission mirrors nothing — empty, not stale',
    N.getEl('trkMirror').textContent === '');
  const R = boot('?mission=2&go=1');
  R.G.rival = { tag: 'RIVAL', label: 'THE SHARED RUN', x: 0, y: 0, t: 0, done: false,
    track: { pts: [0, 7000, 0, 900, 7000, 100], tEnd: 900 } };
  R.frames(3);
  chk('the rival line reads G.rival, the render pass\'s named home',
    R.getEl('trkMirror').textContent.includes('RIVAL') &&
    R.getEl('trkMirror').textContent.includes(R.fmtMET(R.G.rival.t)),
    R.getEl('trkMirror').textContent);
}

console.log(ok ? '\nACCESS: ALL PASS' : '\nACCESS: FAILURES');
process.exit(ok ? 0 : 1);
