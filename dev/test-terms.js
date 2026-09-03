#!/usr/bin/env node
/* Headless test for FIRST WORDS (debt R19, field report 5 Aug 2026: "define terms before
 * we use them").
 *
 * The rule, pinned three ways:
 *
 *  1. THE CONTENT RULE — walk the text a player actually meets, in the order they meet it
 *     (the cold-open mission chain AND the Journey's beat order, both DERIVED from the
 *     shipped configs, never hard-coded), and require that the first unit in which a term
 *     of art appears also carries — or is preceded by a unit that carries — its
 *     plain-language definition. A term used before its definition fails with the unit
 *     named.
 *  2. THE CHROME RULE — the HUD's abbreviations are taught by Explain Mode, so Explain
 *     Mode must (a) cover them and (b) be announced at the FIRST screen that shows a
 *     readout — any first level start, not Mission 01 — and Δv must define itself at the
 *     first briefing that prices anything in it.
 *  3. THE WORKSHOP RULE — the designer's form defines its vocabulary ON the form
 *     (#dsGloss) and keys its rows into the EXPLAIN registry.
 *
 * Usage: node test-terms.js  ->  TERMS: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, textAlign: 'left', lineWidth: 1, font: '',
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
    _on: {}, _attrs: {}, _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { k._parent = this; this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, closest() { return null; },
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); },
    removeEventListener() {}, setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; },
    scrollIntoView() {}, getContext: () => ctxStub(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null, focus() {}, blur() {} };
}

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const domHtml = html.match(/<\/style>([\s\S]*)<script>/)[1];
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__T={G,LEVELS,SAVE,UI,ROUTE,JOURNEY,WELL,HOLE,WAND,EXPLAIN,STR,HINTS,' +
  'startLevel,WORK,DSGN};\n';

function boot(url, seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const u = String(url || ''), hashAt = u.indexOf('#');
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
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error, RegExp,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  return { ...sb.__T, els, store, getEl: id => doc.getElementById(id) };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* Every string a config object carries, joined — briefs, objectives, tips, predict cards,
   tutorial steps, lesson bodies. Functions are skipped: this is the text a player READS. */
function textOf(o, depth) {
  if (depth > 6 || o === null || o === undefined) return '';
  if (typeof o === 'string') return o + ' ';
  if (typeof o !== 'object') return '';
  let s = '';
  for (const k of Object.keys(o)) { try { s += textOf(o[k], (depth || 0) + 1); } catch (e) {} }
  return s;
}

const P = boot('');
const { LEVELS, JOURNEY, WELL, HOLE, WAND, EXPLAIN } = P;

/* ---------------- the two player paths, derived ---------------- */
function levelUnit(L) { return { id: 'L' + L.n + ' ' + L.name, text: textOf(L) }; }
function lessonUnits(tag, LESSONS) {
  return LESSONS.map((l, i) => ({ id: tag + ' lesson ' + (i + 1) + ' "' + (l.name || '') + '"', text: textOf(l) }));
}
// The cold open: START FLYING -> the cannon (-4) -> One Special Speed (-1) -> Flight School -> the grid.
const gridPath = [];
for (const n of [-4, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22])
  gridPath.push(levelUnit(LEVELS.find(l => l.n === n)));
// The Journey: acts in order — chapter prose first, then each beat's own text.
const jnyPath = [];
for (const act of JOURNEY.ACTS) {
  jnyPath.push({ id: 'Act ' + act.roman + ' chapter', text: (act.title || '') + ' ' + (act.chapter || '') });
  let holeDone = false;
  for (const b of act.beats) {
    if (b.kind === 'level') jnyPath.push(levelUnit(LEVELS.find(l => l.n === b.n)));
    else if (b.kind === 'wander') jnyPath.push(...lessonUnits('WANDERER', WAND.LESSONS));
    else if (b.kind === 'well') jnyPath.push(...lessonUnits('WELL', WELL.LESSONS));
    else if (b.kind === 'hole' && !holeDone) { jnyPath.push(...lessonUnits('HORIZON', HOLE.LESSONS)); holeDone = true; }
    else if (b.kind === 'epilogue') jnyPath.push({ id: 'Epilogue', text: JOURNEY.EPILOGUE_HTML || '' });
  }
}
chk('both player paths derive from the shipped configs',
  gridPath.length >= 21 && jnyPath.length > 25 && gridPath.every(u => u.text.length > 40),
  gridPath.length + ' grid units, ' + jnyPath.length + ' journey units');

/* ---------------- 1. the content rule ---------------- */
console.log('\n--- 1. no term of art before its plain-language definition ---');
/* Each term: where it first APPEARS must carry, or be preceded by a unit that carries, the
   GLOSS — the definition in plain words. The gloss patterns are the definitions the content
   actually ships; a "helpful" rewording that drops the definition fails here. */
