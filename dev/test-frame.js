#!/usr/bin/env node
/* Which body paths are drawn relative to (frameOf). M09 = always the Moon; the sandbox (L15,
 * frameAuto) = the Moon only while ORBITING it (inside SOI and bound), so LEO and a lunar
 * flyby stay Earth-drawn. Usage: node test-frame.js -> FRAME: ALL PASS */
'use strict';
const C = require('./core.js');
const { LEVELS, frameOf, railPos, railVel, circ, R_E, R_M, MU_M } = C;
LEVELS.forEach(l => { l.mu = l.central.mu; });
let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const L9 = LEVELS.find(l => l.n === 9), L15 = LEVELS.find(l => l.n === 15);
const s9 = Object.assign({ t: 0 }, L9.setup());
ok(frameOf(L9, s9) && frameOf(L9, s9).key === 'moon', 'M09: Moon frame from the first frame (hyperbolic arrival)');
const leo = Object.assign({ t: 0 }, L15.setup());
ok(frameOf(L15, leo) === null, 'L15 in LEO: Earth frame');
const b = L15.rails[0], t = 1000, [mx, my] = railPos(b, t), [mvx, mvy] = railVel(b, t);
const r = R_M + 500, vc = Math.sqrt(MU_M / r);
const orbit = { t, x: mx + r, y: my, vx: mvx, vy: mvy + vc };
ok(frameOf(L15, orbit) && frameOf(L15, orbit).key === 'moon', 'L15 in low lunar orbit: Moon frame');
const flyby = { t, x: mx + r, y: my, vx: mvx, vy: mvy + vc * 1.6 };
ok(frameOf(L15, flyby) === null, 'L15 on a lunar flyby (hyperbolic): Earth frame');
for (const n of [8, 10, 11, 13]) ok(!LEVELS.find(l => l.n === n).frame, 'M' + String(n).padStart(2, '0') + ' keeps the Earth frame');
console.log(bad ? 'FRAME: ' + bad + ' FAILED' : 'FRAME: ALL PASS'); process.exit(bad ? 1 : 0);
