// Scripted playthroughs of every mission using the game's own physics + level data.
const C = require('./core.js');
const { LEVELS, railPos, railVel, adaptDt, rk4, elements, hyp, normDeg, DEG, MU_E, MU_M, R_E, R_M } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });   // done later in the game script; needed here
const L = n => LEVELS.find(l => l.n === n);

function mkSim(lv) { const st = lv.setup();
  return { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, dvUsed: 0, flags: {} }; }
function clone(S) { return { t: S.t, x: S.x, y: S.y, vx: S.vx, vy: S.vy, dvUsed: S.dvUsed, flags: {} }; }
function stepOnce(lv, S, thrustAngle, accel, dtCap) {
  let dt = Math.min(adaptDt(lv, S.x, S.y, S.t), thrustAngle === null ? (dtCap || 1e18) : 0.35);
  const tv = thrustAngle === null ? null : [Math.cos(thrustAngle) * accel, Math.sin(thrustAngle) * accel];
  const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
  S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
  if (tv) S.dvUsed += accel * dt;
}
const proA = S => Math.atan2(S.vy, S.vx);
const retA = S => proA(S) + Math.PI;
function burn(lv, S, dirFn, stop, accel, dvCap) {
  const a0 = accel || lv.accel;
  while (!stop(S)) {
    if (!isFinite(S.x) || S.dvUsed > dvCap) return false;
    stepOnce(lv, S, dirFn(S), a0);
  }
  return true;
}
function coast(lv, S, stop, tMax, onStep, dtCap) {
  const t0 = S.t;
  while (S.t - t0 < tMax && isFinite(S.x)) {
    stepOnce(lv, S, null, 0, dtCap);
    if (onStep) onStep(S);
    if (stop && stop(S)) return true;
  }
  return false;
}
const el = S => elements(MU_E, S.x, S.y, S.vx, S.vy);
const res = [];
function report(name, ok, dv, budget, s3) {
  res.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  L${name}  dv=${Math.round(dv * 1000)} m/s  ` +
    (budget ? `budget=${budget}  3star<=${s3}` : 'no engine — gravity does the flying'));
}

// ---- L1 ----
(function () { const lv = L(1), S = mkSim(lv);
  const up = S => Math.atan2(S.y, S.x);
  burn(lv, S, up, s => { const o = el(s); return o.ra !== null && o.ra - R_E >= 191; }, lv.accel, 1.6);
  const ok = coast(lv, S, s => hyp(s.x, s.y) - R_E >= 186.5, 2000);
  report('1 First Leap', ok && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L2 ----
(function () { const lv = L(2), S = mkSim(lv);
  burn(lv, S, proA, s => { const o = el(s); return o.e < 1 && o.rp - R_E >= 151; }, lv.accel, 1.2);
  const o = el(S);
  report('2 Falcon', o.rp - R_E >= 150 && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L3 ----
(function () { const lv = L(3), S = mkSim(lv);
  coast(lv, S, s => { const o = el(s); return hyp(s.x, s.y) > o.ra - 1; }, 20000);
  burn(lv, S, proA, s => { const o = el(s); return o.rp - R_E >= 391; }, lv.accel * 0.25, 0.2);
  const o = el(S);
  report('3 ISS band', o.rp - R_E >= 390 && o.ra - R_E <= 440, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L4 ----
(function () { const lv = L(4), S = mkSim(lv);
  burn(lv, S, proA, s => { const o = el(s); return o.ra !== null && o.ra - R_E >= 60000; }, lv.accel, 3.0);
  coast(lv, S, s => { const o = el(s); return hyp(s.x, s.y) > o.ra - 50; }, 60000);
  burn(lv, S, proA, s => { const o = el(s); return o.rp - R_E >= 1000; }, lv.accel * 0.25, 3.0);
  const o = el(S);
  const ok = o.ra - R_E >= 57000 && o.ra - R_E <= 63000 && o.rp - R_E >= 700 && o.rp - R_E <= 1300;
  report('4 Chandra', ok && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L5 ----
(function () { const lv = L(5), S = mkSim(lv);
  burn(lv, S, proA, s => { const o = el(s); return o.ra !== null && o.ra - R_E >= 35786; }, lv.accel, 4.4);
  coast(lv, S, s => { const o = el(s); return hyp(s.x, s.y) > o.ra - 10; }, 40000);
  burn(lv, S, proA, s => { const o = el(s); return o.rp - R_E >= 34989; }, lv.accel * 0.5, 4.4);
  const o = el(S);
  const ok = o.rp - R_E >= 34786 && o.ra - R_E <= 36786 && o.ra - R_E >= 34786;
  report('5 GEO', ok && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L6: 3-lap phasing rendezvous ----
(function () { const lv = L(6), S = mkSim(lv);
  const iss = lv.rails[0];
  const Tiss = 2 * Math.PI * Math.sqrt(Math.pow(6791, 3) / MU_E);
  const Tph = Tiss * (1 - 25 / (360 * 3));            // gain 25 deg over 3 laps
  const aph = Math.pow(MU_E * Math.pow(Tph / (2 * Math.PI), 2), 1 / 3);
  const vApo = Math.sqrt(MU_E * (2 / 6791 - 1 / aph));
  burn(lv, S, retA, s => hyp(s.vx, s.vy) <= vApo, lv.accel * 0.5, 0.28);
  // count 3 apoapsis passages (r local max)
  let passes = 0, pr = hyp(S.x, S.y), pd = 0;
  coast(lv, S, s => { const r = hyp(s.x, s.y); const d = r - pr;
    if (pd > 0 && d <= 0) passes++;
    pd = d; pr = r; return passes >= 3; }, Tph * 3.6);
  burn(lv, S, proA, s => hyp(s.vx, s.vy) >= Math.sqrt(MU_E / hyp(s.x, s.y)), lv.accel * 0.25, 0.28);
  // terminal micro-phasing: close the residual phase angle with a one-lap bump
  const phase = s => { const [bx, by] = railPos(iss, s.t); return normDeg((Math.atan2(by, bx) - Math.atan2(s.y, s.x)) / DEG); };
  const phi = phase(S);
  if (Math.abs(phi) > 0.25) {
    const dvTrim = Math.abs(phi) / 141;               // deg per (km/s) of period change over one lap
    const d1 = phi > 0 ? retA : proA;
    const dv0 = S.dvUsed;
    burn(lv, S, d1, s => s.dvUsed - dv0 >= dvTrim, lv.accel * 0.1, 0.28);
    coast(lv, S, null, el(S).T);                      // exactly one trim-orbit lap
    if (phi > 0) burn(lv, S, proA, s => hyp(s.vx, s.vy) >= Math.sqrt(MU_E / hyp(s.x, s.y)), lv.accel * 0.1, 0.28);
    else burn(lv, S, retA, s => hyp(s.vx, s.vy) <= Math.sqrt(MU_E / hyp(s.x, s.y)), lv.accel * 0.1, 0.28);
  }
  let best = { d: 1e9, v: 1e9 };
  coast(lv, S, null, 12000, s => { const [bx, by] = railPos(iss, s.t), [bvx, bvy] = railVel(iss, s.t);
    const d = hyp(bx - s.x, by - s.y), v = hyp(bvx - s.vx, bvy - s.vy);
    if (d < best.d) best = { d, v }; });
  console.log(`   L6 detail: closest ${best.d.toFixed(1)} km @ rel ${(best.v * 1000).toFixed(0)} m/s`);
  report('6 Rendezvous', best.d < 30 && best.v < 0.04 && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L7 ----
(function () { const lv = L(7);
  function attempt(burnAng) {
    const S = mkSim(lv);
    coast(lv, S, s => Math.abs(normDeg((Math.atan2(s.y, s.x) / DEG) - burnAng)) < 3, 20000);
    coast(lv, S, s => Math.abs(normDeg((Math.atan2(s.y, s.x) / DEG) - burnAng)) < 0.3, 3000, null, 2);
    burn(lv, S, retA, s => { const o = el(s); return o.rp - R_E <= 45; }, lv.accel * 0.5, 0.2);
    let entryAng = null, pa;
    coast(lv, S, s => { const alt = hyp(s.x, s.y) - R_E;
      if (pa !== undefined && pa >= 80 && alt < 80) { entryAng = Math.atan2(s.y, s.x) / DEG; return true; }
      pa = alt; return false; }, 20000);
    return { S, entryAng };
  }
  const probe = attempt(120);
  const delta = normDeg(probe.entryAng - 120);          // signed travel from burn to entry
  const target = lv.zone.center / DEG;
  const final = attempt(normDeg(target - delta));
  const off = Math.abs(normDeg(final.entryAng - target));
  console.log(`   L7 detail: entry ${delta.toFixed(1)}° past burn point; final miss ${off.toFixed(2)}° (zone ±9°)`);
  report('7 Splashdown', off <= 9 && final.S.dvUsed * 1000 <= lv.dv, final.S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L8: TLI, adaptive lead anchor (player has CA marker) ----
(function () { const lv = L(8);
  const moon = lv.rails[0];
  const lead = s => { const [bx, by] = railPos(moon, s.t); return normDeg((Math.atan2(by, bx) - Math.atan2(s.y, s.x)) / DEG); };
  let bestOverall = null;
  for (const anchor of [137, 138.5, 140, 141.5]) {
    const S = mkSim(lv);
    coast(lv, S, s => Math.abs(lead(s) - anchor) < 3, 60000);
    coast(lv, S, s => Math.abs(lead(s) - anchor) < 0.2, 4000, null, 2);
    burn(lv, S, proA, s => { const o = el(s); return o.ra === null || o.ra >= 396000; }, lv.accel, 3.6);
    let minD = 1e12, hit = false;
    coast(lv, S, s => { const [bx, by] = railPos(moon, s.t); const d = hyp(bx - s.x, by - s.y);
      minD = Math.min(minD, d); if (d < 66100) { hit = true; return true; }
      return hyp(s.x, s.y) > 6e5; }, 7 * 86400);
    if (!bestOverall || minD < bestOverall.minD) bestOverall = { anchor, minD, dv: S.dvUsed, hit };
    if (hit) break;
  }
  console.log(`   L8 detail: anchor ${bestOverall.anchor}° -> min moon dist ${Math.round(bestOverall.minD)} km`);
  report('8 Moonshot', bestOverall.hit && bestOverall.dv * 1000 <= lv.dv, bestOverall.dv, lv.dv, lv.stars[0]);
})();

// ---- L9 ----
(function () { const lv = L(9), S = mkSim(lv);
  const moon = lv.rails[0];
  const rel = s => { const [bx, by] = railPos(moon, s.t), [bvx, bvy] = railVel(moon, s.t);
    return elements(MU_M, s.x - bx, s.y - by, s.vx - bvx, s.vy - bvy); };
  burn(lv, S, retA, s => { const o = rel(s); return o.eps < 0 && o.ra !== null && o.ra - R_M < 14000; }, lv.accel, 0.6);
  let ok = true, minAlt = 1e9;
  const T = rel(S).T;
  coast(lv, S, null, T * 1.1, s => {
    const [bx, by] = railPos(moon, s.t); const d = hyp(bx - s.x, by - s.y);
    minAlt = Math.min(minAlt, d - R_M);
    if (d > 66100 || d < R_M) ok = false; });
  const o = rel(S);
  console.log(`   L9 detail: apolune ${Math.round(o.ra - R_M)} km, perilune ${Math.round(minAlt)} km, bound=${o.eps < 0}`);
  report('9 Apollo 8', ok && o.eps < 0 && o.ra - R_M < 15000 && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L10: correction burn + post-flyby corridor trim ----
(function () { const lv = L(10), S = mkSim(lv);
  burn(lv, S, retA, s => s.dvUsed >= 0.020, lv.accel * 0.1, 0.15);
  let minMoon = 1e12, corridor = null, crash = false, pa, trimmed = false;
  coast(lv, S, s => {
    const [bx, by] = railPos(lv.rails[0], s.t);
    const dM = hyp(bx - s.x, by - s.y);
    minMoon = Math.min(minMoon, dM);
    if (dM < R_M) { crash = true; return true; }
    const rE = hyp(s.x, s.y), alt = rE - R_E;
    // post-flyby trim once, on the inbound leg
    if (!trimmed && minMoon < 30000 && dM > 90000 && rE < 300000) {
      trimmed = true;
      const pe = () => el(s).rp - R_E;
      const hSign = x => (x.x * x.vy - x.y * x.vx) > 0 ? 1 : -1;
      const tanUp = x => Math.atan2(x.y, x.x) + hSign(x) * Math.PI / 2;   // raises |h| -> raises Pe
      const tanDn = x => Math.atan2(x.y, x.x) - hSign(x) * Math.PI / 2;
      if (pe() < 0) burn(lv, s, tanUp, x => el(x).rp - R_E >= 40, lv.accel * 0.2, 0.15);
      else if (pe() > 150) burn(lv, s, tanDn, x => el(x).rp - R_E <= 110, lv.accel * 0.2, 0.15);
    }
    if (minMoon < 30000 && pa !== undefined && pa >= 400 && alt < 400) {
      const o = el(s); corridor = o.rp - R_E; return true; }
    pa = alt; return false;
  }, 10 * 86400);
  console.log(`   L10 detail: flyby ${Math.round(minMoon)} km, corridor Pe ${corridor === null ? 'none' : Math.round(corridor) + ' km'}, dv ${Math.round(S.dvUsed * 1000)}`);
  const ok = !crash && minMoon < 30000 && corridor !== null && corridor >= -300 && corridor <= 150 && S.dvUsed * 1000 <= lv.dv;
  report('10 Apollo 13', ok, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L11 ----
(function () { const lv = L(11), S = mkSim(lv);
  burn(lv, S, proA, s => s.dvUsed >= 0.004, lv.accel * 0.1, 0.12);
  let minMoon = 1e12, done = false, crash = false;
  coast(lv, S, s => {
    const [bx, by] = railPos(lv.rails[0], s.t);
    const d = hyp(bx - s.x, by - s.y);
    minMoon = Math.min(minMoon, d);
    if (d < R_M || hyp(s.x, s.y) < R_E + 70) { crash = true; return true; }
    if (d > 66100 && s.t > 4 * 86400) {
      const o = el(s);
      if (o.eps > 0 || (o.ra !== null && o.ra > 1.5e6)) { done = true; return true; }
      if (s.t > 7 * 86400) return true;
    }
    return false;
  }, 12 * 86400);
  const o = el(S);
  console.log(`   L11 detail: flyby ${Math.round(minMoon)} km, eps ${o.eps.toFixed(4)}`);
  report('11 Slingshot', done && !crash, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L12: adaptive lead anchor ----
(function () { const lv = L(12);
  const mars = lv.rails[1];
  const lead = s => { const [bx, by] = railPos(mars, s.t); return normDeg((Math.atan2(by, bx) - Math.atan2(s.y, s.x)) / DEG); };
  const S0 = mkSim(lv);
  coast(lv, S0, s => lead(s) <= 45.2, 200 * 86400);
  let best = null;
  for (let anchor = 45.0; anchor >= 43.0; anchor -= 0.2) {
    const S = clone(S0);
    coast(lv, S, s => lead(s) <= anchor, 40 * 86400, null, 20000);
    burn(lv, S, proA, s => { const o = elements(C.MU_S, s.x, s.y, s.vx, s.vy); return o.ra !== null && o.ra >= 1.524 * 1.496e8; }, lv.accel, 4.5);
    let minD = 1e12, hit = false;
    coast(lv, S, s => { const [bx, by] = railPos(mars, s.t); const d = hyp(bx - s.x, by - s.y);
      minD = Math.min(minD, d); if (d < 577000) { hit = true; return true; } return false; }, 330 * 86400);
    if (!best || minD < best.minD) best = { anchor: anchor.toFixed(1), minD, dv: S.dvUsed, hit };
    if (hit) break;
  }
  console.log(`   L12 detail: burn at lead ${best.anchor}° -> min Mars dist ${Math.round(best.minD).toLocaleString('en-US')} km (SOI 577,000)`);
  report('12 Mars', best.hit && best.dv * 1000 <= lv.dv, best.dv, lv.dv, lv.stars[0]);
})();

// ---- L13: L1 station-keeping with a dead-band servo ----
(function () { const lv = L(13), S = mkSim(lv);
  const b = lv.rails[0], w = b.omega, L1 = C.LAG_L1, D = C.R_MOON_ORB;
  // independent equilibrium check: re-solve L1 from scratch and compare to the game's
  const w2 = (MU_E + MU_M) / (D * D * D);
  const f = x => -MU_E / (x * x) + MU_M / ((D - x) * (D - x)) - MU_M / (D * D) + w2 * x;
  let lo = 0.5 * D, hi = 0.99 * D;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (f(lo) < 0) === (f(m) < 0) ? lo = m : hi = m; }
  const ok0 = Math.abs((lo + hi) / 2 - L1) < 50;
  const l1p = t => { const th = b.theta0 + w * t; return [Math.cos(th) * L1, Math.sin(th) * L1]; };
  const l1v = t => { const th = b.theta0 + w * t; return [-Math.sin(th) * w * L1, Math.cos(th) * w * L1]; };
  let hold = 0, maxD = 0, nBurns = 0, tPrev = 0;
  while (hold < 86400 && S.t < 8 * 86400 && S.dvUsed < 0.1) {
    stepOnce(lv, S, null, 0, 120);
    const [lx, ly] = l1p(S.t);
    const d = hyp(S.x - lx, S.y - ly);
    maxD = Math.max(maxD, d);
    hold = d <= 2500 ? hold + (S.t - tPrev) : 0; tPrev = S.t;
    if (d > 700) {                                   // servo: close at d/40,000 s on FINE thrust
      nBurns++;
      for (let i = 0; i < 20000; i++) {
        const [lx2, ly2] = l1p(S.t), [lvx2, lvy2] = l1v(S.t);
        const rx = S.x - lx2, ry = S.y - ly2;
        const ex = (lvx2 - rx / 40000) - S.vx, ey = (lvy2 - ry / 40000) - S.vy;
        if (hyp(ex, ey) < 0.0004) break;
        stepOnce(lv, S, Math.atan2(ey, ex), lv.accel * 0.1);
        hold = hyp(S.x - lx2, S.y - ly2) <= 2500 ? hold + (S.t - tPrev) : 0; tPrev = S.t;
      }
    }
  }
  console.log(`   L13 detail: hold ${(hold / 3600).toFixed(1)} h, max drift ${Math.round(maxD)} km, ${nBurns} corrections`);
  report('13 Halo', ok0 && hold >= 86400 && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L14: the M7 corridor flown blind (no prediction) — Johnson's 140° rule ----
(function () { const lv = L(14);
  function attempt(burnAng) {
    const S = mkSim(lv);
    coast(lv, S, s => Math.abs(normDeg((Math.atan2(s.y, s.x) / DEG) - burnAng)) < 3, 20000);
    coast(lv, S, s => Math.abs(normDeg((Math.atan2(s.y, s.x) / DEG) - burnAng)) < 0.3, 3000, null, 2);
    burn(lv, S, retA, s => { const o = el(s); return o.rp - R_E <= 45; }, lv.accel * 0.5, 0.2);
    let entryAng = null, pa;
    coast(lv, S, s => { const alt = hyp(s.x, s.y) - R_E;
      if (pa !== undefined && pa >= 80 && alt < 80) { entryAng = Math.atan2(s.y, s.x) / DEG; return true; }
      pa = alt; return false; }, 20000);
    return { S, entryAng };
  }
  // the pilot uses ONLY the briefed rule: burn ~140° of travel before the zone
  const target = lv.zone.center / DEG;
  const final = attempt(normDeg(target - 140));
  const off = Math.abs(normDeg(final.entryAng - target));
  console.log(`   L14 detail: blind 140°-rule entry misses zone centre by ${off.toFixed(2)}° (zone ±9°)`);
  report('14 Human Computer', lv.noPred === true && off <= 9 && final.S.dvUsed * 1000 <= lv.dv,
    final.S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L16 The Comet: one full engine-less revolution of 1P/Halley ----
// Story levels get pilots too. This one never touches the engine — it just runs the
// game's own integrator over the level's own setup() and asserts the objectives fire.
(function () { const lv = L(16), S = mkSim(lv);
  const done = lv.objectives.map(() => false);
  const T0 = 2 * Math.PI * Math.sqrt(Math.pow(C.HAL_A, 3) / C.MU_S);   // Kepler, independently
  let tWin = null, minR = 1e18, maxR = 0, nSteps = 0;
  while (S.t < T0 * 1.2 && isFinite(S.x)) {
    stepOnce(lv, S, null, 0);                       // engine-less: thrustAngle null, accel 0
    nSteps++;
    const r = hyp(S.x, S.y);
    minR = Math.min(minR, r); maxR = Math.max(maxR, r);
    lv.objectives.forEach((o, i) => {
      if (o.needsPrev && !done[i - 1]) return;
      if (o.test(S, lv)) done[i] = true;            // both are sticky
    });
    if (done.every(Boolean)) { tWin = S.t; break; }
  }
  const o = elements(C.MU_S, S.x, S.y, S.vx, S.vy);
  const perErr = Math.abs(tWin - T0) / T0;
  const aErr = Math.abs(o.a - C.HAL_A) / C.HAL_A;
  console.log(`   L16 detail: full orbit in ${(tWin / C.HAL_YR).toFixed(2)} yr vs Kepler ${(T0 / C.HAL_YR).toFixed(2)} yr ` +
    `(${(perErr * 100).toFixed(3)}%), r ${(minR / C.AU).toFixed(3)}–${(maxR / C.AU).toFixed(2)} AU, ` +
    `e ${o.e.toFixed(4)}, ${nSteps.toLocaleString('en-US')} substeps, Δv 0`);
  const ok = tWin !== null && perErr < 0.01 && aErr < 0.001 &&
    Math.abs(o.e - (1 - C.HAL_RP / C.HAL_A)) < 1e-4 &&
    maxR > 34.5 * C.AU && minR < 0.60 * C.AU && S.dvUsed === 0;
  report('16 The Comet', ok, S.dvUsed, lv.dv, 0);
})();

// ---- L17 The Invisible Planet: Le Verrier's method, flown headlessly ----
// Engine-less. The pilot runs the survey against the game's own integrator, watches the
// unmodelled tug (accelAt with Neptune, minus the two-body Sun term) reverse at conjunction,
// aims the telescope straight out from the Sun, and exposes a plate. The residual and hit
// test are the level's own methods — this drives real level data, not a copy.
(function () { const lv = L(17), S = mkSim(lv);
  S.att = Math.PI / 2;
  const done = lv.objectives.map(() => false);
  const YR = 365.25 * 86400;
  let tFound = null, resid = 0, missDeg = null, exposed = false;
  while (S.t < 40 * YR && isFinite(S.x) && tFound === null) {
    stepOnce(lv, S, null, 0);                       // coast; engine off
    lv._twinStep(S);                                // the Sun-only ephemeris twin (the game's own)
    lv.objectives.forEach((o, i) => {
      if (o.needsPrev && !done[i - 1]) return;
      if (o.test(S, lv)) done[i] = true;
    });
    resid = lv._resid(S);
    if (done[0] && !exposed) {                       // localize: at the tug's reversal, sight radially out
      const p = lv._pull(S, lv);
      if (p.rad > 0 && Math.abs(p.tan) < 0.05 * Math.abs(p.rad)) {
        exposed = true;
        S.att = Math.atan2(S.y, S.x);                // straight out from the Sun = at the mass
        missDeg = lv.expose(S, lv).missDeg;
        S.flags.discoveryRead = !!S.flags.found; // scripted pilot acknowledges the reveal
      }
    }
    if (done.every(Boolean)) tFound = S.t;
  }
  console.log(`   L17 detail: residual ${Math.round(resid).toLocaleString('en-US')} km at sighting, ` +
    `aim ${missDeg === null ? '—' : missDeg.toFixed(1) + '°'} off, Neptune revealed at ` +
    `${tFound === null ? '—' : (tFound / YR).toFixed(1) + ' yr'}, Δv 0`);
  const ok = tFound !== null && done.every(Boolean) && S.flags.found === true &&
    lv.rails[0].hidden === false && S.dvUsed === 0 && missDeg !== null && missDeg <= 8;
  report('17 The Invisible Planet', ok, S.dvUsed, lv.dv, 0);
})();

// ---- L18 At the Launchpad (P6): countdown, pad pin, gravity turn through drag, graded ----
// The pilot flies the level's own guidance program (L._guide) and runs the level's own
// tick every substep — the countdown, the pad contact, and the loss/heat bookkeeping all
// live there. test-atmo.js proves the corridor's two edges; this pilot is the benchmark.
(function () { const lv = L(18);
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: st.att, lock: null,
    dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
  const done = lv.objectives.map(() => false);
  const up = () => Math.atan2(S.y, S.x);
  let phase = 'pad', win = false;
  for (let i = 0; i < 300000 && !win; i++) {
    const h = hyp(S.x, S.y) - R_E;
    const o = el(S);
    let thrust = false;
    if (phase === 'pad') { S.att = up(); if ((S.flags.cd !== undefined ? S.flags.cd : 10) <= 0.05) phase = 'burn'; }
    else if (phase === 'burn') {
      const th = lv._guide(Math.max(h, 0)) * Math.PI / 180;
      S.att = th >= 89.9 * Math.PI / 180 && hyp(S.vx, S.vy) > 1 ? Math.atan2(S.vy, S.vx) : up() + th;
      thrust = true;
      if (o.ra !== null && o.ra - R_E >= 205) phase = 'coast';
    } else if (phase === 'coast') { if (h >= (o.ra - R_E) - 3) phase = 'circ'; }
    else if (phase === 'circ') { S.att = Math.atan2(S.vy, S.vx); thrust = true; }
    const eff = phase === 'circ' ? lv.accel * 0.25 : lv.accel;
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), thrust ? 0.35 : 5);
    let tv = null;
    if (thrust && S.dvLeft > 0) { tv = [Math.cos(S.att) * eff, Math.sin(S.att) * eff];
      const u = Math.min(eff * dt, S.dvLeft); S.dvLeft -= u; S.dvUsed += u; }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    lv.tick(S, lv, done);
    lv.objectives.forEach((ob, j) => { if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv); if (r) done[j] = true; else if (!ob.sticky) done[j] = false; });
    if (done.every(Boolean)) win = true;
    if (lv.fail(S, lv)) break;
  }
  console.log(`   L18 detail: gravity loss ${Math.round((S.flags.gloss || 0) * 1000)}, drag loss ` +
    `${Math.round((S.flags.dloss || 0) * 1000)}, max-Q ${((S.flags.qPk || 0) / 1000).toFixed(1)} kPa — vs 7,788 ideal`);
  report('18 Launchpad', win && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L19 The Long Way Round (P6): the bi-elliptic high road, graded ----
(function () { const lv = L(19), S = mkSim(lv);
  S.dvLeft = lv.dv / 1000;
  const done = lv.objectives.map(() => false);
  const r2 = 20 * (R_E + 300), rb = 350000;
  const vr = () => (S.x * S.vx + S.y * S.vy) / hyp(S.x, S.y);
  const stepB = (ang, eff, cap) => {
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), ang === null ? (cap || 1e18) : 0.35);
    const tv = ang === null ? null : [Math.cos(ang) * eff, Math.sin(ang) * eff];
    if (tv) S.dvUsed += eff * dt;
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
  };
  while (el(S).ra === null || el(S).ra < rb - 2500) stepB(proA(S), lv.accel);
  while (el(S).ra < rb - 40) stepB(proA(S), lv.accel * 0.1);
  while (vr() > -1e-9) stepB(null, 0, 400);                       // exact apoapsis
  while (el(S).rp < r2 - 20) stepB(proA(S), lv.accel * 0.25);
  while (-vr() > -1e-9) stepB(null, 0, 400);                      // exact periapsis
  while (el(S).ra > r2 + 850) stepB(retA(S), lv.accel * 0.25);
  for (let i = 0; i < 4000 && !done.every(Boolean); i++) {
    lv.objectives.forEach((ob, j) => { if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv); if (r) done[j] = true; else if (!ob.sticky) done[j] = false; });
    if (!done.every(Boolean)) stepB(null, 0, 60);
  }
  console.log(`   L19 detail: high road ${Math.round(S.dvUsed * 1000)} m/s vs Hohmann's 4,134 — Sternfeld wins past ratio 11.94`);
  report('19 Bi-elliptic', done.every(Boolean) && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L20 Free Fuel, Hot Air (P6): aerobraking at Mars, graded ----
(function () { const lv = L(20), MU = C.MU_MARS, RM = C.R_MARS;
  const st = lv.setup();
  const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: 0, lock: null,
    dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
  const done = lv.objectives.map(() => false);
  const rel = () => elements(MU, S.x, S.y, S.vx, S.vy);
  let mode = 'lower', trimTo = 0, passPk = 0, prevVr = 0, win = false;
  for (let i = 0; i < 600000 && !win; i++) {
    const o = rel();
    const vr = (S.x * S.vx + S.y * S.vy) / hyp(S.x, S.y);
    const atAp = prevVr > 0 && vr <= 0;
    let thrust = false, fine = false;
    if (mode === 'lower') {
      if (o.rp - RM <= 105) mode = 'passes';
      else { S.att = Math.atan2(-S.vy, -S.vx); thrust = true; fine = true; }
    }
    if (mode === 'passes') {
      if (S.flags.heat > passPk) passPk = S.flags.heat || 0;
      if (atAp) {
        if (o.ra !== null && o.ra - RM <= 990) mode = 'raise';
        else { const want = (o.ra - RM > 4000) ? 105 : (o.ra - RM > 2000) ? 112 : 118;
          if (o.rp - RM < want - 1 || passPk > 0.78 * lv.drag.heatMax) { mode = 'trim'; trimTo = Math.max(want, o.rp - RM + 4); } }
        passPk = 0;
      }
    }
    if (mode === 'trim') { if (o.rp - RM >= trimTo) mode = 'passes';
      else { S.att = Math.atan2(S.vy, S.vx); thrust = true; fine = true; } }
    if (mode === 'raise') { if (o.rp - RM >= 136) mode = 'hold';
      else { S.att = Math.atan2(S.vy, S.vx); thrust = true; } }
    prevVr = vr;
    const eff = lv.accel * (fine ? 0.1 : 1);
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t, undefined, S.vx, S.vy), thrust ? 0.35 : 1e9);
    let tv = null;
    if (thrust && S.dvLeft > 0) { tv = [Math.cos(S.att) * eff, Math.sin(S.att) * eff];
      const u = Math.min(eff * dt, S.dvLeft); S.dvLeft -= u; S.dvUsed += u; }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    lv.tick(S, lv, done);
    lv.objectives.forEach((ob, j) => { if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv); if (r) done[j] = true; else if (!ob.sticky) done[j] = false; });
    if (done.every(Boolean)) win = true;
    if (lv.fail(S, lv)) break;
    if (S.t > 6e6) break;
  }
  console.log(`   L20 detail: ${S.flags.passes || 0} engine-silent drag passes vs a derived 1,093 m/s engine bill`);
  report('20 Aerobraking', win && S.dvUsed * 1000 <= lv.dv, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L21 The Patient Flame (P6): the ion spiral, graded ----
(function () { const lv = L(21), S = mkSim(lv);
  S.dvLeft = lv.dv / 1000;
  const done = lv.objectives.map(() => false);
  let win = false;
  for (let i = 0; i < 400000 && !win; i++) {
    const o = el(S);
    const burn = o.rp - R_E < 34786;                              // one continuous prograde whisper
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), burn ? lv.burnDt : 60);
    let tv = null;
    if (burn && S.dvLeft > 0) { const a = proA(S);
      tv = [Math.cos(a) * lv.accel, Math.sin(a) * lv.accel];
      const u = Math.min(lv.accel * dt, S.dvLeft); S.dvLeft -= u; S.dvUsed += u; }
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    lv.tick(S, lv, done);
    lv.objectives.forEach((ob, j) => { if (ob.needsPrev && !done[j - 1]) return;
      const r = ob.test(S, lv); if (r) done[j] = true; else if (!ob.sticky) done[j] = false; });
    if (done.every(Boolean)) win = true;
  }
  console.log(`   L21 detail: ${(S.flags.burnT / 86400).toFixed(1)} days of continuous thrust — ` +
    `${Math.round(S.dvUsed * 1000)} m/s vs M05's 3,853 chemical (the Oberth toll)`);
  report('21 Ion spiral', win && S.dvUsed * 1000 <= lv.dv && S.dvUsed > 3.853, S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- L22 Move a World (P6): DART — window sweep, then a terminal-guidance endgame ----
(function () { const lv = L(22);
  const rock = lv.rails[1];
  const lead = s => { const [bx, by] = railPos(rock, s.t); return normDeg((Math.atan2(by, bx) - Math.atan2(s.y, s.x)) / DEG); };
  function attempt(anchor, terminal) {
    const st = lv.setup();
    const S = { t: 0, x: st.x, y: st.y, vx: st.vx, vy: st.vy, att: 0, lock: null,
      dvLeft: lv.dv / 1000, dvUsed: 0, flags: {} };
    let phase = 'wait';
    for (let i = 0; i < 500000; i++) {
      const [bx, by] = railPos(rock, S.t), [bvx, bvy] = railVel(rock, S.t);
      const rx = S.x - bx, ry = S.y - by, rvx = S.vx - bvx, rvy = S.vy - bvy;
      const d = hyp(rx, ry), rv = hyp(rvx, rvy);
      let ang = null, eff = lv.accel;
      if (phase === 'wait') { if (lead(S) <= anchor) phase = 'burn'; }
      else if (phase === 'burn') {
        const o = elements(C.MU_S, S.x, S.y, S.vx, S.vy);
        if (o.ra !== null && o.ra >= 1.08 * 1.496e8) phase = 'coast'; else ang = proA(S);
      } else if (phase === 'coast' && terminal && rv > 1e-6) {
        /* Terminal guidance — DART's own job. Only inside the window where straight-line
           extrapolation of the relative motion is honest: over more than ~3 days the Sun's
           differential pull curves the geometry and the "miss vector" is a phantom. */
        const tgo = -(rx * rvx + ry * rvy) / (rv * rv);   // time to the closest approach
        if (tgo > 90 && tgo < 2.5e5) {
          const mx = rx + rvx * tgo, my = ry + rvy * tgo; // the miss vector, ⊥ to v_rel
          const m = hyp(mx, my);
          const dvNeed = m / tgo;                          // lateral Δv that nulls it exactly
          // throttle to the need: a full-thrust substep overshoots a small miss by
          // hundreds of km at long range and the loop chatters its tanks dry
          if (dvNeed > 2e-5) { ang = Math.atan2(-my, -mx); eff = Math.min(lv.accel, dvNeed / 0.35); }
        }
      }
      const dtCap = d < 1e4 ? 1 : d < 1e5 ? 5 : d < 3e6 ? 60 : 20000;
      const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), ang !== null ? 0.35 : dtCap);
      let tv = null;
      if (ang !== null && S.dvLeft > 0) { tv = [Math.cos(ang) * eff, Math.sin(ang) * eff];
        const u = Math.min(eff * dt, S.dvLeft); S.dvLeft -= u; S.dvUsed += u; }
      const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, tv);
      S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
      lv.tick(S, lv, []);                            // the level's own segment CA detector
      if (S.flags.hit) return { S, hit: true };
      if (S.flags.minD !== undefined && S.flags.minD < 3e5 && S.flags.d > S.flags.minD * 4 && S.flags.d > 5e4)
        return { S, hit: false };                    // flew past — read the miss and stop
      if (S.t > 3.2e7) return { S, hit: false };
    }
    return { S, hit: false };
  }
  // window sweep, coarse → fine (the CA marker + FINE trims of live play, as arithmetic)…
  let best = null;
  const sweep = list => { for (const a of list) {
    const r = attempt(a, false);
    if (!best || (r.S.flags.minD || 1e18) < (best.minD || 1e18)) best = { a, minD: r.S.flags.minD || 1e18 };
  } };
  sweep([10.6, 10.2, 9.8, 9.4]);
  sweep([-0.15, -0.1, -0.05, 0.05, 0.1, 0.15].map(d => best.a + d));
  sweep([-0.02, -0.01, 0.01, 0.02].map(d => best.a + d));
  // …then the real run: same window, terminal guidance live for the last few days
  const fin = attempt(best.a, true);
  console.log(`   L22 detail: window sweep best ${Math.round(best.minD).toLocaleString('en-US')} km at lead ${best.a}°; ` +
    `with terminal guidance: ${fin.hit ? 'IMPACT at ' + (fin.S.flags.hitV * 1000).toFixed(0) + ' m/s' : 'miss ' + (fin.S.flags.minD || 0).toFixed(1) + ' km'}`);
  report('22 DART', fin.hit && fin.S.dvUsed * 1000 <= lv.dv, fin.S.dvUsed, lv.dv, lv.stars[0]);
})();

