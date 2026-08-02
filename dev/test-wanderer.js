#!/usr/bin/env node
/* Headless test for THE WANDERER (Act I opener — retrograde Mars, standpoint flip).
 *
 * The point of this suite is that nothing in the beat is drawn or scripted. Every
 * assertion about retrograde motion is re-derived HERE, from the game's own rails
 * (railPos) and the game's own constants, and then checked against what WAND says —
 * so a hand-tuned animation could not pass it.
 *
 * Covers: real geometry (Mars period, synodic interval, a genuinely negative
 * apparent-longitude rate around opposition and only there), the strip/map sharing
 * one sample record, the standpoint flip and its morph, per-lesson staging, journal
 * unlocks, completion persistence, and old-save migration.
 * Usage: node test-wanderer.js -> WANDERER: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

/* ---------------- stub DOM (same harness style as test-hole.js) ---------------- */
let clock = 0;
const drawCalls = { n: 0 };
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over', textAlign: 'left', font: '',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }) };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
    'fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','quadraticCurveTo',
    'bezierCurveTo','rect','fill','stroke','clip','fillText','strokeText','setLineDash','drawImage'])
    c[m] = () => { drawCalls.n++; };
  return c;
}
function elStub(id) {
  return { id, style: {}, dataset: {}, children: [], textContent: '', value: '', disabled: false, onclick: null, href: '',
    _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); },
      contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { this.children.push(k); return k; },
    removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {},
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__W={WAND,JOURNEY,JRNL,G,SAVE,UI,AU,DEG,MU_S,railPos,hyp};\n';

/* Boot the page in a fresh stub DOM. `seed` is a save written before the script runs. */
function boot(seed) {
  const els = {}, store = {};
  if (seed) store['orbit-academy-v1'] = JSON.stringify(seed);
  const doc = { getElementById(id) { return els[id] || (els[id] = elStub(id)); },
    createElement(tag) { return elStub(tag); }, addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
  let raf = null;
  const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame(cb) { raf = cb; return 1; },
    localStorage: { getItem: k => store[k] || null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    performance: { now: () => clock },
    AudioContext: undefined, webkitAudioContext: undefined };
  const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame, setTimeout: () => 0, clearTimeout() {}, console,
    Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
    navigator: { userAgent: 'node' }, globalThis: null };
  sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' });
  return { ...sandbox.__W, els, store, raf: () => raf };
}

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

let P;
try { P = boot(); }
catch (e) { console.error('FAIL  page script threw on load:\n', e); process.exit(1); }
const { WAND, JOURNEY, JRNL, G, SAVE, AU, DEG, MU_S, railPos } = P;
const DAY = 86400;
/* run the lab's own frame loop for n frames of wall-clock dt */
function frames(n, dt) { dt = dt || 1 / 60;
  for (let i = 0; i < n; i++) { clock += dt * 1000; WAND.frame(dt); } }

/* ================= 1. the geometry is real, and independently re-derived =========== */
/* Rebuild Earth and Mars from the game's own constants, NOT from WAND's helpers, and
   integrate the apparent longitude by brute force. If WAND drew its retrograde instead
   of computing it, these numbers would not agree. */
const wE = Math.sqrt(MU_S / Math.pow(AU, 3)), wM = Math.sqrt(MU_S / Math.pow(1.524 * AU, 3));
const refLam = t => {
  const ex = AU * Math.cos(wE * t), ey = AU * Math.sin(wE * t);
  const mx = 1.524 * AU * Math.cos(wM * t), my = 1.524 * AU * Math.sin(wM * t);
  return Math.atan2(my - ey, mx - ex);
};
chk('Earth and Mars ride the game\'s own rails at real radii',
  WAND.EARTH.orbitR === AU && Math.abs(WAND.MARS.orbitR / AU - 1.524) < 1e-12 &&
  WAND.ePos(0)[0] === railPos(WAND.EARTH, 0)[0] && WAND.mPos(0)[1] === railPos(WAND.MARS, 0)[1],
  'Mars ' + (WAND.MARS.orbitR / AU).toFixed(3) + ' AU');
