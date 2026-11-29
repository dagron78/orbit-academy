// Scripted beginner flying the Gravity Basics lessons (n:-4..-1) through the game's own
// physics + level data, replicating checkEvents' objective semantics (sticky/needsPrev).
const C = require('./core.js');
const { LEVELS, adaptDt, rk4, elements, hyp, MU_E, R_E, CANNON } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });
const L = n => LEVELS.find(l => l.n === n);
const res = [];
function report(name, ok, detail) {
  res.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}

// Emulates the game's substep loop: lock attitude, thrust along att, objective flow, fail().
// controller(S, done) -> {thrust?, lock?} decides what the "player" does each step.
function runLesson(lv, controller, tMax) {
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy,
    att: st.att !== null && st.att !== undefined ? st.att : Math.atan2(st.vy, st.vx),
    lock: st.lock || null, dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
  const done = lv.objectives.map(() => false);
  const order = [];
  while (S.t < tMax) {
    const act = controller(S, done) || {};
    if (act.lock !== undefined) S.lock = act.lock;
    if (S.lock) { const va = Math.atan2(S.vy, S.vx); S.att = S.lock === 'pro' ? va : va + Math.PI; }
    const thr = !!act.thrust && S.dvLeft > 0;
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), thr ? 0.35 : 2);
    let tv = null;
    if (thr) { tv = [Math.cos(S.att) * lv.accel, Math.sin(S.att) * lv.accel];
      const used = Math.min(lv.accel * dt, S.dvLeft); S.dvLeft -= used; S.dvUsed += used; }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    if (lv.tick) lv.tick(S, lv, done);
    let all = lv.objectives.length > 0;
    lv.objectives.forEach((o, i) => {
      if (o.needsPrev && !done[i - 1]) { all = false; return; }
      const ok = o.test(S, lv);
      if (ok && !done[i]) { done[i] = true; order.push(i); }
      else if (!ok && done[i] && !o.sticky) done[i] = false;
      if (!done[i]) all = false;
    });
    if (all) return { win: true, S, order };
    const f = lv.fail ? lv.fail(S, lv) : null;
    if (f) return { win: false, S, order, failMsg: f };
    const bAlt = lv.burnupAlt !== undefined ? lv.burnupAlt : 70;
    if (hyp(S.x, S.y) - R_E < bAlt) return { win: false, S, order, failMsg: 'burnup' };
  }
  return { win: false, S, order, failMsg: 'timeout' };
}
const seq = order => order.every((v, i) => v === i);

// ---- structure guards ----
(function () {
  const lessons = [-4, -1].map(L);
  report('both Gravity lessons exist, free+tut, titled', lessons.every(l => l && l.free && l.tut && l.tutTitle));
  report('missions n:1..12 untouched in count', [...Array(12)].every((_, i) => L(i + 1)));
  report('Flight School n:0 now has 9 steps (6 classic + 3 maneuver-node)', L(0) && L(0).objectives.length === 9);
  /* The n values are deliberately non-contiguous now (-4 then -1): One Special Speed kept
     its own save key rather than being renumbered onto one another lesson already owned. */
  report('the basics chain reaches Flight School and the grid', [-4, -1, 0].every(n => L(n)) && L(1));
  report('the cannon has no engine at all — the muzzle is the only input',
    L(-4).dv === 0 && L(-4).accel === 0 && L(-4).cannon === true);
  const pure = lessons.every(l => l.objectives.every(o => !String(o.test).includes('G.')));
  report('lesson objectives are pure-state (no G refs, headless-safe)', pure);
})();

/* ---- Lesson 1: Newton's Cannon — three SHOTS, not one flight ----------------------------
   The fold's whole risk is that a beat gets lost, so this re-derives all three from the
   game's own rk4 rather than trusting the level: a slow shot must land, a faster one must
   land far, and one must stop landing. Each shot is its own sim, exactly as CANNON.fire()
   makes it, and the beats have to survive across them or the objectives can never complete. */
