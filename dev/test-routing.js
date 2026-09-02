#!/usr/bin/env node
/* Headless test for THE FRONT DOOR (slice 1 of PLAN-reach.md) — deep links, embed mode,
   and the cold open.

   The suite boots the whole page in a stub DOM once per URL, so every assertion is about
   what a visitor arriving at that URL actually lands on — not about ROUTE's internals.
   It re-derives its expectations from LEVELS / WELL.LESSONS / HOLE.LESSONS rather than
   hard-coding them, so a renumbered level or a new lab lesson cannot silently pass.

   Usage: node test-routing.js -> ROUTING: ALL PASS */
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
    setAttribute() {}, getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}

const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__J={ROUTE,JOURNEY,JRNL,WELL,HOLE,WAND,G,SAVE,LEVELS,UI,startLevel,endLevel};\n';

/* Boot the page at a URL. `url` is everything after the file name ('?mission=5', '#lab=well',
   '' for a bare visit); `seed` is a save written before the script runs. */
function boot(url, seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const u = String(url || '');
  const hashAt = u.indexOf('#');
  const search = hashAt < 0 ? u : u.slice(0, hashAt);
  const hash = hashAt < 0 ? '' : u.slice(hashAt);
  const docEl = elStub('html');
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {}, body: elStub('body'), documentElement: docEl };
  const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame() { return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    location: { search, hash, href: 'http://x/orbit-academy.html' + u }, URLSearchParams,
    setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' });
  // getEl (not els[id]) because the stub store is populated lazily — a screen the page never
  // touched simply does not exist yet, and "never touched" is itself a meaningful state
  return { ...sandbox.__J, els, store, docEl, getEl: id => doc.getElementById(id) };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};
const shown = (P, id) => !P.getEl(id).classList.contains('hidden');

/* A save that has been played a little — used wherever "returning player" matters. */
const PLAYED = { unlocked: 6, stars: { l1: 3, l2: 2 }, best: {}, muted: false, explain: false,
  kepler: false, journal: {}, hints: {}, done: {}, wellDone: false, holeDone: false,
  wanderDone: false, ehtSeen: false, epilogueSeen: false, holeMax: -1, acts: {} };

console.log('--- 1. no URL: the game boots exactly as before ---');
{
  const P = boot('');
  chk('a bare visit lands on the title screen', P.G.mode === 'title' && shown(P, 'titleScreen'));
  chk('ROUTE reports no deep link and no embed', P.ROUTE.deep === false && P.ROUTE.min === false);
  chk('no chromeMin class on a normal visit', !P.docEl.classList.contains('chromeMin'));
}

console.log('\n--- 2. ?mission= ---');
{
  const P = boot('?mission=5');
  chk('?mission=5 opens the briefing for the level numbered 5',
    P.G.mode === 'brief' && P.G.pendingLevel.n === 5 && shown(P, 'briefScreen'));
  chk('…and the title screen is gone', !shown(P, 'titleScreen'));
  chk('ROUTE.deep is set', P.ROUTE.deep === true);
}
{
  const P = boot('?mission=5&go=1');
  chk('?mission=5&go=1 skips the briefing and flies', P.G.mode === 'run' && P.G.L.n === 5);
}
{
  const P = boot('?mission=16');   // story levels are levels too
  chk('?mission=16 reaches The Comet',
    P.G.pendingLevel === P.LEVELS.find(l => l.n === 16) && P.G.pendingLevel.free === true);
}
/* The authorization contract, stated in PLAN-reach.md: a link opens the thing it names for a
   brand-new player, and grants nothing else. */
{
  const P = boot('?mission=12');
  const save = JSON.parse(P.store['orbit-academy-v1'] || '{}');
  chk('a deep link opens a locked mission for a brand-new player',
    P.G.mode === 'brief' && P.G.pendingLevel.n === 12);
  chk('…without raising unlocked (the grid still tells the truth)',
    P.SAVE.data.unlocked === 1 && (save.unlocked === undefined || save.unlocked === 1),
    'unlocked=' + P.SAVE.data.unlocked);
  chk('…and without inventing stars', Object.keys(P.SAVE.data.stars).length === 0);
}