const yrE = 2 * Math.PI / WAND.EARTH.omega / DAY, yrM = 2 * Math.PI / WAND.MARS.omega / DAY;
chk('periods match the real planets', Math.abs(yrE - 365.25) < 0.2 && Math.abs(yrM - 686.98) < 0.5,
  'Earth ' + yrE.toFixed(2) + ' d, Mars ' + yrM.toFixed(2) + ' d (real 365.25 / 686.98)');
const syn = WAND.synodic() / DAY;
chk('synodic period ≈ 780 d — the ~26-month opposition rhythm', Math.abs(syn - 779.9) < 1.5,
  syn.toFixed(1) + ' d = ' + (syn / 30.44).toFixed(1) + ' months');
chk('synodic period equals 1/(1/yrE − 1/yrM) exactly',
  Math.abs(syn - 1 / (1 / yrE - 1 / yrM)) < 1e-6);

/* sweep a full synodic period, unwrapping the apparent longitude by brute force */
const sweep = [];
{ let lon = refLam(-syn / 2 * DAY);
  for (let d = -syn / 2; d <= syn / 2; d += 0.25) {
    const raw = refLam(d * DAY);
    let dl = raw - lon % (2 * Math.PI);
    lon = WAND.unwrap(lon, raw);
    sweep.push([d, lon]); } }
const rates = [];
for (let i = 1; i < sweep.length; i++) rates.push([sweep[i][0], (sweep[i][1] - sweep[i - 1][1]) / 0.25 / DEG]);
const neg = rates.filter(r => r[1] < 0);
const retroStart = neg.length ? neg[0][0] : NaN, retroEnd = neg.length ? neg[neg.length - 1][0] : NaN;
chk('the apparent longitude rate genuinely goes NEGATIVE — Mars runs backwards',
  neg.length > 0 && Math.min(...neg.map(r => r[1])) < -0.2,
  'min rate ' + Math.min(...neg.map(r => r[1])).toFixed(3) + '°/day');
chk('retrograde lasts 60–80 days (real Mars: ~60–80)',
  retroEnd - retroStart > 60 && retroEnd - retroStart < 80,
  (retroEnd - retroStart).toFixed(1) + ' d, from T' + retroStart.toFixed(0) + ' to T+' + retroEnd.toFixed(0));
chk('...and it is centred on opposition, not somewhere arbitrary',
  Math.abs((retroStart + retroEnd) / 2) < 2, 'centre T' + ((retroStart + retroEnd) / 2).toFixed(2));
chk('outside that window the drift is always direct (eastward)',
  rates.filter(r => r[0] < retroStart - 1 || r[0] > retroEnd + 1).every(r => r[1] > 0),
  'one reversal per synodic period, no others');
const arc = Math.max(...neg.map(() => 0)) || (sweep.find(s => s[0] >= retroStart)[1] - sweep.find(s => s[0] >= retroEnd)[1]) / DEG;
chk('the backwards arc is 10–20° of sky (real oppositions: 10–20°)', arc > 10 && arc < 20, arc.toFixed(1) + '°');

/* WAND's own helpers must agree with the brute-force reference */
let worst = 0;
for (let d = -300; d <= 300; d += 3.7) {
  const t = d * DAY;
  worst = Math.max(worst, Math.abs(WAND.drift(t) - (refLam(t + 0.5 * DAY) - refLam(t - 0.5 * DAY)) / DEG));
}
chk('WAND.drift() matches an independent finite difference of the rails', worst < 1e-6,
  'worst disagreement ' + worst.toExponential(1) + '°/day');
chk('elongation is 180° at opposition and ~0° at conjunction',
  Math.abs(WAND.elong(0) - 180) < 0.01 && WAND.elong(syn / 2 * DAY) < 0.5,
  'opposition ' + WAND.elong(0).toFixed(2) + '°, conjunction ' + WAND.elong(syn / 2 * DAY).toFixed(2) + '°');