const TERMS = [
  { t: 'apoapsis',    re: /apoapsis/i,        gloss: /highest point|high point|top of the oval/i },
  { t: 'periapsis',   re: /periapsis/i,       gloss: /low(est)? point|low side/i },
  { t: 'apogee',      re: /apogee/i,          gloss: /old word is apogee|highest point/i },
  { t: 'prograde',    re: /prograde/i,        gloss: /direction of travel|along your velocity|the way you.?re (already )?going|forward/i },
  { t: 'eccentricity',re: /eccentricity/i,    gloss: /round(ed)?|stretch|circle/i },
  { t: 'delta-v',     re: /Δv|delta-v/i,      gloss: /change in velocity/i },
  { t: 'Hohmann',     re: /Hohmann/,          gloss: /cheapest (road|ellipse)|ellipse that kisses both|two burns?/i },
  { t: 'maneuver node', re: /maneuver node/i, gloss: /plan a burn|click.*path|drops a maneuver node/i },
  { t: 'Lagrange',    re: /Lagrange/i,        gloss: /balance|cancel|parking spot|equilibrium/i },
  { t: 'epicycle',    re: /epicycle/i,        gloss: /circle (riding )?(up)?on (a|another) circle|circle upon circle/i },
  { t: 'retrograde',  re: /retrograde/i,      gloss: /backwards?|reverse|westward|opposite|against your direction/i },
  { t: 'ecliptic',    re: /ecliptic/i,        gloss: /sky.?s path|path (of|across) the sky|sun.?s (yearly )?path/i },
  // ---- P6 vocabulary (the campaign's largest single batch — the kickoff's own warning) ----
  { t: 'drag',        re: /atmospheric drag|drag (loss|losses|pass|passes|model)|drag steals/i,
                      gloss: /friction|steals energy|air has taken|push(ing)? (straight )?against/i },
  { t: 'max-Q',       re: /max-?q|dynamic pressure/i, gloss: /density × speed|½ρv²/i },
  { t: 'gravity turn',re: /gravity turn(?!s? you)/i, gloss: /lets? gravity bend|gravity itself bend/i },
  { t: 'gravity loss',re: /gravity loss/i,    gloss: /gravity quietly takes|spent (fighting|holding)|pointed up/i },
  { t: 'aerobraking', re: /aerobrak/i,        gloss: /braking bought with heat|air do the braking|converts? .{0,20}energy into heat/i },
  { t: 'ion engine',  re: /ion (engine|drive|propulsion)/i, gloss: /weight of a sheet of paper|whisper|thousandths of a gravity/i },
  { t: 'bi-elliptic', re: /bi-elliptic/i,     gloss: /three burns|out far beyond the target/i },
  { t: 'Oberth',      re: /Oberth/,           gloss: /mov(es?|ing) fastest|buys most|deep in the well/i },
  /* ---- the Event Horizon lab's vocabulary. Added 3 Sep 2026: the rule was being enforced
     against a table that named none of it, and "escape speed" — the term lab lesson 1 is
     built on, and the one its ESCAPE SPEED row is called after — turned out to be used four
     times and defined nowhere in the game. The lab also opens straight off the title screen,
     so a player can meet all of this with no campaign behind them. ---- */
  /* The gloss must define escape SPEED, not merely "escaping": the Well lab's "no coming
     back" sits earlier in the Journey and was silently satisfying this, which is why the
     un-glossed original survived a mutation run before the pattern was tightened. */
  { t: 'escape speed',  re: /escape speed/i,
                        gloss: /speed you would have to leave at|speed .{0,20}never fall back/i },
  { t: 'photon sphere', re: /photon sphere/i,  gloss: /only distance where light|light itself can circle/i },
  { t: 'ISCO',          re: /\bISCO\b/,        gloss: /innermost stable circular orbit/i },
  { t: 'Schwarzschild radius', re: /r<sub>s<\/sub>|\br_?s\b(?! *=)/i,
                        gloss: /radius he found carries his name|red ring is that radius/i },
  { t: 'time dilation', re: /time dilation/i,  gloss: /clock|runs slow|rate/i },
  { t: 'tidal',         re: /tidal (force|stretch)|spaghettif/i,
                        gloss: /pulled harder|stretch|difference (in|between) the pull/i },
];
/* A third and fourth path, added 3 Sep 2026. Both labs open STRAIGHT off the title screen —
   they are in the EXPLORE row — so a player can meet every word in them with no campaign
   behind them at all. Walking them alone is the strongest form of the rule: each lab has to
   define its own vocabulary rather than lean on prose the player may never have seen. This is
   how "escape speed" hid: the Well lab's "no coming back" sat earlier in the JOURNEY and
   silently covered a term the Horizon lab never defined. */