// ---- The Wager (Payoff P2): every real mission commits the player before the sky answers.
// The rule is derived from the configs, not quoted: a level owes a wager iff it is a
// graded mission or a story level — not a tutorial, not the free-flight sandbox.
(function () {
  const owes = l => (!l.free || l.badge === 'STORY') && !l.tut && l.n !== 15;
  const owed = LEVELS.filter(owes);
  const missing = owed.filter(l => !l.predict).map(l => 'L' + l.n);
  const malformed = owed.filter(l => l.predict && !(
    typeof l.predict.q === 'string' && l.predict.q.length > 20 &&
    Array.isArray(l.predict.choices) && l.predict.choices.length >= 3 &&
    l.predict.choices.filter(c => c.ok).length === 1 &&
    typeof l.predict.good === 'string' && l.predict.good.length > 60 &&
    typeof l.predict.bad === 'string' && l.predict.bad.length > 60
  )).map(l => 'L' + l.n);
  const stray = LEVELS.filter(l => !owes(l) && l.predict).map(l => 'L' + l.n);
  const ok = missing.length === 0 && malformed.length === 0 && stray.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Wager coverage: ${owed.length} missions owe a wager, ` +
    (ok ? 'all carry a well-formed one (1 ok choice, real reveals), none stray on tutorials/sandbox'
        : `missing=[${missing}] malformed=[${malformed}] stray=[${stray}]`));
  res.push(ok);
})();

console.log(res.every(Boolean) ? '\nALL PASS' : '\nSOME FAILED');