chk('Earth–Mars separation is smallest at opposition',
  WAND.sep(0) < WAND.sep(100 * DAY) && WAND.sep(0) < WAND.sep(-100 * DAY) &&
  Math.abs(WAND.sep(0) / AU - 0.524) < 0.002,
  (WAND.sep(0) / AU).toFixed(3) + ' AU at opposition vs ' + (WAND.sep(syn / 2 * DAY) / AU).toFixed(3) + ' AU at conjunction');
chk('nextOpp() lands on opposition multiples and always looks forward',
  WAND.nextOpp(-20 * DAY) === 0 && Math.abs(WAND.nextOpp(0) / DAY - syn) < 1e-6 &&
  WAND.nextOpp(10 * DAY) > 10 * DAY);

/* ================= 2. the beat: launch, staging, and the live sim ================= */
G.demo = true;
const beat = JOURNEY.ACTS[0].beats[0];
chk('the Journey placeholder is gone — Act I opens on a real beat',
  beat.kind === 'wander' && !!beat.label && !!beat.sub && !/coming soon/i.test(beat.sub), beat.kind + ' · ' + beat.sub);
chk('a fresh save starts the campaign on The Wanderer',
  JOURNEY.nextUp() === beat, JOURNEY.beatName(JOURNEY.nextUp()));
chk('launching the beat enters the mode', JOURNEY.launch(beat) && G.mode === 'wander', 'mode=' + G.mode);
chk('four lessons, each staged with a start date, a history seed and a standpoint',
  WAND.LESSONS.length === 4 && WAND.LESSONS.every(l =>
    typeof l.t0 === 'number' && l.seed > 0 && (l.stand === 0 || l.stand === 1) &&
    l.tag && l.name && l.body && l.hint && l.goal && typeof l.goal.done === 'function'));
chk('lessons with predictions have exactly one correct choice',
  WAND.LESSONS.filter(l => l.predict).length >= 1 &&
  WAND.LESSONS.filter(l => l.predict).every(l => l.predict.choices.filter(c => c.ok).length === 1 &&
    l.predict.good && l.predict.bad));
chk('the standpoint flip is gated until the lesson that teaches it',
  WAND.LESSONS.map(l => (l.flip ? 1 : 0)).join('') === '0011');
chk('renders to the canvas', (() => { const b = drawCalls.n; frames(5); return drawCalls.n - b > 500; })(),
  drawCalls.n + ' canvas ops so far');

/* lesson 1: the drift is direct, and warping forward finds the reversal */
WAND.setLesson(0);
chk('lesson 1 opens before a reversal, drifting eastward',
  WAND.t / DAY === -160 && WAND.drift(WAND.t) > 0.5 && !WAND.sawRetro,
  'T' + (WAND.t / DAY) + ', ' + WAND.drift(WAND.t).toFixed(3) + '°/day');
chk('lesson 1 starts from Earth\'s standpoint (the only one antiquity had)',
  WAND.stand === 1 && P.els.nFrameVal.textContent === 'EARTH');
chk('the flip button is disabled and says so before its lesson', P.els.nFlip.disabled === true);
WAND.speedIdx = 4;                                   // 30 d/s
frames(400);
chk('running the sky clock forward reaches the reversal — rate goes negative live',
  WAND.sawRetro && WAND.t / DAY > -40, 'now T' + (WAND.t / DAY).toFixed(0) + ', rate ' + WAND.rate.toFixed(3));
chk('...and the panel says WESTWARD / RETROGRADE while it does',
  (() => { WAND.setLesson(0); WAND.t = -5 * DAY; frames(2); WAND.hud();
    return /WESTWARD/.test(P.els.nDir.innerHTML) && /RETROGRADE/.test(P.els.nDir.innerHTML) &&
      P.els.nDir.classList.contains('retro'); })(), P.els.nDir.innerHTML.replace(/<[^>]*>/g, ' '));
