#!/usr/bin/env node
/* Headless test for THE ATMOSPHERE (Payoff P6): the drag model, At the Launchpad,
 * aerobraking, and the corridor — proved at both edges.
 *
 * §1 IS THE INSURANCE POLICY FOR THE WHOLE SLICE and was written FIRST, against the
 * untouched tree (main @ 8f376a0, before a line of drag existed): every pre-existing
 * level's setup() state, integrated forward through the game's own adaptDt/rk4 —
 * 1,500 coasting substeps and 200 thrusting substeps — must land on the recorded
 * final state BIT FOR BIT. Drag off = the old game, integrated state for integrated
 * state. Number.prototype.toString round-trips exactly, so `String(x) === recorded`
 * is bit equality, not tolerance. The knife-edge levels (L10 post-flyby, L11 ±2 m/s,
 * L12 ±0.5° of lead) are where a drag term of 1e-18-instead-of-zero shows first;
 * they are all in the table.
 *
 * Then, per the Payoff ground rule (every mechanic re-derives its claim from scratch):
 * §2 terminal velocity and exponential density out of the model's own constants;
 * §3 the launch corridor proved at BOTH edges (too shallow burns up, too steep runs
 * out of Δv) plus the reference ascent's losses accounting; §4 aerobraking decays
 * apoapsis with the engine silent and the heating corridor is real; §5 the bi-elliptic
 * beats Hohmann only past the radius ratio the test derives; §6 the wiring contracts —
 * drag joins the replay contract, designed missions keep drag off, the well replay's
 * lock note names drag, warp clamps in atmosphere, and the new levels' screens/terms
 * obligations hold.
 *
 * Usage: node test-atmo.js  ->  ATMO: ALL PASS
 */
'use strict';
const C = require('./core.js');
const { LEVELS, adaptDt, rk4, hyp, elements, railPos, DEG,
        MU_E, R_E } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });
const L = n => LEVELS.find(l => l.n === n);

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ================= §1 · byte identity: drag off = the old game ================= */
console.log('--- 1. every pre-existing trajectory is bit-identical with the model shipped ---');

// Recorded against main @ 8f376a0 (pre-drag) by record-baseline.js. Do not regenerate
// after a physics change — the whole point is that these numbers never move.
const BASELINE = [
  {"n":-1,"c":["19856.049657129435","3298.6586150519583","-5913.145707764644","6.700516015588145","3.7378945072521628"],"b":["70.00000000000009","-510.06081075414136","6790.983343357914","-6.89304512728962","0.5724085783123155"]},
  {"n":0,"c":["19856.049657129435","3298.6586150519583","-5913.145707764644","6.700516015588145","3.7378945072521628"],"b":["70.00000000000009","-510.06081075414136","6790.983343357914","-6.89304512728962","0.5724085783123155"]},
  {"n":1,"c":["71719007.3275834","0","-29164325608.483307","0","-406.65284891268055"],"b":["70.00000000000009","26.458757769337016","6488.591129440405","0.755511859030553","1.5056511704325901"]},
  {"n":2,"c":["13883.748550921977","1439.8116303938073","-4003.974985085513","10.216247385677981","2.983932706590811"],"b":["70.00000000000009","-455.9840285436336","6569.526541436915","-6.120679026665897","0.5307262380023393"]},
  {"n":3,"c":["19383.41783727983","3260.1525243216056","-5937.659056112056","6.631583965080886","3.723888164917062"],"b":["70.00000000000009","-525.0590923967904","6549.396558770513","-7.1050654949097725","0.5272794370357246"]},
  {"n":4,"c":["19856.049657129435","3298.6586150519583","-5913.145707764644","6.700516015588145","3.7378945072521628"],"b":["70.00000000000009","-510.06081075414136","6790.983343357914","-6.89304512728962","0.5724085783123155"]},
  {"n":5,"c":["19856.049657129435","3298.6586150519583","-5913.145707764644","6.700516015588145","3.7378945072521628"],"b":["70.00000000000009","-510.06081075414136","6790.983343357914","-6.89304512728962","0.5724085783123155"]},
  {"n":6,"c":["19944.089998356038","3308.4021052751905","-5930.611800536142","6.690641981317642","3.7323862600696383"],"b":["70.00000000000009","-509.27497553889447","6811.108109503337","-6.881976650702238","0.5759590902281646"]},
  {"n":7,"c":["19944.089998356038","3308.4021052751905","-5930.611800536142","6.690641981317642","3.7323862600696383"],"b":["70.00000000000009","-509.27497553889447","6811.108109503337","-6.881976650702238","0.5759590902281646"]},
  {"n":8,"c":["19417.8043858501","3249.9399318896203","-5825.818519088402","6.7505492556482105","3.765803098111551"],"b":["70.00000000000009","-514.0420750091915","6690.342623248196","-6.949099250075627","0.5541763931412089"]},
  {"n":9,"c":["74080901.44665384","31326650.435048975","-52548305.82331705","0.43050025133601305","-0.6800568040782838"],"b":["70.00000000000009","-273261.0510371457","272985.0445510909","-1.6260803921533438","-1.3461902425537255"]},
  {"n":10,"c":["2129353.9784308122","-2840.0854945171527","-3673.4826107186327","-12.35433127206466","-4.166994690101488"],"b":["70.00000000000009","-126044.61929616655","53390.88502760331","-2.085510214422779","0.42024533882629217"]},
  {"n":11,"c":["41846582.16009074","6389029.120149031","-31291389.079572693","0.16092898456551868","-0.697765400455674"],"b":["70.00000000000009","26371.581417649268","375.40067582069076","0.016614256122546443","5.406854011987496"]},
  {"n":12,"c":["90000000","89302948.37535554","-120021926.84082514","23.895432916770304","17.77972963042885"],"b":["70.00000000000009","149600079.40991065","2208.6098251698686","2.2688545907212987","33.318657997092245"]},
  {"n":13,"c":["1451148.425322553","294700.7087633372","-301627.1335744716","0.8381381477760969","0.8929688193172555"],"b":["70.00000000000009","-54.48482927954221","328191.1644354332","-0.6838017955845122","0.294362061440337"]},
  {"n":14,"c":["19944.089998356038","3308.4021052751905","-5930.611800536142","6.690641981317642","3.7323862600696383"],"b":["70.00000000000009","-509.27497553889447","6811.108109503337","-6.881976650702238","0.5759590902281646"]},
  {"n":15,"c":["19417.80195314593","3249.940172624453","-5825.817323939849","6.750550433329657","3.765802584687308"],"b":["70.00000000000009","-514.0420735467912","6690.34262482767","-6.94909920772662","0.5541764377944813"]},
  {"n":16,"c":["88865202.3712266","-1356701364.5144987","-602751712.2363422","-11.263189381165583","-1.4778060699695386"],"b":["70.00000000000009","87665626.4325053","-3778.7105454469356","0.7552144373560304","-53.392549513889826"]},
  {"n":17,"c":["90000000","2806010220.586483","607284221.1912849","-1.4381622007323223","6.645141235400744"],"b":["70.00000000000009","2870973626.4747734","517.157888089104","0.7564221011322203","7.976999519224755"]},
];

