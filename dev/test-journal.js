#!/usr/bin/env node
/* Headless test for the ACADEMY JOURNAL: card data integrity, every card reachable
   through a real unlock hook, unlock/persist/toast flow, and the grid screen.
   Usage: node test-journal.js -> JOURNAL: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

let clock = 0;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over', textAlign: 'left',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }), getImageData: () => ({ data: [] }) };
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
  '\n;globalThis.__J={JRNL,KEP,WELL,HOLE,WAND,G,SAVE,LEVELS,startLevel,endLevel,checkEvents};\n';
const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame,
  setTimeout: () => 0, clearTimeout() {}, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { JRNL, KEP, WELL, HOLE, WAND, G, SAVE, LEVELS, startLevel, endLevel, checkEvents } = sandbox.__J;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

// ---- data integrity ----
chk('18 minds, all fields present', JRNL.DATA.length === 18 &&
  JRNL.DATA.every(d => d.k && d.n && d.y && d.init && d.hint && d.note && d.q));
chk('card keys are unique', new Set(JRNL.DATA.map(d => d.k)).size === JRNL.DATA.length);
/* A level may carry more than one card since the cannon folded Galileo's dropped ball and
   Newton's own thought experiment into one lesson, so a mapping is a card OR a list. */
const cardsOf = v => [].concat(v);
chk('every mission-card mapping points at a real card and level',
  Object.entries(JRNL.MISSION_CARDS).every(([n, k]) =>
    cardsOf(k).every(c => JRNL.DATA.some(d => d.k === c)) && LEVELS.some(l => l.n === Number(n))));
// every card is reachable: mission hooks + the tool/lab hooks wired in code
const hooked = new Set([...Object.values(JRNL.MISSION_CARDS).flatMap(cardsOf),
  'kepler', 'oberth', 'noether', 'schwarzschild', 'einstein', 'hawking', 'kondratyuk',
  'copernicus', 'tycho', 'galileo']);   // galileo: the cannon's first landing, in checkEvents()
chk('every card has an unlock path', JRNL.DATA.every(d => hooked.has(d.k)),
  JRNL.DATA.filter(d => !hooked.has(d.k)).map(d => d.k).join(',') || 'all reachable');

// ---- unlock flow ----
chk('journal starts empty', Object.keys(JRNL.got()).length === 0);
// winning a mapped level unlocks its mind
/* The fold must not cost a card, and the two minds must not share one hint: Galileo is the
   first landing (the shot beside the dropped ball), Newton is the orbit that wins the lesson. */
startLevel(LEVELS.find(l => l.n === -4));
G.S.flags.down = true; G.rest = false; checkEvents();
chk('the cannon’s first landing unlocks Galileo — before the lesson is won',
  JRNL.got().galileo === true && !JRNL.got().newton);
endLevel(true);
chk('winning Newton’s Cannon unlocks Newton', JRNL.got().newton === true);
chk('no two locked cards share a hint', new Set(JRNL.DATA.map(d => d.hint)).size === JRNL.DATA.length);
chk('…and it persists to localStorage', JSON.parse(store['orbit-academy-v1']).journal.newton === true);
const toasts = els.toasts.children.map(c => c.textContent).join(' | ');
chk('unlock announces itself with a toast', toasts.includes('Newton'), toasts);
// tool + lab hooks
KEP.on = false; KEP.toggle();
chk('first Kepler-sketch toggle unlocks Kepler', JRNL.got().kepler === true);
WELL.open(); WELL.setLesson(6);
chk('reaching the Oberth lesson unlocks Oberth', JRNL.got().oberth === true);
WELL.setLesson(WELL.LESSONS.length - 1);
chk('finishing the Well journey unlocks Noether', JRNL.got().noether === true);
WELL.close();
HOLE.open(); HOLE.setLesson(1);
chk('the horizon lesson unlocks Schwarzschild', JRNL.got().schwarzschild === true);
HOLE.setLesson(4); HOLE.setLesson(6);
chk('rosette + finale unlock Einstein and Hawking', JRNL.got().einstein === true && JRNL.got().hawking === true);
HOLE.close();
WAND.open(); WAND.setLesson(2);
chk('the standpoint lesson unlocks Copernicus', JRNL.got().copernicus === true);
WAND.setLesson(WAND.LESSONS.length - 1);
chk('finishing The Wanderer unlocks Tycho', JRNL.got().tycho === true);
WAND.close();
startLevel(LEVELS.find(l => l.n === 16)); endLevel(true);
chk('flying a full orbit in The Comet unlocks Edmond Halley', JRNL.got().halley === true);
// double-unlock is a no-op (no duplicate toasts)
const before = els.toasts.children.length;
JRNL.unlock('newton');
chk('re-unlocking is silent', els.toasts.children.length === before);

// ---- the screen ----
JRNL.open('title');
chk('journal screen opens', G.mode === 'journal');
chk('grid renders unlocked and locked cards', els.jGrid._html.includes('Isaac Newton') &&
  els.jGrid._html.includes('locked') && els.jGrid._html.includes('not yet met'));
/* Derived, not quoted: whatever this suite has actually unlocked by here is what the
   counter must say. It reads 11 since the cannon hands over Galileo and Newton together. */
const got = Object.keys(JRNL.got()).length;
chk('the count is exactly what has been unlocked, out of 18',
  els.jCount.textContent.startsWith(got + ' / 18'), els.jCount.textContent + ' vs ' + got);
JRNL.close();
chk('back returns to title', G.mode === 'title');

// The Invisible Planet (L17) unlocks Le Verrier through the same MISSION_CARDS hook in endLevel
startLevel(LEVELS.find(l => l.n === 17)); endLevel(true);
chk('finding the invisible planet unlocks Le Verrier',
  JRNL.got().leverrier === true && JRNL.DATA.some(d => d.k === 'leverrier' && /1811/.test(d.y)));

console.log(ok ? '\nJOURNAL: ALL PASS' : '\nJOURNAL: SOME FAILED');
process.exitCode = ok ? 0 : 1;
