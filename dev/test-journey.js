#!/usr/bin/env node
/* Headless test for THE JOURNEY ("A Brief History of Falling" campaign spine):
   act/beat data matches the plan table, every non-coming beat resolves to real
   content, completion derives correctly from SAVE, NEXT STOP launches the right
   thing, free-level done tracking + lab flags persist, old saves migrate clean,
   and the unlock chain survives out-of-order Journey wins.
   Usage: node test-journey.js -> JOURNEY: ALL PASS */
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
  '\n;globalThis.__J={JOURNEY,JRNL,WELL,HOLE,WAND,G,SAVE,LEVELS,UI,startLevel,endLevel};\n';

/* Boot the whole page in a fresh stub DOM. `seed` (optional) is a save object
   written to localStorage BEFORE the script runs — how we model returning players
   and old-format saves. Returns live handles + the stub element/table stores. */
function boot(seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
  const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame() { return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' });
  return { ...sandbox.__J, els, store };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ---------------- fresh save: data shape + the whole flow ---------------- */
let P;
try { P = boot(); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { JOURNEY, JRNL, WELL, HOLE, WAND, G, SAVE, LEVELS, UI, startLevel, endLevel } = P;

// --- act table matches the plan (PLAN-brief-history-of-falling.md) ---
chk('six acts, plan order', JOURNEY.ACTS.length === 6 &&
  JOURNEY.ACTS.map(a => a.key).join(',') === 'wanderers,lawgivers,clockwork,engineers,crack,modern');
chk('acts carry title, era, and real chapter prose (no lorem, substantial)',
  JOURNEY.ACTS.every(a => a.title && a.era && a.chapter && a.chapter.length > 400 && !/lorem/i.test(a.chapter)));
const beatsOf = k => JOURNEY.ACTS.find(a => a.key === k).beats;
const lvSeq = k => beatsOf(k).filter(b => b.kind === 'level').map(b => b.n).join(',');
/* Act I is the overture and carries the one beat that is pure Copernicus. Newton's cannon
   moved to Act II when it absorbed the old Basics 1-3, which is where Newton belongs and
   what Act II's own chapter text has always promised: "fly the cannonball, find the one
   special speed, finish Flight School". */
chk('Act I: The Wanderer, and no lesson that is not its own',
  beatsOf('wanderers')[0].kind === 'wander' && lvSeq('wanderers') === '');
chk('Act II: the cannon, One Special Speed, then Flight School', lvSeq('lawgivers') === '-4,-1,0');
chk('…and Act II\'s chapter still describes exactly the beats it now holds',
  /cannonball[\s\S]*one special speed[\s\S]*Flight School/i.test(
    JOURNEY.ACTS.find(a => a.key === 'lawgivers').chapter));
chk('Act III: The Comet (slice 4) then The Invisible Planet (slice 5) — both real level beats',
  beatsOf('clockwork').length === 2 && lvSeq('clockwork') === '16,17' &&
  beatsOf('clockwork')[1].kind === 'level' &&
  LEVELS.find(l => l.n === 17).name === 'The Invisible Planet');
chk('Act IV: Energy Well first, the Launchpad opener (P6), M1–5, the bi-elliptic, M6–7, M14 after M7, then M8–10',
  beatsOf('engineers')[0].kind === 'well' && lvSeq('engineers') === '18,1,2,3,4,5,19,6,7,14,8,9,10');
const segs = beatsOf('crack');
chk('Act V: the Event Horizon Lab as three contiguous story stops covering all 7 lessons',
  segs.length === 3 && segs.every(b => b.kind === 'hole' && b.lesson !== undefined && b.until !== undefined && !b.eht) &&
  segs[0].lesson === 0 && segs.every((b, i) => i === 0 || b.lesson === segs[i - 1].until) &&
  segs[2].until === HOLE.LESSONS.length - 1);
chk('Act VI: M11–12, aerobraking + the ion spiral (P6), M13, DART (P6), EHT reprise, then the real Epilogue beat',
  lvSeq('modern') === '11,12,20,21,13,22' &&
  beatsOf('modern').some(b => b.kind === 'hole' && b.eht) &&
  beatsOf('modern')[beatsOf('modern').length - 1].kind === 'epilogue');

// --- every non-coming beat resolves to something real ---
chk('every level beat resolves to a real level', JOURNEY.flat().filter(b => b.kind === 'level')
  .every(b => LEVELS.some(l => l.n === b.n)));
chk('hole lesson beats point at a real lesson', JOURNEY.flat().filter(b => b.kind === 'hole' && b.lesson !== undefined)
  .every(b => b.lesson >= 0 && b.lesson < HOLE.LESSONS.length));
const eht = JOURNEY.flat().find(b => b.eht);
chk('the EHT reprise targets the EHT lesson', /event horizon telescope|eht|picture/i.test(
  HOLE.LESSONS[eht.lesson].name + ' ' + HOLE.LESSONS[eht.lesson].body), HOLE.LESSONS[eht.lesson].name);
chk('every playable level except the sandbox appears exactly once',
  LEVELS.filter(l => l.n !== 15).every(l => JOURNEY.flat().filter(b => b.kind === 'level' && b.n === l.n).length === 1));
chk('no coming placeholders remain — the campaign is fully built out',
  JOURNEY.flat().filter(b => b.kind === 'coming').length === 0,
  'Epilogue shipped in slice 6; every beat is now real');
chk('the Epilogue is the single terminal beat, labelled and last',
  JOURNEY.flat().filter(b => b.kind === 'epilogue').length === 1 &&
  JOURNEY.flat()[JOURNEY.flat().length - 1].kind === 'epilogue' &&
  /Epilogue/.test(JOURNEY.flat()[JOURNEY.flat().length - 1].label));
chk('the wander beat resolves to the shipped mode',
  JOURNEY.flat().filter(b => b.kind === 'wander').length === 1 && WAND.LESSONS.length > 0);

// --- save shape ---
chk('fresh save carries done/wellDone/holeDone/wanderDone/ehtSeen/holeMax/acts defaults',
  typeof SAVE.data.done === 'object' && SAVE.data.wellDone === false && SAVE.data.holeDone === false &&
  SAVE.data.wanderDone === false && SAVE.data.ehtSeen === false &&
  SAVE.data.holeMax === -1 && typeof SAVE.data.acts === 'object');

// --- next-up on a fresh save ---
chk('fresh save: next up is The Wanderer (Act I now opens the campaign)',
  JOURNEY.nextUp() && JOURNEY.nextUp() === beatsOf('wanderers')[0]);

// --- the screen ---
G.demo = true; // keep startDemo from re-arming in stubs
JOURNEY.open();
chk('START-path screen opens in journey mode', G.mode === 'journey');
const tl = P.els.jnyTimeline._html;
chk('timeline renders all six act titles', ['THE WANDERERS','THE LAWGIVERS','THE CLOCKWORK','THE ENGINEERS','THE CRACK','THE MODERN SKY']
  .every(t => tl.includes(t)));
chk('timeline renders chapter prose, mission rows, and the Epilogue beat', tl.includes('Copernicus') && tl.includes('First Leap') &&
  tl.includes('The Energy Well') && tl.includes('The Open Questions'));
chk('next beat is highlighted; every not-yet beat is open (only "coming" beats are disabled)',
  tl.includes('jnyBeat next') && tl.includes('jnyBeat skip') && !tl.includes('lockd') &&
  (tl.match(/<button[^>]*disabled/g) || []).every(t => t.includes('coming')));
chk('NEXT STOP button names the next beat', P.els.jnyNextBtn.textContent.includes('The Wanderer') && !P.els.jnyNextBtn.disabled);
chk('progress note counts stops', /^0 \/ \d+ stops/.test(P.els.jnyNote.textContent), P.els.jnyNote.textContent);

// --- NEXT STOP launches the right things headlessly ---
JOURNEY.launch(JOURNEY.nextUp());
chk('NEXT STOP on the wander beat opens The Wanderer', G.mode === 'wander');
WAND.close();
JOURNEY.launch(JOURNEY.flat().find(b => b.n === -4));
chk('a level beat opens its briefing', G.mode === 'brief' && G.pendingLevel && G.pendingLevel.n === -4);
P.els.bfBackBtn.onclick();
chk('briefing BACK returns to the journey (not the grid)', G.mode === 'journey');
JOURNEY.launch(JOURNEY.flat().find(b => b.kind === 'well'));
chk('a well beat opens the Energy Well Lab', G.mode === 'well');
WELL.close();
JOURNEY.launch(segs[0]);
chk('an Act V segment opens the lab at its lesson without touching ehtSeen',
  G.mode === 'hole' && HOLE.lesson === 0 && SAVE.data.ehtSeen === false);
HOLE.close();
chk('…and a Journey-launched lab closes back to the Journey, not the title', G.mode === 'journey');
HOLE.open(); HOLE.setLesson(segs[0].until); HOLE.close();
chk('reaching a segment boundary completes that stop only (holeMax semantics)',
  JOURNEY.isDone(segs[0]) && !JOURNEY.isDone(segs[1]) && SAVE.data.holeMax === segs[0].until);
JOURNEY.launch(eht);
chk('the EHT beat opens the Event Horizon Lab at its lesson', G.mode === 'hole' && HOLE.lesson === eht.lesson);
chk('…and visiting the reprise completes it via its OWN flag (holeDone untouched)',
  SAVE.data.ehtSeen === true && JOURNEY.isDone(eht) && SAVE.data.holeDone === false &&
  JSON.parse(P.store['orbit-academy-v1']).ehtSeen === true);
HOLE.close();

// --- completion: free levels via endLevel, missions via stars, labs+wander via flags ---
G.demo = false;
WAND.open(); WAND.setLesson(WAND.LESSONS.length - 1); WAND.close();
chk('finishing The Wanderer sets wanderDone', SAVE.data.wanderDone === true &&
  JOURNEY.isDone(JOURNEY.flat().find(b => b.kind === 'wander')));
chk('completing an act\'s last beat celebrates the act — once, persisted in SAVE.data.acts',
  SAVE.data.acts.wanderers === true &&
  P.els.toasts.children.some(c => /ACT I — THE WANDERERS/.test(c.textContent)));
JOURNEY.launch(JOURNEY.flat().find(b => b.n === -4));   // the walk continues from the stop launched
startLevel(LEVELS.find(l => l.n === -4)); endLevel(true);
chk('winning a free level records it in SAVE.data.done', SAVE.data.done['l-4'] === true);
chk('…and persists', JSON.parse(P.store['orbit-academy-v1']).done['l-4'] === true);
chk('…and the beat now reads done, next moves on (cannon → One Special Speed)',
  JOURNEY.isDone(JOURNEY.flat().find(b => b.n === -4)) && JOURNEY.nextUp().n === -1);
WELL.open(); WELL.setLesson(WELL.LESSONS.length - 1); WELL.close();
chk('finishing the Well journey sets wellDone', SAVE.data.wellDone === true &&
  JOURNEY.isDone(JOURNEY.flat().find(b => b.kind === 'well')));
HOLE.open(); HOLE.setLesson(HOLE.LESSONS.length - 1); HOLE.close();
chk('finishing the Horizon journey sets holeDone — completing every Act V segment',
  SAVE.data.holeDone === true && segs.every(b => JOURNEY.isDone(b)));

// --- unlock chain survives an out-of-order Journey win (M14 after M07) ---
SAVE.data.unlocked = 8; // grid state after winning M07
startLevel(LEVELS.find(l => l.n === 14)); endLevel(true);
chk('journey-early M14 win records stars but does not blow the unlock chain open',
  (SAVE.data.stars.l14 || 0) > 0 && SAVE.data.unlocked === 8);
SAVE.data.unlocked = 14; // grid state after winning M13
startLevel(LEVELS.find(l => l.n === 14)); endLevel(true);
chk('in-order M14 win advances the chain to the NEXT GRADED mission — 18, across the free story levels (P6)',
  SAVE.data.unlocked === 18);

// --- free play must not regress ---
P.els.jnyGridBtn.onclick();
chk('FREE FLIGHT routes to the level grid', G.mode === 'levels' && P.els.levelGrid.children.length === LEVELS.length);
chk('every mission card is open, even past the unlock chain (unlocked=' + SAVE.data.unlocked + ')',
  LEVELS.some(L => !L.free && L.n > SAVE.data.unlocked) && P.els.levelGrid.children.every(b => !b.disabled));

// --- journal reads chronologically ---
JRNL.DATA.forEach(d => JRNL.unlock(d.k));
JRNL.build();
const jg = P.els.jGrid._html;
chk('journal default order is chronological (Galileo → … → Hawking)',
  jg.indexOf('Galileo') < jg.indexOf('Johannes Kepler') &&
  jg.indexOf('Johannes Kepler') < jg.indexOf('Isaac Newton') &&
  jg.indexOf('Isaac Newton') < jg.indexOf('Leonhard Euler') &&
  jg.indexOf('Katherine Johnson') < jg.indexOf('Stephen Hawking'));

/* ---------------- old save (pre-journey shape): migration + the hint ---------------- */
const OLD = { unlocked: 6, stars: { l1: 3, l2: 2, l3: 3, l4: 1, l5: 2 }, best: { l1: 900 },
  muted: false, explain: true, kepler: true, journal: { kepler: true }, hints: { explain: true } };
const Q = boot(OLD);
chk('old save loads clean and gains the new keys',
  typeof Q.SAVE.data.done === 'object' && Q.SAVE.data.wellDone === false && Q.SAVE.data.holeDone === false &&
  Q.SAVE.data.ehtSeen === false &&   // mid-campaign: no ehtSeen migration — the reprise still lies ahead
  Q.SAVE.data.unlocked === 6 && Q.SAVE.data.stars.l1 === 3 && Q.SAVE.data.explain === true);
chk('old save: mission completion derives from existing stars',
  Q.JOURNEY.isDone(Q.JOURNEY.flat().find(b => b.n === 1)) && !Q.JOURNEY.isDone(Q.JOURNEY.flat().find(b => b.n === 6)));
chk('old save: next up is the first thing they never finished (The Wanderer)',
  Q.JOURNEY.nextUp().kind === 'wander');
const toasts = Q.els.toasts.children.map(c => c.textContent).join(' | ');
chk('returning player gets the one-time Journey hint at load', toasts.includes('THE JOURNEY'), toasts);
chk('…persisted so it never repeats', JSON.parse(Q.store['orbit-academy-v1']).hints.journey === true);
chk('a returning player’s title screen is unchanged — START TRAINING, 🍎 basics, no extra door',
  Q.els.startBtn.textContent === 'START TRAINING' &&
  Q.els.journeyBtn.style.display === 'none' && Q.els.basicsBtn.style.display === '');
Q.els.startBtn.onclick();
chk('START TRAINING still opens the Journey for a returning player', Q.G.mode === 'journey');
chk('old save renders the journey with earned stars shown', Q.els.jnyTimeline._html.includes('★★★') &&
  /^5 \/ \d+ stops/.test(Q.els.jnyNote.textContent), Q.els.jnyNote.textContent);

/* ---------------- brand-new player: no hint, journey is simply the default ---------------- */
const R = boot();
// (the toasts stub is created lazily — untouched means no toast ever fired)
chk('brand-new player gets no journey hint', !R.els.toasts || !R.els.toasts.children.length);
/* The cold open (slice "Front Door"): a player with no progress is flying on the first click —
   START FLYING launches The Fall — and the Journey keeps its own door on the title screen.
   A returning player's START TRAINING still opens the Journey (asserted below). */
chk('a brand-new title screen says START FLYING and shows the Journey door',
  R.els.startBtn.textContent === '▶ START FLYING' &&
  R.els.journeyBtn.style.display === '' && R.els.basicsBtn.style.display === 'none');
R.els.startBtn.onclick();
chk('START FLYING drops a brand-new player straight into The Fall',
  R.G.mode === 'brief' && R.G.pendingLevel && R.G.pendingLevel.n === -4);
R.els.journeyBtn.onclick();
chk('the Journey door on the title screen opens the Journey', R.G.mode === 'journey');
/* START FLYING is a Journey launch of the cannon (Act II), so the walk goes FORWARD from it.
   It used to be "first unfinished stop", which sent a new player from the cannon straight
   back to The Wanderer in Act I — the review's "NEXT STOP points backwards". */
chk('START FLYING is a Journey launch: the walk now continues from the cannon',
  R.SAVE.data.jFrom === R.JOURNEY.flat().findIndex(b => b.n === -4));
R.startLevel(R.G.pendingLevel); R.endLevel(true);
chk('after a new player\'s cannon, NEXT STOP is One Special Speed — forward, not back to Act I',
  R.JOURNEY.nextUp().n === -1, R.JOURNEY.beatName(R.JOURNEY.nextUp()));
R.JOURNEY.open();
chk('the Wanderer they skipped stays open on the timeline: ◦ mark, clickable, not locked',
  /class="jnyBeat skip" data-i="0">/.test(R.els.jnyTimeline._html) &&
  !/class="jnyBeat skip" data-i="0" disabled/.test(R.els.jnyTimeline._html));
R.els.basicsBtn.onclick();
chk('the 🍎 basics button goes on to the next unflown gravity lesson',
  R.G.mode === 'brief' && R.G.pendingLevel.n === -1);

/* ---------------- everything done (incl. the Epilogue) → journey complete state ---------------- */
/* A campaign finished BEFORE P6 shipped is finished no longer — five new stops exist,
   and the honest state is a reopened Journey, not a stale COMPLETE banner. Pinned first;
   the complete-state checks below then use a save that really has flown everything. */
{
  const OLDDONE = { unlocked: 15, stars: {}, done: {}, wellDone: true, holeDone: true, wanderDone: true, epilogueSeen: true, ehtSeen: true };
  for (let n = 1; n <= 14; n++) OLDDONE.stars['l' + n] = 3;
  for (const n of [-4, -3, -2, -1, 0, 16, 17]) OLDDONE.done['l' + n] = true;
  const Y = boot(OLDDONE);
  chk('a pre-P6 "finished" campaign REOPENS at the new Act IV opener, and unlocked migrates 15→18',
    Y.JOURNEY.nextUp() !== null && Y.JOURNEY.nextUp().n === 18 && Y.SAVE.data.unlocked === 18);
}
// deliberately a PRE-ehtSeen save (the reprise used to share holeDone): a finished
// campaign must migrate finished, not reopen at the EHT beat
const ALLDONE = { unlocked: 23, stars: {}, done: {}, wellDone: true, holeDone: true, wanderDone: true, epilogueSeen: true };
for (const n of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,18,19,20,21,22]) ALLDONE.stars['l' + n] = 3;
for (const n of [-4, -3, -2, -1, 0, 16, 17]) ALLDONE.done['l' + n] = true;   // 16 The Comet, 17 The Invisible Planet
const Z = boot(ALLDONE);
chk('pre-ehtSeen finished campaign migrates finished (ehtSeen granted at load)',
  Z.SAVE.data.ehtSeen === true);
chk('…its six acts are seeded complete at load, silently (no ACT toast in arrears)',
  Object.keys(Z.SAVE.data.acts).length === 6 &&
  !Z.els.toasts.children.some(c => /ACT [IV]+ —/.test(c.textContent)));
chk('all stops flown (Epilogue seen): nextUp is null', Z.JOURNEY.nextUp() === null);
Z.JOURNEY.open();
chk('a finished campaign\'s button is live and revisits the ending, not a dead ★ COMPLETE',
  !Z.els.jnyNextBtn.disabled && Z.els.jnyNextBtn.textContent === '✦ REVISIT THE EPILOGUE');
Z.els.jnyNextBtn.onclick();
chk('…and it opens the Epilogue', Z.G.mode === 'epilogue');
chk('the complete-state note celebrates the finish', /complete\./.test(Z.els.jnyNote.textContent) &&
  /reading list/.test(Z.els.jnyNote.textContent), Z.els.jnyNote.textContent);

// An act finished by a MISSION win is cheered on the result card (the toast was drawn under
// it at z 8 vs 20 and blurred out). A lab finish has no result card and keeps its toast (above).
{
  const Q = boot({ unlocked: 1, stars: {}, best: {}, wanderDone: true,
    done: { 'l-4': true, 'l-1': true }, acts: { wanderers: true } });
  Q.startLevel(Q.LEVELS.find(l => l.n === 0)); Q.endLevel(true);
  chk('an act closed by a mission win rides on its result card, not a toast under it',
    /ACT II — THE LAWGIVERS/.test(Q.G.over.cheer || '') &&
    !Q.els.toasts.children.some(c => /ACT II/.test(c.textContent)), Q.G.over.cheer);
}

console.log(ok ? '\nJOURNEY: ALL PASS' : '\nJOURNEY: SOME FAILED');
process.exitCode = ok ? 0 : 1;