/* Gravity Basics rows -4/-3/-2 were dropped on 1 Sep 2026 when the cannon folded the old
   lessons 1-3 into one. -3 and -2 no longer exist. -4 does, but it is a DIFFERENT level with a
   different setup(), so its old row protected nothing — and it was deliberately not re-recorded
   here: this machine already disagrees with the original table in the last float digit, so a
   row recorded on it would bake that disagreement into the repo. The cannon therefore has no
   byte-identity row yet; it owes one from whichever machine owns this table.
   What the check still guarantees is unchanged: the drag model perturbs no surviving level. */
function integ(lv, steps, thrustAngle, accel) {
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy };
  for (let i = 0; i < steps && isFinite(S.x); i++) {
    const dt0 = adaptDt(lv, S.x, S.y, S.t);
    const dt = thrustAngle === null ? dt0 : Math.min(dt0, 0.35);
    const tv = thrustAngle === null ? null :
      [Math.cos(thrustAngle) * accel, Math.sin(thrustAngle) * accel];
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
  }
  return S;
}
{
  let worst = null, n = 0;
  for (const row of BASELINE) {
    const lv = L(row.n);
    const c = integ(lv, 1500, null, 0);
    const b = integ(lv, 200, 1.0, lv.accel || 0.02);
    const got = { c: [c.t, c.x, c.y, c.vx, c.vy].map(String),
                  b: [b.t, b.x, b.y, b.vx, b.vy].map(String) };
    for (const k of ['c', 'b']) for (let i = 0; i < 5; i++) {
      n++;
      if (got[k][i] !== row[k][i] && !worst)
        worst = 'L' + row.n + ' ' + k + '[' + i + '] ' + row[k][i] + ' -> ' + got[k][i];
    }
  }
  chk('all ' + BASELINE.length + ' pre-existing levels bit-identical over coast AND thrust passes',
    worst === null, worst || (n + ' floats compared, 0 moved'));
}

