// Trajectory tuning for Orbit Academy — same physics the game will use.
// Earth-centered frame, Moon on circular rails, tidal correction term included.

const muE = 398600.4418;      // km^3/s^2
const muM = 4902.800066;
const RE = 6371, RM = 1737.4;
const rMoon = 384400;
const omegaM = Math.sqrt((muE + muM) / (rMoon ** 3)); // rad/s

function moonPos(theta0, t) {
  const th = theta0 + omegaM * t;
  return [rMoon * Math.cos(th), rMoon * Math.sin(th)];
}
function moonVel(theta0, t) {
  const th = theta0 + omegaM * t;
  return [-rMoon * omegaM * Math.sin(th), rMoon * omegaM * Math.cos(th)];
}

function accel(x, y, theta0, t) {
  const r3 = Math.pow(x * x + y * y, 1.5);
  let ax = -muE * x / r3, ay = -muE * y / r3;
  const [mx, my] = moonPos(theta0, t);
  const dx = mx - x, dy = my - y;
  const d3 = Math.pow(dx * dx + dy * dy, 1.5);
  const m3 = Math.pow(mx * mx + my * my, 1.5);
  ax += muM * (dx / d3 - mx / m3);
  ay += muM * (dy / d3 - my / m3);
  return [ax, ay];
}

function adaptDt(x, y, theta0, t, C = 0.015) {
  const rE = Math.hypot(x, y);
  const [mx, my] = moonPos(theta0, t);
  const dM = Math.hypot(mx - x, my - y);
  const tE = Math.sqrt(rE ** 3 / muE), tM = Math.sqrt(dM ** 3 / muM);
  return Math.min(Math.max(C * Math.min(tE, tM), 0.05), 60000);
}

function rk4(s, theta0, t, dt) {
  const [x, y, vx, vy] = s;
  const [a1x, a1y] = accel(x, y, theta0, t);
  const [a2x, a2y] = accel(x + vx * dt / 2, y + vy * dt / 2, theta0, t + dt / 2);
  const v2x = vx + a1x * dt / 2, v2y = vy + a1y * dt / 2;
  const [a3x, a3y] = accel(x + v2x * dt / 2, y + v2y * dt / 2, theta0, t + dt / 2);
  const v3x = vx + a2x * dt / 2, v3y = vy + a2y * dt / 2;
  const [a4x, a4y] = accel(x + v3x * dt, y + v3y * dt, theta0, t + dt);
  const v4x = vx + a3x * dt, v4y = vy + a3y * dt;
  return [
    x + dt / 6 * (vx + 2 * v2x + 2 * v3x + v4x),
    y + dt / 6 * (vy + 2 * v2y + 2 * v3y + v4y),
    vx + dt / 6 * (a1x + 2 * a2x + 2 * a3x + a4x),
    vy + dt / 6 * (a1y + 2 * a2y + 2 * a3y + a4y),
  ];
}

// ---- T1: integrator stability, 20 orbits at 400 km ----
(function t1() {
  const r0 = RE + 400, v0 = Math.sqrt(muE / r0);
  let s = [r0, 0, 0, v0], t = 0;
  const T = 2 * Math.PI * Math.sqrt(r0 ** 3 / muE);
  let rmin = r0, rmax = r0;
  while (t < 20 * T) {
    const dt = adaptDt(s[0], s[1], 0, t);
    s = rk4(s, 0, t, dt); t += dt;
    const r = Math.hypot(s[0], s[1]);
    rmin = Math.min(rmin, r); rmax = Math.max(rmax, r);
  }
  console.log(`T1 stability: 20 orbits, r drift ${(rmax - rmin).toFixed(4)} km (period ${(T / 60).toFixed(1)} min)`);
})();

