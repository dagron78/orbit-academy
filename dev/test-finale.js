#!/usr/bin/env node
/* Headless test for SLICE 6 — the finale: the Epilogue screen, the campaign-completion
 * state, and a full-campaign playthrough from the title to "complete".
 *
 * Three parts:
 *   1. The Epilogue beat + screen — a real terminal beat (no coming placeholders left),
 *      substantial house-voice prose that names the open questions, the completion stats,
 *      the Journal-as-reading-list link, and the back/close routing. Visiting it sets the
 *      campaign-complete flag.
 *   2. The full campaign, played through from a fresh save via the title screen: walk the
 *      Journey's own nextUp() from the first beat to the last, completing each through its
 *      real hook, and require it to reach the complete state with every beat done and the
 *      Epilogue last. This is the guarantee that no beat is unreachable or stalls.
 *   3. Debt D2 — a Journey-launched level routes its result-screen NEXT to the Journey,
 *      while a grid launch keeps the old n+1 convenience.
 *
 * Usage: node test-finale.js  ->  FINALE: ALL PASS
 */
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
  '\n;globalThis.__F={JOURNEY,JRNL,WELL,HOLE,WAND,G,SAVE,LEVELS,UI,startLevel,endLevel};\n';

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
  const sb = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sb.globalThis = sb; sb.self = sb; sb.top = sb;
  vm.createContext(sb);
  vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' });
  return { ...sb.__F, els, store };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ================= 1. the Epilogue beat + screen ================= */