/* ============ §2 · the model re-derives its own claims from its constants ============ */
console.log('\n--- 2. terminal velocity falls out of the constants, and the integrator agrees ---');
{
  const { EARTH_CENTRAL } = C;
  const bc = 1200;
  const lv = { central: EARTH_CENTRAL, mu: MU_E, rails: [], drag: { bc } };
  // theory, from nothing but the model's own constants: mg = ½ρv²/β  =>  v_t = √(2βg/ρ)
  const hRef = 0.3;                                    // measure just above the ground
  const rho = EARTH_CENTRAL.atm.rho0 * Math.exp(-hRef / EARTH_CENTRAL.atm.H);
  const g = MU_E / ((R_E + hRef) * (R_E + hRef)) * 1000;   // m/s²
  const vTheory = Math.sqrt(2 * bc * g / rho) / 1000;      // km/s
  // the integrator: drop from 3 km through the game's own rk4/adaptDt
  const S = { t: 0, x: 0, y: R_E + 3, vx: 0, vy: 0 };
  let vAt = 0;
  for (let i = 0; i < 60000; i++) {
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), 0.05);
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    if (hyp(S.x, S.y) - R_E < hRef) { vAt = hyp(S.vx, S.vy); break; }
  }
  const err = Math.abs(vAt - vTheory) / vTheory;
  chk('a dropped body settles onto the derived terminal velocity (±2%)', vAt > 0 && err < 0.02,
    (vAt * 1000).toFixed(1) + ' m/s integrated vs ' + (vTheory * 1000).toFixed(1) + ' theory (' +
    (err * 100).toFixed(2) + '%)');
  chk('the drag force is exactly the stated 500·ρ·v²/β (one sampled state)', (() => {
    const d = C.dragAccel(lv, 0, R_E + 10, 2, 1);        // v = √5 km/s at 10 km
    const rho10 = EARTH_CENTRAL.atm.rho0 * Math.exp(-10 / EARTH_CENTRAL.atm.H);
    const v = Math.sqrt(5), want = 500 * rho10 * v * v / bc;
    return Math.abs(hyp(d[0], d[1]) - want) / want < 1e-12 &&
      Math.abs(d[0] / d[1] - 2 / 1) < 1e-12 && d[0] < 0;   // opposes velocity, exactly
  })());
  chk('above atm.top the model is EXACTLY zero, not merely small',
    C.dragAccel(lv, 0, R_E + EARTH_CENTRAL.atm.top + 0.001, 8, 0) === null);
}
{
  /* CONVERGENCE — what adaptDt's drag-aware stiffness term is FOR. A steep, fast entry
     crosses a scale height in well under a second; gravity's clock alone (~12 s steps
     near LEO) tunnels through the density gradient and mis-integrates the descent by
     ~50% in speed and HALF the peak heating (measured with the term removed) — which
     would let a too-shallow ascent through dense air under-trip the burnup limit. The
     game's own step sizing must agree with a 500×-finer reference. */
  const lv18 = L(18);
  function entry(dtCap) {
    const g = -30 * Math.PI / 180;
    const S = { t: 0, x: 0, y: R_E + 130, vx: -6 * Math.cos(g), vy: 6 * Math.sin(g) };
    let peakHeat = 0;
    for (let i = 0; i < 400000; i++) {
      const dt = Math.min(adaptDt(lv18, S.x, S.y, S.t, undefined, S.vx, S.vy), dtCap);
      const ns = rk4(lv18, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
      const h = hyp(S.x, S.y) - R_E, v = hyp(S.vx, S.vy);
      const atm = C.EARTH_CENTRAL.atm;
      const rho = h < atm.top ? atm.rho0 * Math.exp(-Math.max(h, 0) / atm.H) : 0;
      peakHeat = Math.max(peakHeat, 5e8 * rho * v * v * v);
      if (h < 10 || !isFinite(S.x)) return { v, peakHeat };
    }
    return { v: hyp(S.vx, S.vy), peakHeat };
  }
  const fine = entry(0.02), game = entry(1e9);
  const vErr = Math.abs(game.v - fine.v) / fine.v;
  const hErr = Math.abs(game.peakHeat - fine.peakHeat) / fine.peakHeat;
  chk('a steep 6 km/s entry integrated on the game\'s own clock matches a 500×-finer reference (±2% v, ±15% peak heat)',
    isFinite(game.v) && vErr < 0.02 && hErr < 0.15,
    'v@10km ' + (game.v * 1000).toFixed(0) + ' vs ' + (fine.v * 1000).toFixed(0) +
    ' m/s (' + (vErr * 100).toFixed(2) + '%), peak heat off by ' + (hErr * 100).toFixed(1) + '%');
}

/* ============ §3 · the launch corridor is real at BOTH edges ============ */
console.log('\n--- 3. At the Launchpad: the reference ascent, and both corridor edges ---');
/* The pilot flies the level THROUGH ITS OWN MACHINERY — tick() every substep (which is
   what runs the countdown, the pad pin, and the loss/heating bookkeeping), objectives
   via their own test(), failure via the level's own fail(). A pitch profile is the only
   thing the pilot brings; everything it is graded on is the level's. */
function flyLaunch(profile, dvCap, circAcc) {
  const lv = L(18);
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: st.att, lock: null,
    dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
  const done = lv.objectives.map(() => false);
  const up = () => Math.atan2(S.y, S.x);
  let phase = 'pad', failMsg = null, win = false;
  for (let i = 0; i < 500000; i++) {
    const h = hyp(S.x, S.y) - R_E;
    const o = elements(MU_E, S.x, S.y, S.vx, S.vy);
    let thrust = false;
    if (phase === 'pad') {
      S.att = up();                                    // clear the T−7 aim hold
      if ((S.flags.cd !== undefined ? S.flags.cd : 10) <= 0.05) phase = 'burn';
    } else if (phase === 'burn') {
      const th = profile(Math.max(h, 0)) * Math.PI / 180;
      const pro = Math.atan2(S.vy, S.vx);
      S.att = th >= 89.9 * Math.PI / 180 && hyp(S.vx, S.vy) > 1 ? pro : up() + th;
      thrust = true;
      if (o.ra !== null && o.ra - R_E >= 205) phase = 'coast';
    } else if (phase === 'coast') {
      if (h >= (o.ra - R_E) - 3) phase = 'circ';
    } else if (phase === 'circ') {
      S.att = Math.atan2(S.vy, S.vx); thrust = true;
      if (o.rp - R_E >= 190) phase = 'done';
    }
    const eff = phase === 'circ' ? lv.accel * (circAcc || 0.25) : lv.accel;
    let dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), thrust ? 0.35 : 5);
    let tv = null;
    if (thrust && S.dvLeft > 0) {
      tv = [Math.cos(S.att) * eff, Math.sin(S.att) * eff];
      const used = Math.min(eff * dt, S.dvLeft);
      S.dvLeft -= used; S.dvUsed += used;
    }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    lv.tick(S, lv, done);                              // the level's own machinery
    lv.objectives.forEach((ob, j) => {
      if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv);
      if (r) done[j] = true; else if (!ob.sticky) done[j] = false;
    });
    if (done.every(Boolean)) { win = true; break; }
    failMsg = lv.fail(S, lv);
    if (failMsg) break;
    if (S.dvUsed * 1000 > dvCap) break;
    if (!isFinite(S.x) || S.t > 8000) break;
  }
  return { S, done, win, failMsg };
}
{
  const lv = L(18);
  // the reference ascent: the level's own guidance program, flown as briefed
  const ref = flyLaunch(h => lv._guide(h), 12000);
  const o = elements(MU_E, ref.S.x, ref.S.y, ref.S.vx, ref.S.vy);
  const used = Math.round(ref.S.dvUsed * 1000);
  const ideal = Math.sqrt(MU_E / (R_E + 200));
  console.log('   ref ascent: dv=' + used + ' m/s, gravity loss=' +
    Math.round((ref.S.flags.gloss || 0) * 1000) + ', drag loss=' +
    Math.round((ref.S.flags.dloss || 0) * 1000) + ', max-Q=' +
    ((ref.S.flags.qPk || 0) / 1000).toFixed(1) + ' kPa, orbit ' +
    Math.round(o.rp - R_E) + '×' + Math.round(o.ra - R_E) + ' km, t=' +
    Math.round(ref.S.t) + ' s');
  chk('the guidance program reaches the 190×≤600 orbit inside the budget',
    ref.win && used <= lv.dv, used + ' of ' + lv.dv + ' m/s');
  chk('the grade IS the lesson: price lands above the 7.8 km/s ideal by the two losses',
    ref.S.dvUsed > ideal &&
    (ref.S.flags.gloss || 0) > 0.5 && (ref.S.flags.dloss || 0) > 0.05 &&
    Math.abs(ref.S.dvUsed - (ideal + ref.S.flags.gloss + ref.S.flags.dloss)) / ref.S.dvUsed < 0.12,
    'dv=' + used + ' ≈ ideal ' + Math.round(ideal * 1000) + ' + gravity ' +
    Math.round(ref.S.flags.gloss * 1000) + ' + drag ' + Math.round(ref.S.flags.dloss * 1000) +
    ' (+steering)');
  chk('max-Q was computed live and passed on the way up',
    ref.S.flags.qPass === true && (ref.S.flags.qPk || 0) > 2e4,
    ((ref.S.flags.qPk || 0) / 1000).toFixed(1) + ' kPa');
  // TOO SHALLOW: chase speed while the air is thick — the heating limit is the edge
  const shallow = flyLaunch(h => 90 * Math.min(1, Math.pow(h / 40, 0.5)), 12000);
  chk('too shallow BURNS UP (the level\'s own fail, naming the corridor)',
    !shallow.win && shallow.S.flags.cooked === true && /Burned up/.test(shallow.failMsg || ''),
    (shallow.failMsg || 'no fail').slice(0, 60) + '…');
  // TOO STEEP: pitch over too late, then fight for the orbit at full thrust —
  // gravity has already collected, and the tanks run dry with the low point in the air
  const steep = flyLaunch(h => 90 * Math.min(1, Math.pow(h / 110, 0.65)), 12000, 1.0);
  chk('too steep RUNS OUT OF Δv (the level\'s own fail, naming gravity)',
    !steep.win && /Too steep pays gravity/.test(steep.failMsg || ''),
    (steep.failMsg || 'no fail').slice(0, 60) + '…');
  // the countdown's holds are real state checks, and an early ignition aborts
  const early = (() => {
    const st = lv.setup();
    const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: st.att, lock: null,
      dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
    // do NOT aim up; just watch the count — it must hold at 7
    for (let i = 0; i < 400; i++) {
      const dt = 0.1;
      const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
      lv.tick(S, lv, []);
    }
    const heldAt7 = Math.abs(S.flags.cd - 7) < 0.2 && S.flags.hold === 'aim';
    const pinned = S.x === 0 && S.y === R_E && S.vx === 0 && S.vy === 0 && S.t === 0;
    // now press W against the hold: one thrusting substep
    S.dvUsed = 0.01; S.dvLeft -= 0.01;
    lv.tick(S, lv, []);
    const refused = !S.flags.lift && S.dvUsed === 0 && Math.abs(S.dvLeft - lv.dv / 1000) < 1e-12 &&
      lv.fail(S, lv) === null;
    // aim up and keep W held every substep: the count must still run down, and light at zero
    S.att = Math.atan2(S.y, S.x);
    for (let i = 0; i < 200 && !S.flags.lift; i++) {
      const dt = 0.1;
      const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
      S.dvUsed += 0.001; S.dvLeft -= 0.001;
      lv.tick(S, lv, []);
    }
    return { heldAt7, pinned, refused, liftedHeld: S.flags.lift === true };
  })();
  chk('the T−7 hold is a real attitude check: un-aimed, the count will not pass it',
    early.heldAt7);
  chk('the pad is a pin AND a frozen clock — liftoff is t=0, which is the replay contract',
    early.pinned);
  chk('W against a hold does not light: no liftoff, no fail, the propellant comes back', early.refused);
  chk('W held down through the count lights the engine at zero', early.liftedHeld);
}

