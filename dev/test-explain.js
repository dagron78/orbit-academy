#!/usr/bin/env node
/* Headless regression for EXPLAIN MODE + the Field Guide.
 *
 * Two halves, no browser needed:
 *   A. Consistency — the EXPLAIN registry (in orbit-academy.html), the data-explain tags in
 *      the HTML, and the sections/TOC in field-guide.html all agree. This is the anti-drift
 *      guarantee that build-field-guide.py enforces at build time, re-checked against the
 *      emitted file.
 *   B. Runtime — loads the whole <script> into a stubbed DOM (same technique as test-well.js)
 *      and exercises the toggle, the HUD row builder's tagging, and the tooltip build.
 *
 * Run field-guide.html's build first (build-field-guide.py) so part A sees the current guide.
 * Usage:  cd dev && node test-explain.js       Required output: EXPLAIN: ALL PASS
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'orbit-academy.html'), 'utf8');
const guide = fs.readFileSync(path.join(ROOT, 'field-guide.html'), 'utf8');
let ok = true;
const chk = (n, c, d) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (d ? '  ' + d : '')); if (!c) ok = false; };

/* ---------------- A. consistency ---------------- */
const regMatch = html.match(/const EXPLAIN = (\{[\s\S]*?\n\});/);
const docMatch = html.match(/const DOCS_URL = '([^']+)'/);
const cbox = {}; vm.createContext(cbox);
vm.runInContext('var EXPLAIN=' + regMatch[1] + ';', cbox);
const EXPLAIN = cbox.EXPLAIN;

chk('EXPLAIN registry parses', !!EXPLAIN && Object.keys(EXPLAIN).length >= 20, Object.keys(EXPLAIN).length + ' keys');
chk('every entry has term + tip + anchor', Object.values(EXPLAIN).every(e => e.term && e.tip && e.anchor));
chk('DOCS_URL points at the relative guide', docMatch && docMatch[1] === 'field-guide.html', docMatch && docMatch[1]);

const ids = new Set([...guide.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]));
const badAnchor = [...new Set(Object.values(EXPLAIN).map(e => e.anchor))].filter(a => !ids.has(a));
chk('every registry anchor has a guide section', badAnchor.length === 0, badAnchor.join(',') || 'all matched');

// static data-explain="X" tags in the HTML (skip the row-builder's dynamic "'+k+'" literal)
const tags = [...new Set([...html.matchAll(/data-explain="([^"]+)"/g)].map(m => m[1]))].filter(t => t !== "'+k+'");
const badTag = tags.filter(t => !EXPLAIN[t]);
chk('every static data-explain tag is a real key', badTag.length === 0, badTag.join(',') || tags.join(','));

// every row: label really appears as a HUD readout label in the game
const hudLabels = new Set(['ALT', 'VEL', 'AP', 'PE', 'ECC', 'PERIOD']);
for (const m of html.matchAll(/\[\s*'([^']+)'\s*,/g)) hudLabels.add(m[1]);
const rows = Object.values(EXPLAIN).filter(e => e.row).map(e => e.row);
const badRow = rows.filter(r => !hudLabels.has(r));
chk('every row: label exists as a HUD readout', badRow.length === 0, badRow.join(' | ') || rows.length + ' rows');

const toc = [...guide.matchAll(/<li><a href="#([^"]+)"/g)].map(m => m[1]);
chk('field guide TOC links all resolve', toc.length > 0 && toc.every(a => ids.has(a)), toc.length + ' entries');

/* ---------------- B. runtime (stubbed DOM) ---------------- */
let clock = 0;
function ctxStub() {
  const g = { addColorStop() {} };
  const c = { canvas: null, globalAlpha: 1, shadowBlur: 0, createLinearGradient: () => g,
    createRadialGradient: () => g, createPattern: () => null, measureText: t => ({ width: String(t).length * 6 }),
    getImageData: () => ({ data: [] }) };
  for (const m of ['setTransform','transform','save','restore','translate','rotate','scale','clearRect','fillRect',
    'strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','quadraticCurveTo','bezierCurveTo',
    'rect','fill','stroke','clip','fillText','strokeText','setLineDash','drawImage']) c[m] = () => {};
  return c;
}
function elStub(id) {
  return { id, style: {}, dataset: {}, children: [], textContent: '', value: '', disabled: false, onclick: null, _html: '',
    _attr: {}, get innerHTML() { return this._html; }, set innerHTML(v) { this._html = v; if (v === '') this.children.length = 0; },
    classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); },
      toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; on ? this.s.add(c) : this.s.delete(c); return on; } },
    get className() { return [...this.classList.s].join(' '); },
    set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); },
    appendChild(k) { this.children.push(k); return k; }, removeChild(k) { const i = this.children.indexOf(k); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener() {}, removeEventListener() {},
    setAttribute(k, v) { this._attr[k] = v; }, getAttribute(k) { return this._attr[k]; },
    getContext: () => ctxStub(), getBoundingClientRect: () => ({ left: 100, top: 50, bottom: 70, right: 180, width: 80, height: 20 }),
    querySelectorAll: () => [], querySelector: () => null,
    focus() {}, blur() {} };
}
const els = {};
const document = { getElementById(id) { return els[id] || (els[id] = elStub(id)); }, createElement(t) { return elStub(t); },
  addEventListener() {}, body: elStub('body'), documentElement: elStub('html') };
