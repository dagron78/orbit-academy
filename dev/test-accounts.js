#!/usr/bin/env node
/* Accounts server (server/orbit-api.mjs) on a throwaway database: sign up, sign in, sessions,
   the save merge that must never lose progress, and the refusals (bad names, short passwords,
   wrong passwords, cross-site writes, oversized bodies, rate limit, deleted accounts).
   Usage: node test-accounts.js -> ACCOUNTS: ALL PASS */
'use strict';
const os = require('os'), path = require('path'), fs = require('fs');
let ok = true;
const chk = (name, cond, info) => { console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (info !== undefined ? '  ' + info : '')); if (!cond) ok = false; };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oa-acct-'));
  process.env.DB = path.join(dir, 'test.db'); process.env.COOKIE_SECURE = '0';
  const { server, mergeSave, db } = await import('../server/orbit-api.mjs');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (method, p, body, sid, extra = {}) => {
    const h = { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(sid ? { Cookie: 'oa_sid=' + sid } : {}), ...extra };
    const r = await fetch(base + p, { method, headers: h, body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
    const sc = r.headers.get('set-cookie') || '', m = /oa_sid=([^;]*)/.exec(sc);
    return { status: r.status, json: await r.json().catch(() => null), sid: m ? m[1] : undefined, cookie: sc };
  };

  const guest = { unlocked: 6, stars: { l1: 3, l2: 1 }, best: { l1: 900, l2: 1500 }, runs: { l1: 'A1', l2: 'A2' },
    done: { 'l-4': true }, palette: 'std', wellDone: false, sandbox: { l900: { stars: 1, best: 800, done: true } } };

  // sign up carries the guest's progress into the new account
  let r = await call('POST', '/api/signup', { username: 'Ada_L', password: 'hunter22', save: guest });
  chk('sign up creates the account, lower-cases the name and keeps the guest save', r.status === 201 &&
    r.json.username === 'ada_l' && r.json.save.unlocked === 6, r.status);
  chk('…and sets an HttpOnly, SameSite=Lax session cookie scoped to /api', /HttpOnly/.test(r.cookie) && /SameSite=Lax/.test(r.cookie) && /Path=\/api/.test(r.cookie));
  const sidA = r.sid;
  chk('the database holds a hash of the token, never the token', !db.prepare('SELECT 1 FROM sessions WHERE tok=?').get(sidA));
  chk('the database holds a scrypt hash, never the password', /^scrypt\$/.test(db.prepare("SELECT pw FROM users WHERE name='ada_l'").get().pw));
  chk('the same name in other case is taken', (await call('POST', '/api/signup', { username: 'ADA_L', password: 'whatever1' })).status === 409);
  chk('bad names and short passwords are refused', (await call('POST', '/api/signup', { username: 'ab', password: 'longenough' })).status === 400 &&
    (await call('POST', '/api/signup', { username: 'bad name!', password: 'longenough' })).status === 400 &&
    (await call('POST', '/api/signup', { username: 'shorty', password: '1234567' })).status === 400);

  r = await call('GET', '/api/me', undefined, sidA);
  chk('the session cookie signs you in', r.status === 200 && r.json.username === 'ada_l' && r.json.save.stars.l1 === 3);
  chk('no cookie, or a made-up one, is signed out', (await call('GET', '/api/me')).status === 401 && (await call('GET', '/api/me', undefined, 'forged')).status === 401);

  // a second device signs in with ITS OWN progress: the server merges, nothing is lost
  const phone = { unlocked: 9, stars: { l1: 2, l8: 3 }, best: { l1: 850, l8: 400 }, runs: { l1: 'B1', l8: 'B8' },
    done: {}, palette: 'cb', wellDone: true, sandbox: { l900: { stars: 3, best: 1200, done: true } } };
  r = await call('POST', '/api/login', { username: 'ada_l', password: 'hunter22', save: phone });
  const m = r.json && r.json.save, sidB = r.sid;
  chk('signing in on another device merges both saves', r.status === 200 && m.unlocked === 9 && m.stars.l1 === 3 && m.stars.l2 === 1 && m.stars.l8 === 3);
  chk('…a best Δv only goes down, and its flown run travels with it', m.best.l1 === 850 && m.runs.l1 === 'B1' && m.best.l2 === 1500 && m.runs.l2 === 'A2');
  chk('…done flags only turn on; prefs follow the device that just spoke', m.done['l-4'] === true && m.wellDone === true && m.palette === 'cb');
  chk('…and a sandbox best goes down while its stars go up', m.sandbox.l900.best === 800 && m.sandbox.l900.stars === 3);

  // the first device pushes a stale save: the server keeps the newer progress
  r = await call('PUT', '/api/save', { save: guest }, sidA);
  chk('a stale push cannot roll progress back', r.status === 200 && r.json.save.unlocked === 9 && r.json.save.best.l1 === 850 && r.json.save.palette === 'std');
  chk('pushing a non-save is refused', (await call('PUT', '/api/save', { save: [1] }, sidA)).status === 400);
  chk('pushing while signed out is refused', (await call('PUT', '/api/save', { save: guest })).status === 401);

  // refusals
  chk('a wrong password and an unknown name get the same answer', (await call('POST', '/api/login', { username: 'ada_l', password: 'nope-nope' })).status === 401 &&
    (await call('POST', '/api/login', { username: 'nobody', password: 'nope-nope' })).json.error === 'Wrong username or password');
  chk('a write from another site is refused', (await call('PUT', '/api/save', { save: guest }, sidA, { Origin: 'https://evil.example' })).status === 403);
  chk('a write that is not JSON (what a cross-site form sends) is refused',
    (await call('PUT', '/api/save', 'save=1', sidA, { 'Content-Type': 'application/x-www-form-urlencoded' })).status === 403);
  chk('a write from this site is allowed', (await call('PUT', '/api/save', { save: guest }, sidA, { Origin: base })).status === 200);
  chk('a body over 256 KB is refused', (await call('PUT', '/api/save', { save: { ...guest, pad: 'x'.repeat(300 * 1024) } }, sidA)).status === 413);

  // sign out ends only that device's session
  r = await call('POST', '/api/logout', {}, sidA);
  chk('signing out ends that session and clears the cookie', r.status === 200 && /Max-Age=0/.test(r.cookie) && (await call('GET', '/api/me', undefined, sidA)).status === 401);
  chk('…the other device stays signed in', (await call('GET', '/api/me', undefined, sidB)).status === 200);

  // delete the account: needs the password, and takes every session with it
  chk('deleting needs the password', (await call('DELETE', '/api/account', { password: 'wrong-one' }, sidB)).status === 401);
  r = await call('DELETE', '/api/account', { password: 'hunter22' }, sidB);
  chk('deleting removes the account, its save and its sessions', r.status === 200 && (await call('GET', '/api/me', undefined, sidB)).status === 401 &&
    !db.prepare("SELECT 1 FROM users WHERE name='ada_l'").get() && !db.prepare('SELECT 1 FROM sessions').get());

  // rate limit last (it is per IP and this whole suite is one IP)
  let last;
  for (let i = 0; i < 22; i++) last = await call('POST', '/api/login', { username: 'nobody', password: 'nope-nope' });
  chk('sign-in attempts are rate limited per IP', last.status === 429);

  chk('mergeSave with nothing held takes the new save as is', JSON.stringify(mergeSave(null, guest)) === JSON.stringify(guest));

  server.close(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(ok ? '\nACCOUNTS: ALL PASS' : '\nACCOUNTS: SOME FAILED');
  process.exitCode = ok ? 0 : 1;
})().catch(e => { console.error(e); process.exit(1); });