/* ============ §4 · aerobraking: the engine can't, the air can, the floor is real ============ */
console.log('\n--- 4. Free Fuel, Hot Air: drag pays a bill the tanks cannot ---');
function flyAero(peTarget) {
  const lv = L(20), MU = C.MU_MARS, RM = C.R_MARS;
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: 0, lock: null,
    dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
  const done = lv.objectives.map(() => false);
  const rel = () => elements(MU, S.x, S.y, S.vx, S.vy);
  /* The pilot flies the mission as briefed: FINE-trim periapsis down at apoapsis, coast the
     passes engine-silent, and do the real corridor maintenance — the periapsis sags a little
     as drag spreads around the pass, so when a pass peaks hot the pilot raises Pe a few km at
     the next apoapsis (dvTrims tracks that separately: it is trim, not braking). */
  let mode = 'lower', dvAfterLower = null, dvBraking = 0, dvTrims = 0, trimTo = 0, passPk = 0,
    trims = 0, failMsg = null, win = false, prevVr = 0;
  for (let i = 0; i < 600000; i++) {
    const o = rel();
    const vr = (S.x * S.vx + S.y * S.vy) / hyp(S.x, S.y);
    const atAp = prevVr > 0 && vr <= 0;
    let thrust = false, trimBurn = false;
    if (mode === 'lower') {                                     // FINE retro at apoapsis
      if (o.rp - RM <= peTarget) { mode = 'passes'; dvAfterLower = S.dvUsed; }
      else { S.att = Math.atan2(-S.vy, -S.vx); thrust = true; }
    }
    if (mode === 'passes') {
      if (S.flags.heat > passPk) passPk = S.flags.heat || 0;
      if (atAp) {
        if (o.ra !== null && o.ra - RM <= 990) mode = 'raise';
        else {
          /* MRO's walk-out, in miniature: as apoapsis closes on the target, raise the
             periapsis a few km so the last rungs of the ladder shed gently instead of
             overshooting the 1,000 km window straight into the floor. The 0.78 heat
             rule handles the slow periapsis sag drag itself causes. */
          const peWant = (o.ra - RM > 4000) ? peTarget : (o.ra - RM > 2000) ? peTarget + 7 : peTarget + 13;
          if (o.rp - RM < peWant - 1 || passPk > 0.78 * lv.drag.heatMax) {
            mode = 'trim'; trimTo = Math.max(peWant, o.rp - RM + 4); trims++;
          }
        }
        passPk = 0;
      }
    }
    if (mode === 'trim') {                                      // FINE prograde: Pe back up a touch
      if (o.rp - RM >= trimTo) mode = 'passes';
      else { S.att = Math.atan2(S.vy, S.vx); thrust = true; trimBurn = true; }
    }
    if (mode === 'raise') {                                     // prograde at apoapsis, and done
      if (o.rp - RM >= 136) mode = 'hold';
      else { S.att = Math.atan2(S.vy, S.vx); thrust = true; }
    }
    prevVr = vr;
    const eff = (mode === 'lower' || trimBurn) ? lv.accel * 0.1 : lv.accel;
    let dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), thrust ? 0.35 : 1e9);
    let tv = null;
    if (thrust && S.dvLeft > 0) {
      tv = [Math.cos(S.att) * eff, Math.sin(S.att) * eff];
      const used = Math.min(eff * dt, S.dvLeft);
      S.dvLeft -= used; S.dvUsed += used;
      if (trimBurn) dvTrims += used;
      if (mode === 'passes') dvBraking += used;
    }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    lv.tick(S, lv, done);
    lv.objectives.forEach((ob, j) => {
      if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv);
      if (r) done[j] = true; else if (!ob.sticky) done[j] = false;
    });
    if (done.every(Boolean)) { win = true; break; }
    failMsg = lv.fail(S, lv);
    if (failMsg) break;
    if (!isFinite(S.x) || S.t > 6e6) break;
  }
  return { S, done, win, failMsg, dvAfterLower, dvBraking, dvTrims, trims };
}
{
  const lv = L(20), MU = C.MU_MARS, RM = C.R_MARS;
  // the claim the mission stands on, DERIVED: circularizing on engine alone costs ~7× the tank
  const ra = RM + 45000, rp = RM + 300, a0 = (ra + rp) / 2;
  const vPe = Math.sqrt(MU * (2 / rp - 1 / a0));
  const aT = (rp + RM + 1000) / 2;
  const vPeT = Math.sqrt(MU * (2 / rp - 1 / aT));
  const engineCost = (vPe - vPeT) * 1000;
  chk('the engine alone cannot do this mission — derived from vis-viva, not quoted',
    engineCost > 5 * lv.dv, Math.round(engineCost) + ' m/s needed vs ' + lv.dv + ' in the tanks');
  const ref = flyAero(105);
  const o = elements(MU, ref.S.x, ref.S.y, ref.S.vx, ref.S.vy);
  console.log('   ref: ' + (ref.S.flags.passes || 0) + ' passes, dv=' +
    Math.round(ref.S.dvUsed * 1000) + ' m/s, final orbit ' + Math.round(o.rp - RM) + '×' +
    Math.round(o.ra - RM) + ' km, ' + (ref.S.t / 86400).toFixed(1) + ' days, peak heat ' +
    Math.round((ref.S.flags.heatPk || 0) / lv.drag.heatMax * 100) + '% of limit');
  chk('the corridor pilot completes it: 45,000 km of apoapsis shed on a ~' +
    Math.round(ref.S.dvUsed * 1000) + ' m/s trim budget',
    ref.win && ref.S.dvUsed * 1000 <= lv.dv);
  chk('the braking really was the air\'s: zero Δv delivered inside the passes' +
    ' (corridor-maintenance trims are flown at apoapsis, outside them)',
    (ref.S.flags.passes || 0) >= 3 && ref.dvBraking === 0,
    'braking Δv = ' + (ref.dvBraking * 1000).toFixed(2) + ' m/s over ' +
    (ref.S.flags.passes || 0) + ' passes; ' + ref.trims + ' Pe trims cost ' +
    Math.round(ref.dvTrims * 1000) + ' m/s');
  chk('the reference corridor keeps real margin under the heating limit',
    (ref.S.flags.heatPk || 0) > 0.2 * lv.drag.heatMax &&
    (ref.S.flags.heatPk || 0) < 0.8 * lv.drag.heatMax);
  // the floor: a few km lower and ½ρv³ crosses the limit
  const hot = flyAero(88);
  chk('dip to 88 km and the level\'s own fail names the floor: burned up',
    !hot.win && hot.S.flags.cooked === true && /corridor has a floor/.test(hot.failMsg || ''),
    (hot.failMsg || 'no fail').slice(0, 50) + '…');
}
/* ============ §5 · the bi-elliptic beats Hohmann only past the ratio this test derives ============ */
console.log('\n--- 5. The Long Way Round: the critical ratio, derived, then both roads flown ---');
{
  const lv = L(19);
  const r1 = R_E + 300;
  const hohmann = (r1, r2) => {
    const v1 = Math.sqrt(MU_E / r1), v2 = Math.sqrt(MU_E / r2);
    return v1 * (Math.sqrt(2 * r2 / (r1 + r2)) - 1) + v2 * (1 - Math.sqrt(2 * r1 / (r1 + r2)));
  };
  const biElliptic = (r1, r2, rb) => {
    const v1 = Math.sqrt(MU_E / r1), v2 = Math.sqrt(MU_E / r2);
    const vis = (r, a) => Math.sqrt(MU_E * (2 / r - 1 / a));
    const a1 = (r1 + rb) / 2, a2 = (rb + r2) / 2;
    return (vis(r1, a1) - v1) + (vis(rb, a2) - vis(rb, a1)) + (vis(r2, a2) - v2);
  };
  // the critical ratio: smallest r2/r1 where the LIMITING bi-elliptic (rb→∞) undercuts
  // Hohmann — found by bisection on the vis-viva forms above, never quoted
  const beInf = (r1, r2) => {
    const v1 = Math.sqrt(MU_E / r1), v2 = Math.sqrt(MU_E / r2);
    return (Math.SQRT2 - 1) * (v1 + v2) + (Math.sqrt(2 * MU_E / r2) - Math.sqrt(2 * MU_E / r2));
  };
  const gain = q => hohmann(r1, r1 * q) - (Math.SQRT2 - 1) * (Math.sqrt(MU_E / r1) + Math.sqrt(MU_E / (r1 * q)));
  let lo = 2, hi = 40;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (gain(m) > 0) === (gain(hi) > 0) ? hi = m : lo = m; }
  const qStar = (lo + hi) / 2;
  chk('the critical ratio derives to ≈11.94 from vis-viva alone', Math.abs(qStar - 11.94) < 0.05,
    'q* = ' + qStar.toFixed(3));
  const r2 = 20 * r1, rb = 350000;
  const dvH = hohmann(r1, r2), dvB = biElliptic(r1, r2, rb);
  chk('the level\'s geometry sits past it (ratio 20), and its high road undercuts its Hohmann on paper',
    Math.abs(r2 - 133420) < 1 && r2 / r1 > qStar && dvB < dvH,
    'Hohmann ' + Math.round(dvH * 1000) + ' vs bi-elliptic ' + Math.round(dvB * 1000) + ' m/s (rb ' + rb + ')');
  chk('…and BELOW the ratio the plan\'s claim flips — Hohmann wins at ratio 8 with the same rb',
    biElliptic(r1, 8 * r1, rb) > hohmann(r1, 8 * r1));

  // both roads, FLOWN through the game's own integrator and the level's own objectives
  function flyRoad(apFirst) {                       // apFirst: rb for the high road, r2 for Hohmann
    const st = lv.setup();
    const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, dvUsed: 0, dvLeft: lv.dv / 1000, flags: {} };
    const done = lv.objectives.map(() => false);
    const el = () => elements(MU_E, S.x, S.y, S.vx, S.vy);
    const stepB = (ang, eff, cap) => {
      const dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), ang === null ? (cap || 1e18) : 0.35);
      const tv = ang === null ? null : [Math.cos(ang) * eff, Math.sin(ang) * eff];
      if (tv) { const u = Math.min(eff * dt, S.dvLeft); S.dvLeft -= u; S.dvUsed += u; }
      const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    };
    const pro = () => Math.atan2(S.vy, S.vx), ret = () => pro() + Math.PI;
    const vr = () => (S.x * S.vx + S.y * S.vy) / hyp(S.x, S.y);
    // coast to the exact apsis (the radial-velocity sign flip): burning short of it
    // leaves a residual vr that splits the apsides right out of the target band
    const coastToApsis = sign => {                  // sign +1: to Ap (vr flips + to −)
      while (sign * vr() > -1e-9) stepB(null, 0, 400);
    };
    // burn 1: raise apoapsis to the chosen first target (feathered tail — near the end of
    // a big raise one full-thrust substep moves Ap by hundreds of km)
    while (el().ra === null || el().ra < apFirst - 2500) stepB(pro(), lv.accel);
    while (el().ra < apFirst - 40) stepB(pro(), lv.accel * 0.1);
    coastToApsis(+1);
    if (apFirst > r2 * 1.5) {                       // the high road: raise Pe onto the target at rb…
      while (el().rp < r2 - 20) stepB(pro(), lv.accel * 0.25);
      coastToApsis(-1);                             // …fall back to the exact Pe…
      while (el().ra > r2 + 850) stepB(ret(), lv.accel * 0.25);  // …and trim the top off
    } else {                                        // Hohmann: circularize at the top, feathered
      while (el().rp < r2 - 3000) stepB(pro(), lv.accel * 0.25);
      while (el().rp < r2 - 850) stepB(pro(), lv.accel * 0.05);
    }
    for (let i = 0; i < 4000 && !done.every(Boolean); i++) {
      lv.objectives.forEach((ob, j) => {
        if (ob.needsPrev && !done[j - 1]) return;
        const r = ob.test(S, lv); if (r) done[j] = true; else if (!ob.sticky) done[j] = false;
      });
      if (!done.every(Boolean)) stepB(null, 0, 60);
    }
    return { S, win: done.every(Boolean) };
  }
  const high = flyRoad(rb), plain = flyRoad(r2);
  console.log('   flown: high road ' + Math.round(high.S.dvUsed * 1000) + ' m/s, Hohmann ' +
    Math.round(plain.S.dvUsed * 1000) + ' m/s (paper: ' + Math.round(dvB * 1000) + ' / ' + Math.round(dvH * 1000) + ')');
  chk('both roads complete the mission through the level\'s own objectives', high.win && plain.win);
  chk('the flown costs agree with vis-viva within 2%',
    Math.abs(high.S.dvUsed - dvB) / dvB < 0.02 && Math.abs(plain.S.dvUsed - dvH) / dvH < 0.02);
  chk('the high road beats the Hohmann IN FLIGHT, and the stars tell them apart',
    high.S.dvUsed < plain.S.dvUsed &&
    Math.round(high.S.dvUsed * 1000) <= lv.stars[0] && Math.round(plain.S.dvUsed * 1000) > lv.stars[0] &&
    Math.round(plain.S.dvUsed * 1000) <= lv.stars[1],
    '★★★ line ' + lv.stars[0] + ' sits between them');
}