console.log('\n--- 3. ?basics= and ?school ---');
{
  const basics = [1, 2, 3, 4].map(k => boot('?basics=' + k).G.pendingLevel);
  /* Basics is two lessons now: the cannon absorbed the old 1-3. The alias is FROZEN, not
     dropped, so a ?basics=2 link a teacher handed out before the fold still opens the lesson
     that contains what it named rather than dumping a class on the title screen. */
  chk('?basics=1..4 still all resolve — 1/2/3 to the cannon, 4 to One Special Speed',
    basics.map(L => L && L.n).join(',') === '-4,-4,-4,-1');
  chk('…and they are the lessons the game calls Gravity Basics',
    basics.every(L => L.tut === true && L.free === true && /GRAVITY · LESSON/.test(L.tag)));
  chk('?basics=0 and ?basics=9 route nowhere', boot('?basics=0').ROUTE.deep === false &&
    boot('?basics=9').ROUTE.deep === false);
}
{
  const P = boot('?school');
  chk('?school opens Flight School (n:0)', P.G.pendingLevel.n === 0 && P.G.pendingLevel.tut === true);
}

console.log('\n--- 4. ?lab= ---');
{
  const P = boot('?lab=well&lesson=3');
  chk('?lab=well&lesson=3 opens the Energy Well Lab on lesson 3 (1-based in the URL)',
    P.G.mode === 'well' && P.WELL.lesson === 2 && shown(P, 'wellScreen'));
  chk('…and the lab reads that lesson out of its own table',
    P.els.wStep.textContent === 'LESSON 3 OF ' + P.WELL.LESSONS.length, P.els.wStep.textContent);
}
{
  const P = boot('?lab=well');
  chk('?lab=well with no lesson opens at lesson 1', P.G.mode === 'well' && P.WELL.lesson === 0);
}
{
  const P = boot('?lab=well&lesson=999');
  chk('an out-of-range lesson clamps to the last one, it does not break',
    P.G.mode === 'well' && P.WELL.lesson === P.WELL.LESSONS.length - 1);
}
{
  const P = boot('?lab=horizon&lesson=2');
  chk('?lab=horizon&lesson=2 opens the Event Horizon Lab on lesson 2',
    P.G.mode === 'hole' && P.HOLE.lesson === 1 && shown(P, 'holeScreen'));
}
{
  const P = boot('?lab=wanderer');
  chk('?lab=wanderer opens The Wanderer', P.G.mode === 'wander' && shown(P, 'wandScreen'));
}
{
  chk('an unknown lab routes nowhere', boot('?lab=nope').ROUTE.deep === false);
}

console.log('\n--- 5. the screens ---');
{
  const P = boot('?journey');
  chk('?journey opens the Journey', P.G.mode === 'journey' && shown(P, 'journeyScreen'));
}
{
  const P = boot('?levels');
  chk('?levels opens the mission grid', P.G.mode === 'levels' && shown(P, 'levelScreen'));
}
{
  const P = boot('?journal');
  chk('?journal opens the Academy Journal', shown(P, 'journalScreen'));
}
/* The Epilogue is the campaign's completion marker. A link may show it; only play may close
   the campaign with it. */
{
  const P = boot('?epilogue');
  chk('?epilogue shows the Epilogue', P.G.mode === 'epilogue' && shown(P, 'epilogueScreen'));
  chk('…but does NOT mark the campaign complete',
    P.SAVE.data.epilogueSeen === false &&
    JSON.parse(P.store['orbit-academy-v1'] || '{}').epilogueSeen !== true);
  chk('…and does not fire the completion toast',
    !P.els.toasts || !P.els.toasts.children.some(c => /complete/i.test(c.textContent)));
}
{
  // reaching it in play still closes the campaign — the contract test-finale relies on
  const P = boot('');
  P.JOURNEY.openEpilogue();
  chk('play still closes the campaign at the Epilogue', P.SAVE.data.epilogueSeen === true);
}

console.log('\n--- 6. garbage in, title screen out ---');
{
  for (const u of ['?mission=99', '?mission=abc', '?wat=1', '?lab=', '?mission=']) {
    const P = boot(u);
    chk('"' + u + '" falls back to the title screen', P.G.mode === 'title' && P.ROUTE.deep === false);
  }
}

console.log('\n--- 7. the hash form (for hosts that strip query strings) ---');
{
  const P = boot('#mission=5');
  chk('#mission=5 works like ?mission=5', P.G.mode === 'brief' && P.G.pendingLevel.n === 5);
}
{
  const P = boot('#?lab=horizon&lesson=3');
  chk('#?lab=horizon&lesson=3 works too', P.G.mode === 'hole' && P.HOLE.lesson === 2);
}
{
  const P = boot('?mission=3#mission=9');
  chk('a real query wins over the hash', P.G.pendingLevel.n === 3);
}