chk('...and DIRECT again once it is over',
  (() => { WAND.t = 200 * DAY; frames(2); WAND.hud();
    return /EASTWARD/.test(P.els.nDir.innerHTML) && !P.els.nDir.classList.contains('retro'); })());
chk('the goal checklist names what to watch and ticks when it happens',
  /SLOW, STOP, AND TURN AROUND/.test(P.els.nGoal.textContent) && P.els.nGoal.classList.contains('done'),
  P.els.nGoal.textContent);

/* the strip and the map are one record */
WAND.setLesson(1);
chk('lesson 2 seeds real history — the loop is already drawn from past rail states',
  WAND.pts.length > 200 && Math.abs((WAND.t - WAND.pts[0][0]) / DAY - 420) < 3,
  WAND.pts.length + ' samples spanning ' + ((WAND.t - WAND.pts[0][0]) / DAY).toFixed(0) + ' d');
chk('every logged sample is the true apparent longitude at its own timestamp (mod 2π)',
  WAND.pts.every(p => { const turns = (p[1] - refLam(p[0])) / (2 * Math.PI);
    return Math.abs(turns - Math.round(turns)) < 1e-9; }),
  'strip and map read the same integrated state, ' + WAND.pts.length + ' samples checked');
chk('the seeded record contains a genuine reversal (a decreasing stretch)',
  WAND.pts.some((p, i) => i > 0 && p[1] < WAND.pts[i - 1][1]),
  WAND.pts.filter((p, i) => i > 0 && p[1] < WAND.pts[i - 1][1]).length + ' backwards samples');
{ const n0 = WAND.pts.length, t0 = WAND.t; frames(120);
  chk('running the clock extends the same record forward, trimmed to its window',
    WAND.pts.length > n0 && WAND.t > t0 && (WAND.t - WAND.pts[0][0]) / DAY <= WAND.KEEPD + 5,
    n0 + ' → ' + WAND.pts.length + ' samples'); }
chk('answering the Copernicus wager card marks the lesson-2 goal',
  (() => { const wrap = P.els.nChoices; const right = wrap.children.find(c => /Earth<\/b> overtakes/.test(c.innerHTML));
    if (!right) return false; right.onclick(); WAND.hud();
    return WAND.predicted && P.els.nGoal.classList.contains('done') && /CALLED IT/.test(P.els.nVerdict.textContent); })(),
  P.els.nVerdict.textContent);

/* ================= 3. the standpoint flip ================= */
WAND.setLesson(2);
chk('lesson 3 is the flip lesson: button live, still standing on Earth',
  P.els.nFlip.disabled === false && P.els.nFlip.classList.contains('live') && WAND.stand === 1 && !WAND.sawFlip);
chk('lesson 3 opens mid-retrograde, so the flip lands on the thing being explained',
  WAND.drift(WAND.t) < 0, 'T' + (WAND.t / DAY) + ', ' + WAND.drift(WAND.t).toFixed(3) + '°/day');
const tAtFlip = WAND.t, lonAtFlip = WAND.lonNow, sepAtFlip = WAND.sep(WAND.t);
WAND.flip();
chk('the flip flips the standpoint', WAND.stand === 0 && WAND.sawFlip &&
  P.els.nFrameVal.textContent === 'THE SUN');
chk('...the flip changes only the viewpoint — time, sky and geometry are untouched',
  WAND.t === tAtFlip && WAND.lonNow === lonAtFlip && WAND.sep(WAND.t) === sepAtFlip,
  'λ and separation identical across the flip');
chk('...and the map morphs continuously rather than cutting',
  (() => { frames(6); const mid = WAND.blend; frames(200);
    return mid > 0.05 && mid < 0.95 && WAND.blend === 0; })(), 'blend 1 → 0 over ~1.7 s, no cut');
chk('...the goal ticks and the pulse stops',
  P.els.nGoal.classList.contains('done') && !P.els.nFlip.classList.contains('live'), P.els.nGoal.textContent);