(function () {
  const lv = L(-4);
  CANNON.reset();
  const fire = v => {
    CANNON.set(v);
    const st = lv.setup();
    const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, flags: {} };
    for (let i = 0; i < 400000; i++) {
      const dt = adaptDt(lv, S.x, S.y, S.t);
      const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
      lv.tick(S, lv);
      if (S.flags.down || S.flags.orbited) break;
    }
    return S;
  };
  report('the muzzle dial clamps to its own range', (() => {
    CANNON.set(-99); const lo = CANNON.v; CANNON.set(1e6); const hi = CANNON.v;
    return lo === CANNON.MIN && hi === CANNON.MAX;
  })(), `${CANNON.MIN}–${CANNON.MAX} km/s`);
  /* SHIFT walks the dial in whole km/s. The payoff is 2.00 -> ~8.00 and on the fine grid
     alone that is 24 presses of one key, which is what made it feel slow. */
  report('SHIFT is a coarse step, and coarse is a whole multiple of fine', (() => {
    CANNON.set(2.0); CANNON.nudge(1, false); const fine = CANNON.v;
    CANNON.set(2.0); CANNON.nudge(1, true);  const coarse = CANNON.v;
    return fine === 2 + CANNON.STEP && coarse === 2 + CANNON.COARSE &&
      CANNON.COARSE > CANNON.STEP && Math.abs(CANNON.COARSE % CANNON.STEP) < 1e-9;
  })(), `fine +${CANNON.STEP}, coarse +${CANNON.COARSE} km/s`);
  report('…and a coarse walk never knocks the dial off the fine grid', (() => {
    CANNON.set(CANNON.MIN);
    for (let i = 0; i < 12; i++) CANNON.nudge(1, true);
    const offGrid = Math.abs(CANNON.v / CANNON.STEP - Math.round(CANNON.v / CANNON.STEP));
    return CANNON.v === CANNON.MAX && offGrid < 1e-9;
  })(), 'MIN -> MAX in ' + Math.ceil((CANNON.MAX - CANNON.MIN) / CANNON.COARSE) + ' coarse presses');
  report('the whole range is reachable in far fewer presses than before', (() => {
    const fineN = Math.ceil((CANNON.MAX - CANNON.MIN) / CANNON.STEP);
    const coarseN = Math.ceil((CANNON.MAX - CANNON.MIN) / CANNON.COARSE);
    return coarseN * 3 <= fineN;
  })(), Math.ceil((CANNON.MAX - CANNON.MIN) / CANNON.STEP) + ' fine vs ' +
        Math.ceil((CANNON.MAX - CANNON.MIN) / CANNON.COARSE) + ' coarse');
  CANNON.reset();

  const slow = fire(1.0);
  const drS = Math.round(CANNON.downrange(slow));
  report('shot 1 (slow) lands — the old Lesson 1 beat, now caused by the player',
    slow.flags.down === true && CANNON.beats.fell === true, `${drS} km downrange`);
  report('…and Galileo\'s dropped ball still falls straight beside it',
    !!slow.flags.g && Math.abs(slow.flags.g.x) < 1,
    slow.flags.g ? `ghost x=${slow.flags.g.x.toFixed(2)} km` : 'no ghost');
  report('one slow shot is NOT enough — the far beat stays unearned',
    CANNON.beats.far === false && CANNON.beats.orbit === false);

  const far = fire(6.0);
  const drF = Math.round(CANNON.downrange(far));
  report('shot 2 (faster) lands much farther — the old Lesson 2 beat',
    far.flags.down === true && CANNON.beats.far === true && drF > drS * 3,
    `${drS} km -> ${drF} km`);
  report('…and it still has not reached orbit', CANNON.beats.orbit === false);

  const orb = fire(8.0);
  const o = elements(MU_E, orb.x, orb.y, orb.vx, orb.vy);
  report('shot 3 (~8 km/s) never lands — the old Lesson 3 beat',
    orb.flags.orbited === true && CANNON.beats.orbit === true &&
    o.e < 1 && o.rp - R_E >= 20 && !orb.flags.down,
    `Pe=${Math.round(o.rp - R_E)} km, e=${o.e.toFixed(3)}`);

  report('all three objectives now read done, in order',
    lv.objectives.every(ob => ob.test(orb, lv) === true));
  report('the beats survive a re-fire, which is what makes the lesson completable',
    (() => { fire(1.0); return lv.objectives.every(ob => ob.test(orb, lv) === true); })());
})();