console.log('\n--- 8. embed mode ---');
{
  const P = boot('?lab=well&chrome=min');
  chk('chrome=min marks the document', P.ROUTE.min === true && P.docEl.classList.contains('chromeMin'));
  chk('…and still routes', P.G.mode === 'well');
}
{
  // an embed must still be worth doing: the student keeps the star
  const P = boot('?mission=3&go=1&chrome=min');
  P.endLevel(true);
  chk('an embed still saves progress', (P.SAVE.data.stars.l3 || 0) > 0 &&
    JSON.parse(P.store['orbit-academy-v1']).stars.l3 > 0);
}
{
  const P = boot('?mission=3', PLAYED);
  chk('a deep-linked returning player is not nudged about the Journey',
    !P.els.toasts || !P.els.toasts.children.some(c => /THE JOURNEY/.test(c.textContent)));
  const Q = boot('', PLAYED);
  chk('…but the same player arriving bare still is',
    Q.els.toasts.children.some(c => /THE JOURNEY/.test(c.textContent)));
}

console.log('\n--- 9. the cold open ---');
{
  const P = boot('');
  chk('a brand-new visitor is one click from flying — START FLYING opens The Fall',
    P.els.startBtn.textContent === '▶ START FLYING' &&
    (P.els.startBtn.onclick(), P.G.mode === 'brief' && P.G.pendingLevel.n === -4));
  chk('ROUTE.isNewPlayer() is true for an untouched save', boot('').ROUTE.isNewPlayer() === true);
}
{
  const P = boot('', PLAYED);
  chk('a returning player keeps START TRAINING → the Journey',
    P.els.startBtn.textContent === 'START TRAINING' &&
    (P.els.startBtn.onclick(), P.G.mode === 'journey'));
  chk('ROUTE.isNewPlayer() is false once anything has been flown', P.ROUTE.isNewPlayer() === false);
}
{
  // a player who has only flown the free lessons has still flown: done{} counts
  const P = boot('', Object.assign({}, PLAYED, { unlocked: 1, stars: {}, done: { 'l-4': true } }));
  chk('a basics-only player is not treated as new', P.ROUTE.isNewPlayer() === false &&
    P.els.startBtn.textContent === 'START TRAINING');
}

console.log('\n--- 10. the Journey screen leads with the timeline ---');
{
  const P = boot('?journey');
  const h = P.els.jnyTimeline._html;
  const acts = h.split('<div class="jnyAct').length - 1;
  const clamped = h.split('jnyChap clamp').length - 1;
  const more = h.split('jnyMore').length - 1;
  chk('every act still renders', acts === P.JOURNEY.ACTS.length, acts + ' acts');
  chk('the act holding the next stop is open; the rest clamp behind MORE',
    clamped === acts - 1 && more === clamped, clamped + ' clamped, ' + more + ' MORE buttons');
  chk('not one word of the chapter prose is cut',
    P.JOURNEY.ACTS.every(a => h.includes(a.chapter)));
}
{
  /* Campaign complete: nothing is "next", so every act clamps — and the prose is all still
     there. The completed save is derived from the shipped act table, not hand-written, so a
     new beat cannot leave this test quietly asserting nothing. */
  const seed = boot('');
  const s = JSON.parse(JSON.stringify(PLAYED));
  s.unlocked = 99; s.epilogueSeen = true; s.wellDone = true; s.holeDone = true;
  s.wanderDone = true; s.ehtSeen = true; s.holeMax = seed.HOLE.LESSONS.length - 1;
  seed.JOURNEY.flat().forEach(b => {
    if (b.kind !== 'level') return;
    const L = seed.LEVELS.find(l => l.n === b.n);
    if (L.free) s.done['l' + b.n] = true; else s.stars['l' + b.n] = 3;
  });
  const P = boot('?journey', s);
  chk('the derived save really does finish the campaign', P.JOURNEY.nextUp() === null);
  const h = P.els.jnyTimeline._html;
  chk('a finished campaign clamps every act and keeps every word',
    h.split('jnyChap clamp').length - 1 === P.JOURNEY.ACTS.length &&
    P.JOURNEY.ACTS.every(a => h.includes(a.chapter)),
    (h.split('jnyChap clamp').length - 1) + ' clamped');
}

console.log('\n' + (ok ? 'ROUTING: ALL PASS' : 'ROUTING: SOME FAILED'));
process.exit(ok ? 0 : 1);