const labPaths = [
  ['well lab opened cold', lessonUnits('WELL', WELL.LESSONS)],
  ['horizon lab opened cold', lessonUnits('HORIZON', HOLE.LESSONS)],
  ['wanderer opened cold', lessonUnits('WANDERER', WAND.LESSONS)],
];
for (const [pathName, units] of [['cold open', gridPath], ['journey', jnyPath], ...labPaths]) {
  for (const T of TERMS) {
    const fi = units.findIndex(u => T.re.test(u.text));
    if (fi < 0) continue;                    // the path never uses the term — nothing owed
    const defined = units.slice(0, fi + 1).some(u => T.gloss.test(u.text));
    chk('[' + pathName + '] "' + T.t + '" is defined at or before its debut', defined,
      'debut: ' + units[fi].id);
  }
}

/* ---------------- 2. the chrome rule ---------------- */
console.log('\n--- 2. the HUD\'s abbreviations are taught, and the teacher is announced first ---');
{
  const NEED = ['ap', 'pe', 'alt', 'vel', 'dv', 'warp', 'met', 'ecc'];
  const missing = NEED.filter(k => !EXPLAIN[k] || !EXPLAIN[k].tip || EXPLAIN[k].tip.length < 30);
  chk('every core readout abbreviation carries a real EXPLAIN entry', missing.length === 0,
    missing.length ? 'missing: ' + missing.join(',') : NEED.length + ' entries checked');
  chk('MET is wired on the clock itself', /id="met" data-explain="met"/.test(domHtml));
  chk('Δv\'s tip is a definition, not a restatement', /change in velocity/i.test(EXPLAIN.dv.tip));
}
{
  /* The Explain hint fires at the FIRST level start of ANY kind — a brand-new player's
     first screen with a readout is The Fall, not Mission 01. */
  const A = boot('?basics=1&go=1');
  chk('the explain hint fires at the very first flight — a tutorial, not Mission 01',
    !!(A.SAVE.data.hints && A.SAVE.data.hints.explain),
    JSON.stringify(A.SAVE.data.hints));
  const B = boot('?mission=5&go=1');
  chk('…and at a deep-linked mission just the same', !!(B.SAVE.data.hints && B.SAVE.data.hints.explain));
}
{
  /* Δv defines itself the first time a briefing prices anything in it. */
  const A = boot('?basics=4');               // One Special Speed's briefing: first Δv budget
  chk('the Δv hint fires at the first briefing that shows a budget',
    !!(A.SAVE.data.hints && A.SAVE.data.hints.dv), JSON.stringify(A.SAVE.data.hints));
  const B = boot('?basics=1');               // The cannon: no engine, no budget — no hint
  chk('…and not at an engine-less briefing, where there is nothing to define',
    !(B.SAVE.data.hints && B.SAVE.data.hints.dv));
  chk('the hint really is a definition', /change in velocity/i.test(P.STR.hintDv));
}

/* ---------------- 3. the workshop rule ---------------- */
console.log('\n--- 3. the workshop defines its vocabulary on the form ---');
{
  chk('#dsGloss ships in the markup and defines all four terms of art',
    /id="dsGloss"/.test(domHtml) &&
    /APOAPSIS<\/b>:[^·]*high\s*point/i.test(domHtml) &&
    /PERIAPSIS<\/b>:[^·]*low point/i.test(domHtml) &&
    /ECCENTRICITY<\/b>:[^·]*stretched/i.test(domHtml) &&
    /delta-v[^·]*change in velocity/i.test(domHtml));
  const W = boot('');
  W.WORK.open('title');
  const rows = W.WORK.rows;
  const keyed = Object.keys(rows).map(k => {
    const lab = rows[k].children && rows[k].children[0];
    return [k, lab && lab.getAttribute && lab.getAttribute('data-explain')];
  });
  const withKeys = keyed.filter(([k, e]) => e);
  const badKeys = withKeys.filter(([k, e]) => !W.EXPLAIN[e]);
  chk('the form\'s field and goal labels key into the EXPLAIN registry',
    withKeys.length >= 5 && badKeys.length === 0,
    withKeys.map(([k, e]) => k + '→' + e).join(' '));
  // the goal row's key follows the goal's kind
  W.WORK.setGoal(0, 'k', 'ecc');
  const g0 = W.WORK.rows.g0.children[0];
  chk('a goal row\'s key follows its kind', g0.getAttribute('data-explain') === 'ecc');
}

console.log(ok ? '\nTERMS: ALL PASS' : '\nTERMS: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