// ---- Lesson 4: raise Ap prograde, then retro-lock and bring it back ----
(function () { const lv = L(-1);
  const r = runLesson(lv, (S, done) => {
    if (!done[1]) return { thrust: true };            // prograde (preset lock) until Ap >= 700
    if (!done[2]) return { lock: 'retro' };           // flip retro, no thrust
    return { thrust: true };                          // gentle retro until Ap back <= 550
  }, 3600);
  const o = elements(MU_E, r.S.x, r.S.y, r.S.vx, r.S.vy);
  const ok = r.win && seq(r.order) && o.e < 1 && o.ra - R_E <= 550 && o.rp - R_E > 200 &&
    r.S.dvUsed * 1000 <= lv.dv;
  report('L-1 One Special Speed: up with prograde, back with retro', ok,
    `dv=${Math.round(r.S.dvUsed * 1000)} m/s, Ap=${Math.round(o.ra - R_E)} km, Pe=${Math.round(o.rp - R_E)} km`);
})();

/* ================= UI-level playthrough =================
 * Loads the whole page script into a stubbed DOM (same approach as test-well.js)
 * and walks the arc the way a beginner would: title screen -> 🍎 basics button ->
 * briefing -> launch -> steps tick -> NEXT LESSON chain -> Flight School ->
 * NEXT MISSION -> Mission 01 briefing. Proves the wiring, not just the physics. */
const fs = require('fs'), path = require('path'), vm = require('vm');
let clock = 0, rafPending = null;
function ctxStub() {
  const grad = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0,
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
    _html: '', get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); },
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
const timeouts = [];
const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame(cb) { rafPending = cb; return 1; },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  performance: { now: () => clock },
  AudioContext: undefined, webkitAudioContext: undefined };
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1] +
  '\n;globalThis.__T={G,UI,INPUT,LEVELS,warpVal,NODE,WAND,CANNON};\n';
