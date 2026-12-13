#!/usr/bin/env node
/* SAVE CODE: progress is per-browser localStorage, so it travels as copy-and-paste text.
   Round trip, rejection of anything that is not a save, replace-not-merge, and the old-save
   migrations still running on a pasted code. Usage: node test-savecode.js -> SAVECODE: ALL PASS */
'use strict';
const { SAVE } = require('./core.js');
let ok = true;
const chk = (name, cond, info) => { console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (info !== undefined ? '  ' + info : '')); if (!cond) ok = false; };
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };

const fresh = JSON.stringify(SAVE.data);
Object.assign(SAVE.data, { unlocked: 9, stars: { l1: 3, l8: 2 }, best: { l1: 812 }, done: { 'l-4': true },
  journal: { newton: 1 }, runs: { l1: 'abc-_123' }, palette: 'cb', ui: { note: 'Kondratyuk — “quotes” é' } });
const code = SAVE.code();
chk('a code is plain text starting OA1.', /^OA1\.[A-Za-z0-9+/=]+$/.test(code), code.length + ' chars');
const back = SAVE.fromCode(code);
chk('it decodes to exactly the save, unicode included', JSON.stringify(back) === JSON.stringify(SAVE.data));
chk('pasting with line breaks or spaces still works', JSON.stringify(SAVE.fromCode('  ' + code.slice(0, 20) + '\n' + code.slice(20) + ' ')) === JSON.stringify(back));
chk('garbage, other JSON and empty input are refused', [
  '', 'hello', 'OA1.', 'OA1.!!!!', 'OA1.' + btoa('[1,2]'), 'OA1.' + btoa('{"stars":{}}'),
  'OA1.' + btoa('{"unlocked":"9","stars":{}}'), Buffer.from(JSON.stringify(back)).toString('base64'), null, undefined].every(c => SAVE.fromCode(c) === null));
const before = JSON.stringify(SAVE.data);
chk('a refused code changes nothing', SAVE.loadCode('nope') === false && JSON.stringify(SAVE.data) === before);

// another browser: a different, smaller save is REPLACED by the pasted one, not merged
SAVE.data = JSON.parse(fresh); Object.assign(SAVE.data, { unlocked: 2, stars: { l3: 1 }, palette: 'std' });
chk('loading replaces this browser\'s progress with the code\'s', SAVE.loadCode(code) &&
  SAVE.data.unlocked === 9 && SAVE.data.stars.l3 === undefined && SAVE.data.stars.l8 === 2 && SAVE.data.palette === 'cb');
chk('…and is stored, so it survives a reload', JSON.parse(store['orbit-academy-v1']).unlocked === 9);
chk('…and keys the code lacks come back as defaults, not as this browser\'s leftovers',
  (() => { SAVE.data.wellDone = true; SAVE.loadCode('OA1.' + btoa('{"unlocked":3,"stars":{}}')); return SAVE.data.wellDone === false && SAVE.data.unlocked === 3; })());
// old saves still migrate when they arrive as a code
SAVE.loadCode('OA1.' + btoa(JSON.stringify({ unlocked: 15, stars: {}, done: { 'l-2': true, 'l-3': true } })));
chk('a pre-P6 code migrates unlocked 15 → 18 and the old cannon lessons fold into l-4',
  SAVE.data.unlocked === 18 && SAVE.data.done['l-4'] === true && !('l-2' in SAVE.data.done) && !('l-3' in SAVE.data.done));

console.log(ok ? '\nSAVECODE: ALL PASS' : '\nSAVECODE: SOME FAILED');
process.exitCode = ok ? 0 : 1;
