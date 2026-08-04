#!/usr/bin/env node
/* Headless test for THE BALANCE POINTS (Payoff slice P1).
 *
 * Mission 13 (Halo Station) already existed — the slice's discovery, recorded in
 * PLAN-STATUS-payoff.md §2 — so this suite is the ground-rule-1 payment the level never
 * had, plus pins on the wiring the slice added (Field Guide #lagrange, Explain Mode on
 * the L1 readouts). Everything physical is RE-DERIVED here from the game's constants,
 * independently of lagSolve/lagRadial, and then checked against what the game ships:
 *
 *   1. The three in-line balance points, found by bisection on a force balance written
 *      from first principles — never read from the game's solver.
 *   2. The saddle is REAL: a ship parked at L1 with the game's own rk4 and no thrust
 *      drifts off exponentially, on the timescale the physics implies — the claim the
 *      briefing and the fail text make, which nothing previously integrated.
 *   3. The level tells the truth about itself: the stated insertion error is the real
 *      spawn, the fail line fires at the stated radius, and the story wiring (journey
 *      beat, journal cards, Explain rows, guide section) all resolve.
 *
 * Usage: node test-lagrange.js  ->  LAGRANGE: ALL PASS */
'use strict';
const fs = require('fs'), path = require('path');
const C = require('./core.js');
const { LEVELS, railPos, adaptDt, rk4, hyp, MU_E, MU_M } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });
const lv = LEVELS.find(l => l.n === 13);
const D = C.R_MOON_ORB, DAY = 86400;

let ok = true;
const chk = (name, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
  if (!cond) ok = false;
};

/* ================= 1. the balance points, re-derived from first principles ============ */
/* Co-rotating at the Earth–Moon rate w, a point on the line balances when gravity from
   both bodies plus the frame's centrifugal term nets to the Moon-pull the FRAME itself
   needs (the rail is Earth-centred, so the moon's pull on the frame origin is zero and
   the balance is against w²x directly — the same convention the rail integrator uses).
   Written out here from the physics, not copied from lagRadial. */
const w2 = (MU_E + MU_M) / (D * D * D);
const net = {
  // net radial acceleration (positive = outward) for a co-rotating point at x from Earth
  L1: x => -MU_E / (x * x) + MU_M / ((D - x) * (D - x)) - MU_M / (D * D) + w2 * x,
  L2: x => -MU_E / (x * x) - MU_M / ((x - D) * (x - D)) - MU_M / (D * D) + w2 * x,
  L3: x => -MU_E / (x * x) - MU_M / ((D + x) * (D + x)) + MU_M / (D * D) + w2 * x,
};
function bisect(f, lo, hi) {
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2;
    (f(lo) < 0) === (f(m) < 0) ? lo = m : hi = m; }
  return (lo + hi) / 2;
}
const mine = {
  L1: bisect(net.L1, 0.4 * D, 0.999 * D),
  L2: bisect(net.L2, 1.001 * D, 1.5 * D),
  L3: bisect(net.L3, 0.7 * D, 1.3 * D),
};
chk('the derived points land in the right order: Earth < L1 < Moon < L2, L3 ~ a lunar distance',
  0 < mine.L1 && mine.L1 < D && D < mine.L2 && Math.abs(mine.L3 / D - 1) < 0.05,
  `L1=${Math.round(mine.L1).toLocaleString('en-US')} L2=${Math.round(mine.L2).toLocaleString('en-US')} L3=${Math.round(mine.L3).toLocaleString('en-US')} km`);
chk('the game\'s LAG_L1 is the same equilibrium, within 1 km',
  Math.abs(C.LAG_L1 - mine.L1) < 1, `game=${C.LAG_L1.toFixed(1)} derived=${mine.L1.toFixed(1)}`);
chk('...and LAG_L2', Math.abs(C.LAG_L2 - mine.L2) < 1,
  `game=${C.LAG_L2.toFixed(1)} derived=${mine.L2.toFixed(1)}`);
chk('...and LAG_L3', Math.abs(C.LAG_L3 - mine.L3) < 1,
  `game=${C.LAG_L3.toFixed(1)} derived=${mine.L3.toFixed(1)}`);
chk('the textbook sanity check: L1 sits near the Hill-sphere estimate D·(μM/3μE)^⅓ short of the Moon',
  (() => { const hill = D * Math.pow(MU_M / (3 * MU_E), 1 / 3);
    return Math.abs((D - mine.L1) / hill - 1) < 0.15; })(),
  `D−L1=${Math.round(D - mine.L1).toLocaleString('en-US')} km`);

/* ================= 2. the saddle is real: park, don't correct, watch it leave ========= */
/* Level 13's briefing: "L1 is a saddle point... a hilltop along the other [direction]".
   The fail text: "You slid off the saddle." Integrate the claim: a ship parked at the
   derived L1 (a 10 km nudge along the unstable Earth–Moon line as the seed — the level's
   own insertion error is 180× larger), co-rotating exactly, engine cold, through the
   game's own rk4 against the level's own rail. */
const b = lv.rails[0];
chk('the level\'s rail rotates at the rate the balance was derived for',
  Math.abs(b.omega - Math.sqrt(w2)) / b.omega < 1e-12 && b.orbitR === D);