WAND.flip();
frames(200);
chk('flipping back returns to Earth — it is a toggle, not a one-way cutscene',
  WAND.stand === 1 && WAND.blend === 1 && P.els.nFrameVal.textContent === 'EARTH');
chk('the flip is refused on lessons that have not unlocked it',
  (() => { WAND.setLesson(0); const before = WAND.stand; WAND.flip(); return WAND.stand === before; })());

/* ================= 4. the schedule lesson ================= */
WAND.setLesson(3);
chk('lesson 4 opens well before an opposition, from the Sun\'s standpoint',
  WAND.stand === 0 && WAND.t / DAY === -140 && WAND.oppTarget === 0 && !WAND.sawOpp,
  'opposition ' + (-WAND.t / DAY) + ' d ahead');
WAND.speedIdx = 5;
frames(300);
chk('warping ahead catches the opposition on schedule', WAND.sawOpp && WAND.t >= 0,
  'now T+' + (WAND.t / DAY).toFixed(0));
chk('...and the reversal came with it', WAND.sawRetro);
chk('the panel reports the recurrence interval it just demonstrated',
  /OPPOSITION TO OPPOSITION/.test(P.els.nTable.innerHTML) && /78\d d/.test(P.els.nTable.innerHTML) &&
  /25\.6 MONTHS/.test(P.els.nTable.innerHTML));
chk('the side panel links out to the Field Guide section', /#retrograde$/.test(P.els.nDocs.href), P.els.nDocs.href);

/* ================= 5. layout: nothing renders off the canvas ================= */
/* This mode draws two stacked regions and labels both. There is no browser here, so
   instead we record every coordinate render() emits and check the geometry — across
   window sizes, lessons, and both standpoints. Catches labels sliding off the edge
   (the sight-line caption used to, in Sun view on narrow windows). */
{
  const seen = { text: [], region: [], badR: 0 };
  const rec = { pts: [], texts: [], bad: false };
  const probe = (() => {
    const grad = { addColorStop() {} };
    const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, globalCompositeOperation: 'source-over', textAlign: 'left', font: '',
      createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => null,
      measureText: t => ({ width: String(t).length * 6 }), getImageData: () => ({ data: [] }) };
    for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect',
      'beginPath','closePath','arcTo','ellipse','quadraticCurveTo','bezierCurveTo','rect','fill','stroke',
      'clip','strokeText','setLineDash','drawImage','strokeRect','moveTo','lineTo']) c[m] = () => {};
    c.fillRect = () => {};
    c.arc = (x, y, r) => { if (r < 0) rec.bad = true; };
    c.fillText = (s, x, y) => rec.texts.push([x, y, String(s)]);
    return c;
  })();
  const realCtx = WAND.g; WAND.g = probe;
  for (const [w, h] of [[1440, 900], [1920, 1080], [2560, 1080], [1180, 820], [820, 1180], [390, 780]]) {
    WAND.W = w; WAND.H = h;
    for (let li = 0; li < WAND.LESSONS.length; li++) {
      WAND.setLesson(li);
      for (const stand of [1, 0]) {
        WAND.stand = stand; WAND.blend = stand;
        rec.texts.length = 0; WAND.render();
        const skyH = Math.max(150, Math.min(232, h * 0.30));
        const offs = rec.texts.filter(t => t[0] < 0 || t[0] > w - 8 || t[1] < 8 || t[1] > h);
        if (offs.length) seen.text.push(w + 'x' + h + ' L' + (li + 1) + ' ' + (stand ? 'EARTH' : 'SUN') +
          ': "' + offs[0][2].slice(0, 24) + '" @' + offs[0][0].toFixed(0) + ',' + offs[0][1].toFixed(0));
        if (!rec.texts.some(t => t[1] < skyH) || !rec.texts.some(t => t[1] >= skyH))
          seen.region.push(w + 'x' + h + ' L' + (li + 1) + ' ' + (stand ? 'EARTH' : 'SUN'));
        if (rec.bad) seen.badR++;
      }
    }
  }
  WAND.g = realCtx; WAND.W = 1440; WAND.H = 900;
  chk('no label renders off-canvas at any window size, lesson or standpoint',
    seen.text.length === 0, seen.text.slice(0, 3).join(' | ') || '48 renders checked, 390px → 2560px wide');
  chk('both regions stay labelled — the sky strip and the overhead map',
    seen.region.length === 0, seen.region.slice(0, 3).join(' | ') || 'every render labels both');
  chk('no negative-radius arcs (bodies survive extreme aspect ratios)', seen.badR === 0);
}