console.log('--- 1. the Epilogue screen ---');
let P;
try { P = boot(); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { JOURNEY, JRNL, G, SAVE, UI } = P;

const flat = JOURNEY.flat();
const epi = flat[flat.length - 1];
chk('the campaign ends on a real Epilogue beat, no coming placeholders left',
  epi.kind === 'epilogue' && flat.filter(b => b.kind === 'coming').length === 0);
chk('a fresh save has not seen the epilogue', SAVE.data.epilogueSeen === false && !JOURNEY.isDone(epi));

G.demo = true;                       // keep startDemo from re-arming visuals in the stub
JOURNEY.openEpilogue();
chk('opening the epilogue enters epilogue mode and shows the screen', G.mode === 'epilogue');
chk('…and marks the campaign seen — the completion flag, persisted',
  SAVE.data.epilogueSeen === true && JSON.parse(P.store['orbit-academy-v1']).epilogueSeen === true &&
  JOURNEY.isDone(epi));
const body = P.els.epiBody._html;
chk('the epilogue prose is substantial and in the house voice (no lorem)',
  body.length > 400 && !/lorem/i.test(body), body.length + ' chars');
chk('…and names the open questions the campaign set up',
  /dark matter/i.test(body) && /Hawking/i.test(body) && /gravitational waves/i.test(body) &&
  /Le Verrier|Uranus/i.test(body));
chk('a save that has flown almost nothing is not told it "flew the whole story"',
  !/flown the whole story/.test(body) && /This is where the story ends/.test(body));
chk('…and the {lead} slot never leaks', !body.includes('{lead}'));
chk('…and points at the next instruments listening (LISA, pulsar timing)',
  /LISA/.test(body) && /pulsar/i.test(body));
chk('with minds missing, the epilogue nudges at the locked Journal cards',
  body.includes('still locked'));
JRNL.DATA.forEach(d => JRNL.unlock(d.k)); JOURNEY.buildEpilogue();
chk('…and with every mind collected, the nudge stands down',
  !P.els.epiBody._html.includes('still locked'));
chk('the completion stats render (stops flown + minds collected)',
  /^\d+ \/ \d+ stops flown$/.test(P.els.epiStops.textContent) &&
  /^\d+ \/ \d+ minds collected$/.test(P.els.epiMinds.textContent),
  P.els.epiStops.textContent + ' · ' + P.els.epiMinds.textContent);

// the Journal is the reading list, and it returns HERE (not to the title)
P.els.epiJournalBtn.onclick();
chk('the reading-list button opens the Journal from the epilogue', G.mode === 'journal' && JRNL.from === 'epilogue');
P.els.jBackBtn.onclick();
chk('…and closing the Journal returns to the epilogue, not the title', G.mode === 'epilogue');
P.els.epiBackBtn.onclick();
chk('the epilogue BACK returns to the Journey', G.mode === 'journey');

/* ================= 2. the whole campaign, played through ================= */
console.log('\n--- 2. full-campaign playthrough (title → complete) ---');
const Q = boot();
Q.G.demo = false;
// since the "Front Door" slice a fresh save's big button flies (The Fall); the Journey has its
// own title-screen door, and that is the one a campaign playthrough starts from
Q.els.journeyBtn.onclick();
chk('the title screen’s Journey door opens the Journey on a fresh save', Q.G.mode === 'journey');

function complete(b) {
  if (b.kind === 'level') { Q.startLevel(Q.LEVELS.find(l => l.n === b.n)); Q.endLevel(true); }
  else if (b.kind === 'well') { Q.WELL.open(); Q.WELL.setLesson(Q.WELL.LESSONS.length - 1); Q.WELL.close(); }
  // hole beats go through the real Journey launch: Act V segments complete by reaching
  // their boundary lesson (holeMax/until); the EHT reprise completes by being visited
  else if (b.kind === 'hole') { Q.JOURNEY.launch(b);
    if (b.until !== undefined) Q.HOLE.setLesson(b.until);
    Q.HOLE.close(); }
  else if (b.kind === 'wander') { Q.WAND.open(); Q.WAND.setLesson(Q.WAND.LESSONS.length - 1); Q.WAND.close(); }
  else if (b.kind === 'epilogue') { Q.JOURNEY.openEpilogue(); }
}
let steps = 0, stalled = false, last = null;
const walked = [];
while (Q.JOURNEY.nextUp() && steps < 40) {
  const b = Q.JOURNEY.nextUp();
  walked.push(b.kind === 'level' ? ('L' + b.n) : b.kind);
  complete(b); last = b; steps++;
  if (!Q.JOURNEY.isDone(b)) { stalled = true; break; }   // a completion that doesn't stick would loop forever
}
chk('no beat stalled — every completion registered as done', !stalled);
chk('the campaign plays through to completion from a fresh save',
  Q.JOURNEY.nextUp() === null && Q.SAVE.data.epilogueSeen === true);
chk('the last stop flown was the Epilogue', last && last.kind === 'epilogue');
chk('every non-coming beat is done at the end',
  Q.JOURNEY.flat().filter(b => b.kind !== 'coming').every(b => Q.JOURNEY.isDone(b)));
// every beat is a distinct stop: Act V is three holeMax segments, the Act VI EHT
// reprise has its own ehtSeen — NEXT STOP visits every one, and the count is DERIVED
// from the act table (33 as of P6), never quoted.
chk('the walk visited every beat exactly once — 3 Act V segments + the reprise included',
  steps === Q.JOURNEY.flat().length && walked.filter(k => k === 'hole').length === 4,
  steps + ' steps: ' + walked.join(' '));
chk('every act got its completion mark along the way',
  Object.keys(Q.SAVE.data.acts).length === 6);
Q.JOURNEY.open();
chk('the completed Journey reads campaign-complete and celebrates',
  Q.els.jnyNextBtn.textContent === '✦ REVISIT THE EPILOGUE' && !Q.els.jnyNextBtn.disabled &&
  /complete\./.test(Q.els.jnyNote.textContent) && /reading list/.test(Q.els.jnyNote.textContent));
// the campaign completes on beats, not cards — the walk skips intermediate lab lessons, so
// it collects the mission + last-lesson minds (not every card; that is test-journal's job).
Q.JOURNEY.openEpilogue();
const NB = Q.JOURNEY.flat().length;
chk('the epilogue reflects the campaign it just closed (all stops flown, minds counted)',
  new RegExp('^' + NB + ' / ' + NB + ' stops flown$').test(Q.els.epiStops.textContent) &&
  Object.keys(Q.JRNL.got()).length > 0, Q.els.epiStops.textContent + ' · ' + Q.els.epiMinds.textContent);

/* ================= 3. debt D2 — the result NEXT respects the Journey ================= */
console.log('\n--- 3. D2: the result screen NEXT follows the Journey, not n-order ---');
const D = boot();
D.G.demo = false;
// a Journey launch of Mission 01: through the real briefing → launch path
D.JOURNEY.launch(D.JOURNEY.flat().find(b => b.kind === 'level' && b.n === 1));
D.els.launchBtn.onclick();
chk('a Journey launch is remembered as a Journey run', D.G.journeyRun === true);
D.endLevel(true); D.UI.showResult();
chk('its result NEXT advances the Journey (fixing the old dead-end), not grid n+1',
  D.els.rsNextBtn.dataset.journey === '1' && /NEXT STOP/.test(D.els.rsNextBtn.textContent),
  D.els.rsNextBtn.textContent);
// a plain grid launch of the same mission keeps the old n+1 NEXT
D.G.fromJourney = false; D.UI.openBriefing(D.LEVELS.find(l => l.n === 1)); D.els.launchBtn.onclick();
chk('a grid launch is not a Journey run', D.G.journeyRun === false);
D.endLevel(true); D.UI.showResult();
chk('…and its result NEXT is the grid n+1, not a Journey hop',
  D.els.rsNextBtn.dataset.journey !== '1' && /NEXT MISSION/.test(D.els.rsNextBtn.textContent));

console.log(ok ? '\nFINALE: ALL PASS' : '\nFINALE: SOME FAILED');
process.exitCode = ok ? 0 : 1;