const w = b.omega;
const l1p = t => { const th = b.theta0 + w * t; return [Math.cos(th) * mine.L1, Math.sin(th) * mine.L1]; };
function park(offsetKm) {
  const th = b.theta0, r = mine.L1 + offsetKm, v = w * r;
  return { t: 0, x: Math.cos(th) * r, y: Math.sin(th) * r,
    vx: -Math.sin(th) * v, vy: Math.cos(th) * v };
}
function driftAfter(S, tEnd, capKm) {
  while (S.t < tEnd) {
    const dt = Math.min(adaptDt(lv, S.x, S.y, S.t), 120);
    const ns = rk4(lv, [S.x, S.y, S.vx, S.vy], S.t, dt, null);
    S.x = ns[0]; S.y = ns[1]; S.vx = ns[2]; S.vy = ns[3]; S.t += dt;
    const [lx, ly] = l1p(S.t);
    if (capKm && hyp(S.x - lx, S.y - ly) > capKm) return { t: S.t, d: hyp(S.x - lx, S.y - ly) };
  }
  const [lx, ly] = l1p(S.t);
  return { t: S.t, d: hyp(S.x - lx, S.y - ly) };
}
const S = park(10);
const a1 = driftAfter(S, 60 * DAY, 100);      // time to grow 10 km -> 100 km
const a2 = driftAfter(S, 60 * DAY, 1000);     // ...and on to 1,000 km
const a3 = driftAfter(S, 60 * DAY, 50000);    // ...and past the level's own fail radius
chk('an uncorrected park leaves: 10 km of error grows past 100 km, then 1,000, then the 50,000 km fail line',
  a1.d >= 100 && a2.d >= 1000 && a3.d >= 50000 && a1.t < a2.t && a2.t < a3.t,
  `t(100km)=${(a1.t / DAY).toFixed(1)}d  t(1000km)=${(a2.t / DAY).toFixed(1)}d  t(50000km)=${(a3.t / DAY).toFixed(1)}d`);
/* Exponential means the e-folding time is the same however you measure it: the 100→1,000
   leg and the 1,000→50,000 leg must agree on τ (within the tolerance the saddle's slower
   stable mode admits), and τ must be the days-scale the physics implies — not hours
   (that would be a bug) and not months (that would be a different, gentler system). */
const tau1 = (a2.t - a1.t) / Math.log(1000 / 100);
const tau2 = (a3.t - a2.t) / Math.log(50000 / 1000);
chk('the growth is exponential with a days-scale e-folding time, measured twice and agreeing',
  tau1 > 0.2 * DAY && tau1 < 30 * DAY && tau2 > 0.2 * DAY && tau2 < 30 * DAY &&
  tau1 / tau2 < 3 && tau2 / tau1 < 3,
  `tau=${(tau1 / DAY).toFixed(2)}d / ${(tau2 / DAY).toFixed(2)}d`);

/* ================= 3. the level tells the truth about itself ================= */
const st = lv.setup();
chk('the stated insertion error is the real spawn: 1,800 km high on the L1 radius, 3 m/s hot',
  Math.abs(hyp(st.x, st.y) - (C.LAG_L1 + 1800)) < 1 &&
  Math.abs(hyp(st.vx, st.vy) - (w * C.LAG_L1 + 0.003)) < 1e-9);
chk('the fail line fires exactly at the radius the message threatens, and not inside it',
  !!lv.fail({ flags: { l1d: 50001 } }) && !lv.fail({ flags: { l1d: 49999 } }));
chk('the L-point markers are on for this level', lv.lPoints === true);
chk('the objectives are the 6-hour then 24-hour hold the brief promises',
  lv.objectives.length === 2 && /6 continuous hours/.test(lv.objectives[0].label) &&
  /24 continuous hours/.test(lv.objectives[1].label) && lv.objectives[1].needsPrev === true);

/* ---- story + reference wiring, pinned against the shipped sources ---- */
const html = fs.readFileSync(path.join(__dirname, '..', 'orbit-academy.html'), 'utf8');
const guide = fs.readFileSync(path.join(__dirname, '..', 'field-guide.html'), 'utf8');
chk('the journal pays Euler and Lagrange: real cards, mission-13 unlock for Lagrange',
  /k:'euler',n:'Leonhard Euler'/.test(html) && /k:'lagrange',n:'Joseph-Louis Lagrange'/.test(html) &&
  /8:'euler'/.test(html) && /13:'lagrange'/.test(html));
chk('the Journey flies the promise: Act VI carries beat 13 before the EHT reprise',
  (() => { const act6 = html.slice(html.indexOf("key:'modern'"), html.indexOf('_flat:null'));
    const i13 = act6.indexOf('n:13'), ieht = act6.indexOf('eht:true');
    return i13 > 0 && ieht > i13; })());
chk('Explain Mode reaches the L1 readouts, and both point at the guide\'s #lagrange',
  /l1dist:\s*\{ term:'L1 distance',\s*anchor:'lagrange', row:'L1 DIST'/.test(html) &&
  /hold:\s*\{ term:'Station hold',\s*anchor:'lagrange', row:'HOLD'/.test(html));
chk('the Field Guide has the section the anchors point at, and it teaches the saddle',
  /<section id="lagrange">/.test(guide) && /saddle/i.test(guide.slice(guide.indexOf('id="lagrange"'))) &&
  /Euler/.test(guide.slice(guide.indexOf('id="lagrange"'), guide.indexOf('id="lagrange"') + 3000)));
chk('the guide\'s numbers match the game\'s story: JWST at 2–4 m/s a year, Trojans at L4/L5',
  (() => { const s = guide.slice(guide.indexOf('id="lagrange"'), guide.indexOf('id="lagrange"') + 4000);
    return /2–4 m\/s/.test(s) && /Trojan/.test(s); })());

console.log(ok ? '\nLAGRANGE: ALL PASS' : '\nLAGRANGE: FAILURES ABOVE');
process.exit(ok ? 0 : 1);