// ---- T2: TLI lead angle sweep (L8) ----
(function t2() {
  const r0 = RE + 300, vc = Math.sqrt(muE / r0);
  let best = null;
  for (let lead = 100; lead <= 145; lead += 1.5) {
    const th0 = lead * Math.PI / 180;
    let s = [r0, 0, 0, vc + 3.14], t = 0, minD = 1e12;
    while (t < 7 * 86400) {
      const dt = adaptDt(s[0], s[1], th0, t);
      s = rk4(s, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const d = Math.hypot(mx - s[0], my - s[1]);
      if (d < minD) minD = d;
      if (Math.hypot(s[0], s[1]) > 500000) break;
    }
    if (!best || minD < best.minD) best = { lead, minD };
  }
  console.log(`T2 TLI: best lead ${best.lead}° -> closest approach ${Math.round(best.minD)} km (SOI 66100)`);
})();

// ---- T3: L9 lunar capture from perilune ----
(function t3() {
  const th0 = 0.8; // arbitrary moon angle
  const [mx, my] = moonPos(th0, 0), [mvx, mvy] = moonVel(th0, 0);
  const u = [mx / rMoon, my / rMoon];          // Earth->Moon unit
  const tang = [-u[1], u[0]];
  const rp = RM + 110, vinf = 0.83;
  const vp = Math.sqrt(vinf * vinf + 2 * muM / rp);
  // ship at perilune on far side, moving retrograde-tangential, after 0.372 retro burn:
  const vburn = vp - 0.372;
  let s = [mx + rp * u[0], my + rp * u[1], mvx + vburn * tang[0], mvy + vburn * tang[1]];
  let t = 0, maxAlt = 0, minAlt = 1e9, escaped = false;
  while (t < 86400) {
    const dt = adaptDt(s[0], s[1], th0, t);
    s = rk4(s, th0, t, dt); t += dt;
    const [Mx, My] = moonPos(th0, t);
    const d = Math.hypot(Mx - s[0], My - s[1]);
    if (d > 66100) { escaped = true; break; }
    maxAlt = Math.max(maxAlt, d - RM); minAlt = Math.min(minAlt, d - RM);
  }
  console.log(`T3 capture: vp=${vp.toFixed(3)}, after 0.372 retro -> escaped=${escaped}, apolune ${Math.round(maxAlt)} km, perilune ${Math.round(minAlt)} km`);
})();

// ---- T4: free-return search (L10) ----
function flyReturn(v0, leadDeg, tMax = 12 * 86400) {
  const th0 = leadDeg * Math.PI / 180;
  const r0 = RE + 300;
  let s = [r0, 0, 0, v0], t = 0;
  let minMoon = 1e12, tMoonCA = 0, sAtCA = null;
  let minEarthAfter = 1e12, crashedMoon = false;
  while (t < tMax) {
    const dt = adaptDt(s[0], s[1], th0, t);
    s = rk4(s, th0, t, dt); t += dt;
    const [mx, my] = moonPos(th0, t);
    const dM = Math.hypot(mx - s[0], my - s[1]);
    if (dM < minMoon) { minMoon = dM; tMoonCA = t; sAtCA = s.slice(); }
    if (dM < RM) { crashedMoon = true; break; }
    const rE = Math.hypot(s[0], s[1]);
    if (t > tMoonCA + 3600 && tMoonCA > 0 && minMoon < 40000) minEarthAfter = Math.min(minEarthAfter, rE);
    if (rE < RE) break;
    if (rE > 1.5e6) break;
  }
  return { minMoon, tMoonCA, minEarthAfter, crashedMoon, th0 };
}

(function t4() {
  let cands = [];
  for (let v0 = 10.84; v0 <= 10.96; v0 += 0.004) {
    for (let lead = 100; lead <= 150; lead += 2) {
      const r = flyReturn(v0, lead);
      if (!r.crashedMoon && r.minMoon > 2200 && r.minMoon < 20000 && r.minEarthAfter < 60000) {
        cands.push({ v0: +v0.toFixed(4), lead, ...r });
      }
    }
  }
  cands.sort((a, b) => a.minEarthAfter - b.minEarthAfter);
  console.log(`T4 free-return candidates: ${cands.length}`);
  for (const c of cands.slice(0, 8)) {
    console.log(`  v0=${c.v0} lead=${c.lead}° moonCA=${Math.round(c.minMoon)} km, EarthPe alt after=${Math.round(c.minEarthAfter - RE)} km, tCA=${(c.tMoonCA / 86400).toFixed(2)} d`);
  }
})();

// ---- T5: slingshot geometry (L11) ----
function sling(offsetDeg) {
  // ship at apoapsis of 20000km-alt x rMoon ellipse, at angle 0; moon trails by offsetDeg
  const rpE = RE + 20000, raE = rMoon;
  const a = (rpE + raE) / 2;
  const vApo = Math.sqrt(muE * (2 / raE - 1 / a));
  const th0 = -offsetDeg * Math.PI / 180;
  let s = [raE, 0, 0, vApo], t = 0;
  let minMoon = 1e12, crashed = false, eps = -1;
  while (t < 8 * 86400) {
    const dt = adaptDt(s[0], s[1], th0, t);
    s = rk4(s, th0, t, dt); t += dt;
    const [mx, my] = moonPos(th0, t);
    const dM = Math.hypot(mx - s[0], my - s[1]);
    minMoon = Math.min(minMoon, dM);
    if (dM < RM) { crashed = true; break; }
    const rE = Math.hypot(s[0], s[1]);
    if (rE < RE + 70) { crashed = true; break; }
    if (t > 3 * 86400 && dM > 100000) {
      const v2 = s[2] ** 2 + s[3] ** 2;
      eps = v2 / 2 - muE / rE;
      break;
    }
  }
  return { minMoon, crashed, eps };
}

(function t5() {
  console.log('T5 slingshot sweep (moon trailing angle -> flyby dist, post-flyby energy):');
  for (let off = 2; off <= 20; off += 1) {
    const r = sling(off);
    console.log(`  offset ${off}°: flyby ${Math.round(r.minMoon)} km, crashed=${r.crashed}, eps=${r.eps.toFixed(4)} ${r.eps > 0 ? 'ESCAPE' : ''}`);
  }
})();

// ---- T6: powered slingshot — prograde burn at lunar perilune ----
function slingPowered(offsetDeg, burnDv) {
  const rpE = RE + 20000, raE = rMoon;
  const a = (rpE + raE) / 2;
  const vApo = Math.sqrt(muE * (2 / raE - 1 / a));
  const th0 = -offsetDeg * Math.PI / 180;
  let s = [raE, 0, 0, vApo], t = 0;
  let lastD = 1e12, burned = false, minMoon = 1e12;
  while (t < 10 * 86400) {
    const dt = adaptDt(s[0], s[1], th0, t);
    s = rk4(s, th0, t, dt); t += dt;
    const [mx, my] = moonPos(th0, t);
    const dM = Math.hypot(mx - s[0], my - s[1]);
    minMoon = Math.min(minMoon, dM);
    if (dM < RM) return { crashed: true };
    if (!burned && dM < 20000 && dM > lastD) { // just passed perilune
      const v = Math.hypot(s[2], s[3]);
      s[2] += burnDv * s[2] / v; s[3] += burnDv * s[3] / v;
      burned = true;
    }
    lastD = dM;
    const rE = Math.hypot(s[0], s[1]);
    if (t > 3 * 86400 && dM > 100000) {
      return { eps: (s[2] ** 2 + s[3] ** 2) / 2 - muE / rE, minMoon, crashed: false };
    }
  }
  return { eps: -9, minMoon, crashed: false };
}
(function t6() {
  console.log('T6 powered flyby (offset, perilune burn -> eps):');
  for (const [off, dv] of [[8, 0.06], [8, 0.08], [8, 0.10], [8.5, 0.08], [8.5, 0.10], [9, 0.10], [7.8, 0.06], [7.8, 0.08]]) {
    const r = slingPowered(off, dv);
    console.log(`  offset ${off}° dv=${dv}: flyby ${Math.round(r.minMoon)} km, eps=${r.crashed ? 'CRASH' : r.eps.toFixed(4)} ${!r.crashed && r.eps > 0 ? 'ESCAPE ✓' : ''}`);
  }
})();

// ---- T7: L10 start-state generation (12h into coast, slightly off free-return) ----
function coastState(v0, leadDeg, tOut) {
  const th0 = leadDeg * Math.PI / 180;
  let s = [RE + 300, 0, 0, v0], t = 0;
  while (t < tOut) {
    const dt = Math.min(adaptDt(s[0], s[1], th0, t), tOut - t);
    s = rk4(s, th0, t, dt); t += dt;
  }
  return { s, moonTheta: th0 + omegaM * t };
}
(function t7() {
  for (const v0 of [10.868, 10.876, 10.884, 10.892]) {
    const r = flyReturn(v0, 132);
    console.log(`T7 v0=${v0} lead=132: moonCA=${Math.round(r.minMoon)} km, EarthPe alt=${r.minEarthAfter < 1e11 ? Math.round(r.minEarthAfter - RE) : 'n/a'} km, crashedMoon=${r.crashedMoon}`);
  }
  // chosen "off" trajectory start at t=+12h
  const { s, moonTheta } = coastState(10.884, 132, 43200);
  console.log(`T7 start state (v0=10.884, t=+12h): x=${s[0].toFixed(1)} y=${s[1].toFixed(1)} vx=${s[2].toFixed(5)} vy=${s[3].toFixed(5)} moonTheta=${moonTheta.toFixed(6)} rad, r=${Math.round(Math.hypot(s[0], s[1]))} km`);
  // verify a small correction at start can restore free return: try retro/prograde trims
  for (const trim of [-0.020, -0.015, -0.010, -0.006, 0, 0.006]) {
    const th0 = moonTheta; // moon angle at new t=0
    const v = Math.hypot(s[2], s[3]);
    let st = [s[0], s[1], s[2] + trim * s[2] / v, s[3] + trim * s[3] / v], t = 0;
    let minMoon = 1e12, tCA = 0, minEafter = 1e12, crashM = false;
    while (t < 10 * 86400) {
      const dt = adaptDt(st[0], st[1], th0, t);
      st = rk4(st, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const dM = Math.hypot(mx - st[0], my - st[1]);
      if (dM < minMoon) { minMoon = dM; tCA = t; }
      if (dM < RM) { crashM = true; break; }
      const rE = Math.hypot(st[0], st[1]);
      if (tCA > 0 && t > tCA + 3600 && minMoon < 40000) minEafter = Math.min(minEafter, rE);
      if (rE < RE || rE > 1.5e6) break;
    }
    console.log(`  trim ${trim >= 0 ? '+' : ''}${trim}: moonCA=${Math.round(minMoon)} km, EarthPe alt=${minEafter < 1e11 ? Math.round(minEafter - RE) : 'n/a'} km${crashM ? ' CRASHED MOON' : ''}`);
  }
})();

// ---- T8: L10 — 2D correction grid from a slightly-hot coast state ----
(function t8() {
  for (const v0base of [10.878, 10.880, 10.882]) {
    const { s, moonTheta } = coastState(v0base, 132, 43200);
    console.log(`T8 base v0=${v0base}: start r=${Math.round(Math.hypot(s[0], s[1]))} km, v=${Math.hypot(s[2], s[3]).toFixed(4)}, moonTheta=${moonTheta.toFixed(6)}`);
    // uncorrected outcome
    const outc = propFrom(s, moonTheta, 0, 0);
    console.log(`  uncorrected: moonCA=${Math.round(outc.minMoon)}, EarthPe alt=${fmtPe(outc)}`);
    let good = [];
    for (let tg = -0.03; tg <= 0.031; tg += 0.01) {
      for (let rd = -0.03; rd <= 0.031; rd += 0.01) {
        const o = propFrom(s, moonTheta, tg, rd);
        const peAlt = o.minEarthAfter - RE;
        if (!o.crashM && o.minMoon > 2000 && o.minMoon < 30000 && peAlt > -300 && peAlt < 200) {
          good.push({ tg: +tg.toFixed(3), rd: +rd.toFixed(3), ca: Math.round(o.minMoon), pe: Math.round(peAlt), dv: Math.hypot(tg, rd) });
        }
      }
    }
    good.sort((a, b) => a.dv - b.dv);
    console.log(`  corridor solutions: ${good.length}`);
    for (const g of good.slice(0, 5)) console.log(`    tang=${g.tg} rad=${g.rd} (dv=${g.dv.toFixed(3)}): moonCA=${g.ca}, Pe alt=${g.pe}`);
  }
  function fmtPe(o) { return o.minEarthAfter < 1e11 ? Math.round(o.minEarthAfter - RE) : 'no-return'; }
  function propFrom(s0, th0, tang, rad) {
    const v = Math.hypot(s0[2], s0[3]);
    const tx = s0[2] / v, ty = s0[3] / v;         // tangential unit
    const rx = -ty, ry = tx;                       // normal unit
    let st = [s0[0], s0[1], s0[2] + tang * tx + rad * rx, s0[3] + tang * ty + rad * ry];
    let t = 0, minMoon = 1e12, tCA = 0, minEarthAfter = 1e12, crashM = false;
    while (t < 10 * 86400) {
      const dt = adaptDt(st[0], st[1], th0, t);
      st = rk4(st, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const dM = Math.hypot(mx - st[0], my - st[1]);
      if (dM < minMoon) { minMoon = dM; tCA = t; }
      if (dM < RM) { crashM = true; break; }
      const rE = Math.hypot(st[0], st[1]);
      if (tCA > 0 && t > tCA + 3600 && minMoon < 40000) minEarthAfter = Math.min(minEarthAfter, rE);
      if (rE < RE || rE > 1.5e6) break;
    }
    return { minMoon, minEarthAfter, crashM };
  }
})();

// ---- T9: L11 slingshot — trims from offset-10° start ----
(function t9() {
  const rpE = RE + 20000, raE = rMoon;
  const a = (rpE + raE) / 2;
  const vApo = Math.sqrt(muE * (2 / raE - 1 / a));
  const th0 = -10 * Math.PI / 180;
  console.log('T9 slingshot trims from 10° offset (success: apo>1.5e6 or eps>0):');
  for (let tg = -0.05; tg <= 0.051; tg += 0.01) {
    let s = [raE, 0, tg >= 0 ? 0 : 0, vApo + tg], t = 0; // tangential trim = along +y
    let minMoon = 1e12, crashed = false, eps = null, apo = null;
    while (t < 9 * 86400) {
      const dt = adaptDt(s[0], s[1], th0, t);
      s = rk4(s, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const dM = Math.hypot(mx - s[0], my - s[1]);
      minMoon = Math.min(minMoon, dM);
      if (dM < RM) { crashed = true; break; }
      const rE = Math.hypot(s[0], s[1]);
      if (rE < RE + 70) { crashed = true; break; }
      if (t > 3 * 86400 && dM > 100000) {
        const v2 = s[2] ** 2 + s[3] ** 2;
        eps = v2 / 2 - muE / rE;
        if (eps < 0) {
          const aa = -muE / (2 * eps);
          const hh = s[0] * s[3] - s[1] * s[2];
          const ee = Math.sqrt(Math.max(0, 1 + 2 * eps * hh * hh / (muE * muE)));
          apo = aa * (1 + ee);
        }
        break;
      }
    }
    const ok = !crashed && eps !== null && (eps > 0 || (apo !== null && apo > 1.5e6));
    console.log(`  trim ${tg.toFixed(2)}: flyby ${Math.round(minMoon)} km, eps=${eps === null ? 'n/a' : eps.toFixed(3)}, apo=${apo === null ? '-' : Math.round(apo / 1000) + 'k'} ${crashed ? 'CRASH' : ''} ${ok ? 'SUCCESS ✓' : ''}`);
  }
})();

// ---- T10: L11 slingshot start-at-perigee, moon angle sweep + trims ----
(function t10() {
  const rpE = RE + 20000;
  const a = (rpE + rMoon) / 2;
  const vPe = Math.sqrt(muE * (2 / rpE - 1 / a));
  console.log(`T10: perigee start v=${vPe.toFixed(4)} km/s at r=${rpE}`);
  function run(th0deg, trim) {
    const th0 = th0deg * Math.PI / 180;
    let s = [rpE, 0, 0, vPe + trim], t = 0;
    let minMoon = 1e12, crashed = false, eps = null, apo = null;
    while (t < 12 * 86400) {
      const dt = adaptDt(s[0], s[1], th0, t);
      s = rk4(s, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const dM = Math.hypot(mx - s[0], my - s[1]);
      minMoon = Math.min(minMoon, dM);
      if (dM < RM) { crashed = true; break; }
      const rE = Math.hypot(s[0], s[1]);
      if (rE < RE + 70) { crashed = true; break; }
      if (t > 4 * 86400 && dM > 100000) {
        eps = (s[2] ** 2 + s[3] ** 2) / 2 - muE / rE;
        if (eps < 0) {
          const aa = -muE / (2 * eps);
          const hh = s[0] * s[3] - s[1] * s[2];
          const ee = Math.sqrt(Math.max(0, 1 + 2 * eps * hh * hh / (muE * muE)));
          apo = aa * (1 + ee);
        }
        break;
      }
    }
    return { minMoon, crashed, eps, apo };
  }
  for (let th = 94; th <= 106; th += 1) {
    const r = run(th, 0);
    console.log(`  th0=${th}° untrimmed: flyby ${Math.round(r.minMoon)} km ${r.crashed ? 'CRASH' : `eps=${r.eps?.toFixed(3)} apo=${r.apo ? Math.round(r.apo / 1000) + 'k' : 'hyperbolic'}`}`);
  }
  console.log('  trims around chosen th0:');
  for (const th of [99, 100, 101]) {
    for (let trim = -0.04; trim <= 0.041; trim += 0.01) {
      const r = run(th, trim);
      const ok = !r.crashed && r.eps !== null && (r.eps > 0 || (r.apo && r.apo > 1.5e6));
      console.log(`    th0=${th}° trim=${trim.toFixed(2)}: flyby ${Math.round(r.minMoon)} km ${r.crashed ? 'CRASH' : `eps=${r.eps?.toFixed(3)} apo=${r.apo ? Math.round(r.apo / 1e3) + 'k' : 'HYPERBOLIC'}`} ${ok ? 'SUCCESS ✓' : ''}`);
    }
  }
})();

// ---- T11: L10 exact start state (v0=10.880) ----
(function t11() {
  const { s, moonTheta } = coastState(10.880, 132, 43200);
  console.log(`T11 L10 start: x=${s[0].toFixed(2)}, y=${s[1].toFixed(2)}, vx=${s[2].toFixed(6)}, vy=${s[3].toFixed(6)}, moonTheta=${moonTheta.toFixed(6)}`);
})();

// ---- T12: fine sweep of the 104-105° cliff + trims at chosen angle ----
(function t12() {
  const rpE = RE + 20000;
  const a = (rpE + rMoon) / 2;
  const vPe = Math.sqrt(muE * (2 / rpE - 1 / a));
  function run(th0deg, trim) {
    const th0 = th0deg * Math.PI / 180;
    let s = [rpE, 0, 0, vPe + trim], t = 0;
    let minMoon = 1e12, crashed = false, eps = null, apo = null;
    while (t < 12 * 86400) {
      const dt = adaptDt(s[0], s[1], th0, t);
      s = rk4(s, th0, t, dt); t += dt;
      const [mx, my] = moonPos(th0, t);
      const dM = Math.hypot(mx - s[0], my - s[1]);
      minMoon = Math.min(minMoon, dM);
      if (dM < RM) { crashed = true; break; }
      const rE = Math.hypot(s[0], s[1]);
      if (rE < RE + 70) { crashed = true; break; }
      if (t > 4 * 86400 && dM > 100000) {
        eps = (s[2] ** 2 + s[3] ** 2) / 2 - muE / rE;
        if (eps < 0) {
          const aa = -muE / (2 * eps);
          const hh = s[0] * s[3] - s[1] * s[2];
          const ee = Math.sqrt(Math.max(0, 1 + 2 * eps * hh * hh / (muE * muE)));
          apo = aa * (1 + ee);
        }
        break;
      }
    }
    return { minMoon, crashed, eps, apo };
  }
  for (let th = 104.0; th <= 105.05; th += 0.1) {
    const r = run(th, 0);
    console.log(`  th0=${th.toFixed(1)}°: flyby ${Math.round(r.minMoon)} km ${r.crashed ? 'CRASH' : `eps=${r.eps?.toFixed(3)} apo=${r.apo ? Math.round(r.apo / 1000) + 'k' : 'HYPERBOLIC'}`}`);
  }
  console.log('  trims (m/s-scale) at chosen angles:');
  for (const th of [104.4, 104.5, 104.6]) {
    for (const trim of [-0.004, -0.002, 0, 0.002, 0.004, 0.006, 0.008]) {
      const r = run(th, trim);
      const ok = !r.crashed && r.eps !== null && (r.eps > 0 || (r.apo && r.apo > 1.5e6));
      console.log(`    th0=${th}° trim=${(trim * 1000).toFixed(0)}m/s: flyby ${Math.round(r.minMoon)} km ${r.crashed ? 'CRASH' : `eps=${r.eps?.toFixed(3)} apo=${r.apo ? Math.round(r.apo / 1e3) + 'k' : 'HYP'}`} ${ok ? 'SUCCESS ✓' : ''}`);
    }
  }
})();
