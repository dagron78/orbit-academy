#!/usr/bin/env node
/* One-shot recorder for test-atmo.js §1 (the byte-identity harness).
 *
 * Run against the UNTOUCHED tree (before the drag model exists), it integrates every
 * level's setup() state forward through the game's own adaptDt/rk4 — one coasting pass
 * and one constant-thrust pass — and prints the final state vectors at full float
 * precision. The output is pasted into test-atmo.js as the BASELINE table; after the
 * drag model ships, the same integration must reproduce every number BIT FOR BIT
 * (drag off = the old game). Number.prototype.toString round-trips exactly, so string
 * equality of re-parsed values is bit equality.
 */
'use strict';
const C = require('./core.js');
const { LEVELS, adaptDt, rk4, hyp } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });

function run(lv, steps, thrustAngle, accel) {
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy };
  for (let i = 0; i < steps && isFinite(S.x); i++) {
    const dt = adaptDt(lv, S.x, S.y, S.t);
    const tv = thrustAngle === null ? null :
      [Math.cos(thrustAngle) * accel, Math.sin(thrustAngle) * accel];
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, thrustAngle === null ? dt : Math.min(dt, 0.35), tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3];
    S.t += thrustAngle === null ? dt : Math.min(dt, 0.35);
  }
  return S;
}

const out = [];
for (const lv of LEVELS) {
  // pass 1: 1500 coasting substeps, adaptDt-paced — the trajectory the mission actually flies
  const c = run(lv, 1500, null, 0);
  // pass 2: 200 thrusting substeps at a fixed 1.0 rad aim — exercises rk4's thrust path
  // (engine-less levels borrow 0.02 km/s²; the pass is about the integrator, not the level)
  const b = run(lv, 200, 1.0, lv.accel || 0.02);
  out.push('  ' + JSON.stringify({ n: lv.n,
    c: [c.t, c.x, c.y, c.vx, c.vy].map(String),
    b: [b.t, b.x, b.y, b.vx, b.vy].map(String) }) + ',');
}
console.log('const BASELINE = [');
out.forEach(l => console.log(l));
console.log('];');
