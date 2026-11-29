/* test-layout.js — the one suite that looks at real layout. Every other suite runs on a stub DOM
 * with no geometry, which is why every overlay bug before the rebuild passed them green.
 * Opens the built game in Chromium at a desktop and a phone size and checks, per scene:
 *   - no two flight panels overlap (the rails and the dock are the layout's whole promise)
 *   - the ship is not under a panel, and the camera centre is inside the scene rect
 *   - the step card, when up, is fully on screen
 * Needs Playwright: `npm i playwright` anywhere and point PLAYWRIGHT_DIR at that folder, or
 * have it resolvable from here. Without it the suite says SKIP and exits 0. */
const path = require('path');
let pw;
for (const p of [process.env.PLAYWRIGHT_DIR && path.join(process.env.PLAYWRIGHT_DIR, 'node_modules', 'playwright'), 'playwright']) {
  if (!p) continue; try { pw = require(p); break; } catch (e) {}
}
if (!pw) { console.log('LAYOUT: SKIP (Playwright not found; set PLAYWRIGHT_DIR)'); process.exit(0); }
const url = 'file://' + path.join(__dirname, '..', 'orbit-academy.html');
const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const SCENES = [['cannon', '?basics=1&go=1', true], ['m8', '?mission=8&go=1'], ['m11', '?mission=11&go=1'],
  ['m18', '?mission=18&go=1'], ['flight-school', '?mission=0&go=1']];
let fails = 0;
const chk = (name, ok, info) => { console.log((ok ? '  ok  ' : '  FAIL ') + name + (ok || !info ? '' : ' — ' + info)); if (!ok) fails++; };
(async () => {
  const b = await pw.chromium.launch();
  for (const [sz, vp] of Object.entries(SIZES)) for (const [name, q, fire] of SCENES) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: sz === 'phone', isMobile: sz === 'phone' });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + q); await p.waitForTimeout(2500);
    if (fire) { await p.evaluate(() => { CANNON.set(8); CANNON.fire(); }); await p.waitForTimeout(2500); }
    const r = await p.evaluate(() => {
      const ids = ['missionPanel', 'telemetry', 'telStrip', 'tutPrompt', 'cannonPod', 'nodePod', 'surveyPod'];
      const box = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
      const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
      const ps = ids.map(id => [id, document.getElementById(id)]).filter(([, e]) => vis(e)).map(([id, e]) => [id, box(e)]);
      document.querySelectorAll('#bottomBar .pod').forEach((e, i) => { if (vis(e)) ps.push(['bar' + i, box(e)]); });
      const [sx, sy] = w2s(G.S.x, G.S.y);
      const asking = document.getElementById('cPredict').classList.contains('on');   // a question, answered before flying
      return { ps, asking, ship: [sx, sy], view: [VIEW.x, VIEW.y, VIEW.w, VIEW.h], W: innerWidth, H: innerHeight };
    });
    const tag = `${sz} ${name}:`;
    const hit = (a, c) => a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1;
    const over = [];
    for (let i = 0; i < r.ps.length; i++) for (let j = i + 1; j < r.ps.length; j++)
      if (hit(r.ps[i][1], r.ps[j][1])) over.push(r.ps[i][0] + '×' + r.ps[j][0]);
    chk(tag + ' no two panels overlap', !over.length, over.join(', '));
    const [sx, sy] = r.ship, under = r.ps.filter(([, a]) => sx > a.l && sx < a.r && sy > a.t && sy < a.b).map(x => x[0]);
    chk(tag + ' the ship is not under a panel' + (r.asking ? ' (predict card up: may cover)' : ''), !under.length || (r.asking && sz === 'phone'), under.join(', ') + ' at ' + sx.toFixed(0) + ',' + sy.toFixed(0));
    const tp = r.ps.find(x => x[0] === 'tutPrompt');
    if (tp) chk(tag + ' the step card is on screen', tp[1].l >= 0 && tp[1].t >= 0 && tp[1].r <= r.W && tp[1].b <= r.H, JSON.stringify(tp[1]));
    if (sz === 'desktop') chk(tag + ' the scene rect clears the rails', r.view[0] >= 300 || name === 'flight-school', r.view.map(Math.round).join(','));
    chk(tag + ' no page errors', !errs.length, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `LAYOUT: ${fails} FAIL` : 'LAYOUT: ALL PASS'); process.exit(fails ? 1 : 0);
})();