const win = { innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {},
  requestAnimationFrame() { return 1; }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  performance: { now: () => clock }, AudioContext: undefined, webkitAudioContext: undefined };
const src = html.match(/<script>\n([\s\S]*)<\/script>/)[1]
  + '\n;globalThis.__X={G,UI,LEVELS,EXPLAIN,EXP,DOCS_URL};\n';
const sb = { document, window: win, localStorage: win.localStorage, performance: win.performance,
  requestAnimationFrame: win.requestAnimationFrame, setTimeout, clearTimeout, console,
  Math, JSON, Date, isFinite, isNaN, parseFloat, parseInt, Number, String, Array, Object, Set, Map, Error,
  navigator: { userAgent: 'node' }, globalThis: null };
sb.globalThis = sb; sb.self = sb; sb.top = sb; vm.createContext(sb);
try { vm.runInContext(src, sb, { filename: 'orbit-academy.html<script>' }); }
catch (e) { chk('page script loads with explain wiring', false, e.message + '\n' + e.stack); }
const R = sb.__X;
chk('page script loaded and EXP is wired', !!R && typeof R.EXP === 'object');

if (R && R.EXP) {
  chk('explain off by default', !document.body.classList.contains('explain'));
  chk('explain button aria reflects off', els.explainBtn.getAttribute('aria-pressed') === 'false');

  R.EXP.toggle();
  chk('toggle adds body.explain', document.body.classList.contains('explain'));
  chk('toggle sets aria-pressed true', els.explainBtn.getAttribute('aria-pressed') === 'true');

  // updateHud on a level with extra rows tags both base and per-level cells
  const L = R.LEVELS.find(l => l.hud && /TGT DIST/.test(String(l.hud)));
  const S = Object.assign({ att: 0, lock: null, dvLeft: L.dv / 1000, dvUsed: 0, t: 100, flags: { dTgt: 5, vTgt: 0.01 } }, L.setup());
  R.G.L = L; R.G.S = S; R.G.demo = false; R.G.over = false; R.G.objDone = L.objectives.map(() => false);
  R.UI.updateHud();
  const tel = els.telTable.innerHTML;
  chk('base telemetry cells tagged (ALT/AP/PE)', /data-explain="alt"/.test(tel) && /data-explain="ap"/.test(tel) && /data-explain="pe"/.test(tel));
  chk('per-level telemetry cell tagged (TGT DIST)', /data-explain="tgtdist"/.test(tel));

  // tooltip build for a tagged element points at the right anchor, new tab, noopener
  const fake = elStub('x'); fake.setAttribute('data-explain', 'ap');
  R.EXP.show(fake);
  const tip = els.explainTip.innerHTML;
  chk('tooltip renders the term', /Apoapsis/.test(tip));
  chk('tooltip links to the matched anchor', tip.includes('href="' + R.DOCS_URL + '#apsides"') && /target="_blank"/.test(tip) && /rel="noopener"/.test(tip));
  chk('tooltip is shown', els.explainTip.classList.contains('on'));

  R.EXP.toggle();
  chk('toggle off removes body.explain and hides tip', !document.body.classList.contains('explain') && !els.explainTip.classList.contains('on'));
}

console.log(ok ? '\nEXPLAIN: ALL PASS' : '\nEXPLAIN: FAILURES');
process.exit(ok ? 0 : 1);