/* ============ §6 · the wiring: replay, designer, warp, and the honest lock note ============ */
console.log('\n--- 6. what drag must NOT quietly change ---');
{
  const fs = require('fs'), path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
  const codeOnly = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  chk('flyRecording sizes its substeps with the flight\'s own velocity (drag-aware adaptDt) and honours L.burnDt',
    /adaptDt\(L,S\.x,S\.y,S\.t,undefined,S\.vx,S\.vy\),tEnd-S\.t\)/.test(codeOnly) &&
    /dt=Math\.min\(dt,L\.burnDt\|\|0\.35,seg\.t1-S\.t\)/.test(codeOnly));
  chk('step() honours the same two knobs — one clock for live flight and replay',
    /adaptDt\(L,S\.x,S\.y,S\.t,undefined,S\.vx,S\.vy\),remain\)/.test(codeOnly) &&
    /dt=Math\.min\(dt,L\.burnDt\|\|0\.35\)/.test(codeOnly));
  chk('near an atmosphere the live clock eases through the EXISTING warp mechanism, with a named string',
    /L\.central\.atm\.top\*4/.test(codeOnly) && /STR\.warpAtmo/.test(codeOnly) &&
    /warpAtmo:'[^']+'/.test(codeOnly));
  chk('the well replay\'s lock note names the AIR on a drag level, the third body otherwise',
    /this\.rep\.L\.drag\?STR\.energyDrag:STR\.energyThird/.test(codeOnly) &&
    /energyDrag:'[^']*atmosphere[^']*'/.test(codeOnly));
  /* The briefing's SIM NOTES were one static line ending "no drag", printed under EVERY
     briefing — including L18's and L20's, three lines under prose about ½ρv². The browser
     walk of 11 Aug 2026 found it. The note is now the level's own, and the three checks
     below fail in different directions on purpose: a rewrite that deleted the drag variant
     fails the first two, and one that made every mission claim an atmosphere fails the
     third. The altitude is formatted from L.central.atm.top, so it cannot drift from the
     model the way a literal would. */
  chk('the sim note is chosen per level, on the same flag accelAt integrates drag on',
    /\$\('bfSim'\)\.textContent=L\.drag/.test(codeOnly));
  chk('the drag note names drag and takes its altitude from the level\'s own atmosphere',
    /simNotesDrag:'[^']*drag IS modelled[^']*\{top\}[^']*'/.test(codeOnly) &&
    /simNotesDrag',\s*\{\s*top:L\.central\.atm\.top/.test(codeOnly));
  chk('the "no drag" note survives for every other mission, and the markup hardcodes neither',
    /simNotes:'[^']*·\s*no drag\.[^']*'/.test(codeOnly) &&
    /id="bfSim"><\/div>/.test(html));
  // the two edges of the model's own scope
  const withDrag = LEVELS.filter(l => l.drag).map(l => l.n).sort((a, b) => a - b).join(',');
  chk('exactly the two atmospheric missions carry drag — 18 and 20; nothing else opted in',
    withDrag === '18,20', 'drag on: [' + withDrag + ']');
  const knobs = LEVELS.filter(l => l.thrustWarpMax || l.burnDt).map(l => l.n).join(',');
  chk('exactly the ion mission carries the thrust-warp/burnDt knobs', knobs === '21',
    'knobs on: [' + knobs + ']');
}

console.log(ok ? '\nATMO: ALL PASS' : '\nATMO: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