const sandbox = { document: doc, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame,
  setTimeout: fn => (timeouts.push(fn), timeouts.length), clearTimeout() {},
  console, Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sandbox.globalThis = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
vm.createContext(sandbox);
let loadErr = null;
try { vm.runInContext(src, sandbox, { filename: 'orbit-academy.html<script>' }); } catch (e) { loadErr = e; }
report('page script loads under the UI harness', !loadErr, loadErr && loadErr.message);
if (!loadErr) {
  const { G, UI, INPUT, LEVELS, NODE, WAND, CANNON } = sandbox.__T;
  const flush = () => { while (timeouts.length) timeouts.shift()(); };
  function frames(n) { for (let i = 0; i < n; i++) { const cb = rafPending; rafPending = null;
    if (!cb) throw new Error('main loop stopped'); clock += 1000 / 60; cb(clock); } }
  // run until the level ends, driving the "player" each frame
  function playUntilOver(drive, maxFrames) {
    for (let i = 0; i < maxFrames && !G.over; i += 5) { if (drive) drive(); frames(5); }
    INPUT.thrust = false; flush();                       // showResult fires via setTimeout
    return G.over;
  }
  report('title screen has the 🍎 basics button', html.includes('id="basicsBtn"'));
  els.basicsBtn.onclick();
  /* The 🍎 door and START FLYING are one door: a Journey launch of the next unflown gravity
     lesson. (It used to launch The Wanderer, Act I — while START FLYING launched the cannon,
     Act II, so the two doors into the same on-ramp disagreed about where it began.) */
  report('basics button launches the cannon as a Journey stop', G.mode === 'brief' &&
    G.pendingLevel && G.pendingLevel.n === -4 && G.fromJourney === true);
  els.bfBackBtn.onclick();
  report('backing out of that briefing returns to the Journey (not the grid or the title)',
    G.mode === 'journey');
  // the lesson arc itself runs on the grid path — its n+1 chaining is what this suite pins
  UI.openBriefing(LEVELS.find(l => l.n === -4));
  report('the Lesson 1 briefing opens (grid path)', G.mode === 'brief' &&
    els.bfTag.textContent === 'GRAVITY · LESSON 1 OF 2', `bfTag="${els.bfTag.textContent}"`);
  report('no-engine lessons say so in the briefing', els.bfMeta._html.includes('NO ENGINE'));
  const arc = [
    /* The cannon is driven the way a player drives it: wait for the shot to come to rest,
       wind the muzzle up, fire again. Nothing here holds thrust — there is no engine. */
    { name: 'L-4 Newton\'s Cannon', frames: 4000, drive: () => {
        if (!G.rest) return;                       // a shot is in the air; let it fly
        if (!CANNON.beats.fell) CANNON.set(1.0);
        else if (!CANNON.beats.far) CANNON.set(6.0);
        else if (!CANNON.beats.orbit) CANNON.set(8.0);
        else return;
        CANNON.fire(); } },
    { name: 'L-1 One Special Speed', frames: 900, drive: () => {
        G.warpIdx = 1;
        if (!G.objDone[1]) { INPUT.thrust = true; }
        else { G.S.lock = 'retro'; INPUT.thrust = true; } } },
    { name: 'L0 Flight School', frames: 5000, drive: () => {
        G.cam.zoom = 0.04; G.S.flags.rot = 1.3;
        if (!G.objDone[3]) { INPUT.thrust = G.objDone[1]; if (G.objDone[2]) G.S.lock = 'pro'; }
        else if (!G.objDone[4]) { G.S.lock = 'pro'; INPUT.thrust = true; }
        else if (!G.objDone[5]) { INPUT.thrust = false; G.warpIdx = 4; }
        else if (!G.objDone[6]) { G.warpIdx = 0;                       // "click the path"
          if (G.pred && G.pred.ts && G.pred.ts.length > 80 && !G.node) NODE.place(80); }
        else if (!G.objDone[7]) {                                      // "drag to 40+ m/s"
          if (G.node && Math.hypot(G.node.dvP, G.node.dvR) * 1000 < 45) NODE.adjust(0.045, 0); }
        else { G.S.lock = 'node'; INPUT.thrust = true;                 // "align and burn"
          G.warpIdx = Math.min(G.warpIdx, 2); } } },
  ];
  const thrustVis = [];                                  // per-leg: is the THRUST button shown?
  for (const leg of arc) {
    els.launchBtn.onclick();
    thrustVis.push(els.thrustBtn.style.display !== 'none');
    frames(10);                                          // let updateHud paint the banner
    const banner = els.tutText._html;      // the card's body moved inside, so its collapse chip survives
    const ov = playUntilOver(leg.drive, leg.frames);
    report(`${leg.name}: launches, banner titled, steps tick, wins`,
      !!ov && ov.win && banner.includes('STEP 1 OF'),
      `banner="${banner.replace(/<[^>]*>/g, '')}"${ov && !ov.win ? ' FAILED: ' + ov.msg : ''}`);
    if (!ov || !ov.win) break;
    const nextLabel = els.rsNextBtn.textContent;
    els.rsNextBtn.onclick();
    report(`${leg.name}: result chains onward ("${nextLabel}")`,
      G.mode === 'brief' && (leg.name !== 'L0 Flight School' || nextLabel === 'NEXT MISSION'),
      `next briefing: "${els.bfTag.textContent}"`);
  }
  report('the arc lands on Mission 01', els.bfTag.textContent.startsWith('MISSION 01'),
    `bfTag="${els.bfTag.textContent}"`);
  report('THRUST hidden in engine-less lessons, shown once the engine exists',
    JSON.stringify(thrustVis) === JSON.stringify([false, true, true]),
    `visible per leg: ${thrustVis.join(',')}`);
}

console.log(res.every(Boolean) ? '\nTUTORIAL: ALL PASS' : '\nTUTORIAL: SOME FAILED');
process.exitCode = res.every(Boolean) ? 0 : 1;