/* ================= 6. journal, completion, persistence ================= */
chk('Copernicus and Tycho are real cards with attested quotes and unlock hints',
  ['copernicus', 'tycho'].every(k => { const d = JRNL.DATA.find(x => x.k === k);
    return d && d.q && d.note && d.hint && /Wanderer/.test(d.hint); }));
chk('Copernicus unlocked at the standpoint lesson', !!SAVE.data.journal.copernicus);
chk('Tycho unlocked by reaching the last lesson', !!SAVE.data.journal.tycho);
chk('the journal stays chronological with the two new minds at the front',
  (() => { const order = JRNL.DATA.slice().sort((a, b) => parseInt(a.y) - parseInt(b.y)).map(d => d.k);
    JRNL.build(); const g = P.els.jGrid._html;
    return order[0] === 'copernicus' && order[1] === 'tycho' && order[2] === 'galileo' &&
      /Nicolaus Copernicus/.test(g) && /Tycho Brahe/.test(g); })(),
  '1473 → 1546 → 1564, both rendered unlocked');
chk('reaching the last lesson sets the done flag', SAVE.data.wanderDone === true);
chk('...and it persists to localStorage', JSON.parse(P.store['orbit-academy-v1']).wanderDone === true);
chk('...so the Journey beat now reads done and the campaign moves on',
  JOURNEY.isDone(beat) && JOURNEY.nextUp() !== beat && JOURNEY.nextUp().n === -4,
  'next: ' + JOURNEY.beatName(JOURNEY.nextUp()));
WAND.close();
chk('a Journey-launched exit returns to the Journey, not the title', G.mode === 'journey');
WAND.open();
chk('re-entering the beat works (finished stops replay freely)', G.mode === 'wander');
WAND.close();
chk('a free-play (direct) exit still returns to the title screen', G.mode === 'title');

/* ---- old saves: migrate clean, and the beat is correctly NOT done ---- */
{ const old = boot({ unlocked: 6, stars: { l1: 3, l2: 2 }, best: {}, muted: false, journal: { newton: true } });
  chk('an old save (no wanderDone key) loads clean and gains the default',
    old.SAVE.data.wanderDone === false && old.SAVE.data.unlocked === 6 && old.SAVE.data.stars.l1 === 3);
  const b2 = old.JOURNEY.ACTS[0].beats[0];
  chk('...the beat reads not-done for that player, so the Journey offers it first',
    old.JOURNEY.isDone(b2) === false && old.JOURNEY.nextUp() === b2);
  old.G.demo = true; old.JOURNEY.open();
  chk('...and the timeline renders it as a real, clickable stop (no COMING SOON)',
    /jnyBeat next/.test(old.els.jnyTimeline._html) && /The Wanderer/.test(old.els.jnyTimeline._html) &&
    !/The Wanderer<small>[^<]*COMING SOON/.test(old.els.jnyTimeline._html));
  chk('...and NEXT STOP names it', /The Wanderer/.test(old.els.jnyNextBtn.textContent), old.els.jnyNextBtn.textContent);
}
{ const done = boot({ unlocked: 1, stars: {}, best: {}, wanderDone: true });
  chk('a save that already finished it keeps the beat done across reloads',
    done.JOURNEY.isDone(done.JOURNEY.ACTS[0].beats[0]) === true); }

console.log(ok ? '\nWANDERER: ALL PASS' : '\nWANDERER: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
