#!/usr/bin/env node
/* Orbit Academy accounts: username + password, one save per account. No dependencies:
   node:http, node:sqlite (Node 22.13+), node:crypto. Caddy serves the game and proxies /api/* here.

   No email is collected (the players may be children), so there is no password reset: a
   forgotten password is a new account, and the save code still moves progress by hand.

   The server MERGES every save it receives into the one it holds (stars and unlocks only go up,
   a best Δv only goes down, prefs follow the latest device), so two devices pushing at once,
   or a guest browser signing in, can never lose progress.

   Env: PORT (8790), HOST (127.0.0.1), DB (./orbit-accounts.db), COOKIE_SECURE (1),
        TRUST_PROXY (0; set 1 behind Caddy so rate limits see the client's IP),
        STATIC (unset; a directory to serve "/" from, for local testing only). */
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const PORT = +(process.env.PORT || 8790), HOST = process.env.HOST || '127.0.0.1';
const SECURE = process.env.COOKIE_SECURE !== '0', TRUST_PROXY = process.env.TRUST_PROXY === '1';
const STATIC = process.env.STATIC || '';
const SESSION_DAYS = 90, MAX_BODY = 256 * 1024;

const db = new DatabaseSync(process.env.DB || 'orbit-accounts.db');
db.exec(`PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, pw TEXT NOT NULL,
    save TEXT, saved_at INTEGER, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions(tok TEXT PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires INTEGER NOT NULL);`);
const q = {
  userByName: db.prepare('SELECT * FROM users WHERE name=?'),
  userById: db.prepare('SELECT * FROM users WHERE id=?'),
  addUser: db.prepare('INSERT INTO users(name,pw,created_at) VALUES(?,?,?)'),
  setSave: db.prepare('UPDATE users SET save=?,saved_at=? WHERE id=?'),
  delUser: db.prepare('DELETE FROM users WHERE id=?'),
  addSess: db.prepare('INSERT INTO sessions(tok,uid,expires) VALUES(?,?,?)'),
  sess: db.prepare('SELECT uid FROM sessions WHERE tok=? AND expires>?'),
  delSess: db.prepare('DELETE FROM sessions WHERE tok=?'),
  delUserSess: db.prepare('DELETE FROM sessions WHERE uid=?'),
  gcSess: db.prepare('DELETE FROM sessions WHERE expires<=?'),
};

/* ---- passwords: scrypt, per-user salt, constant-time compare ---- */
const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => e ? no(e) : ok(k)));
async function hashPw(pw) { const salt = crypto.randomBytes(16); return 'scrypt$' + salt.toString('base64') + '$' + (await scrypt(pw, salt)).toString('base64'); }
async function checkPw(pw, stored) {
  const [, s, h] = stored.split('$'), want = Buffer.from(h, 'base64');
  const got = await scrypt(pw, Buffer.from(s, 'base64'));
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
const DUMMY = await hashPw(crypto.randomBytes(12).toString('hex'));   // unknown names cost the same time

/* ---- sessions: random token in an HttpOnly cookie, only its hash in the database ---- */
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
function newSession(res, uid) {
  const tok = crypto.randomBytes(32).toString('base64url');
  q.addSess.run(sha(tok), uid, Date.now() + SESSION_DAYS * 864e5);
  res.setHeader('Set-Cookie', cookie(tok, SESSION_DAYS * 86400));
}
const cookie = (v, age) => `oa_sid=${v}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${age}` + (SECURE ? '; Secure' : '');
const tokenOf = req => (/(?:^|;\s*)oa_sid=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '') || [])[1];
function userOf(req) {
  const t = tokenOf(req); if (!t) return null;
  const s = q.sess.get(sha(t), Date.now()); return s ? q.userById.get(s.uid) : null;
}

/* ---- rate limit: 20 sign-in/sign-up attempts per IP per 15 minutes ----
   ponytail: in-memory, resets on restart; fine for one process. */
const hits = new Map();
function limited(req) {
  const ip = (TRUST_PROXY && (req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;
  const now = Date.now(), h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + 15 * 6e4 }); return false; }
  return ++h.n > 20;
}
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (h.reset < now) hits.delete(k); q.gcSess.run(now); }, 6e5).unref();

/* ---- merging two saves without losing progress ---- */
const PREFS = new Set(['muted', 'explain', 'kepler', 'palette', 'motion', 'ui']);
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
function mergeVal(x, y, lower) {            // lower: a smaller number is better (a best Δv)
  if (x === undefined) return y; if (y === undefined) return x;
  if (typeof x === 'number' && typeof y === 'number') return lower ? Math.min(x, y) : Math.max(x, y);
  if (typeof x === 'boolean' && typeof y === 'boolean') return x || y;
  if (isObj(x) && isObj(y)) { const o = { ...x }; for (const k in y) o[k] = mergeVal(x[k], y[k], lower || k === 'best'); return o; }
  return y;
}
export function mergeSave(have, got) {
  if (!isObj(have)) return got;
  const out = { ...have };
  for (const k in got) if (k !== 'best' && k !== 'runs') out[k] = PREFS.has(k) ? got[k] : mergeVal(have[k], got[k], false);
  // a best and the flown run that earned it travel together
  const best = { ...(have.best || {}) }, runs = { ...(have.runs || {}) };
  for (const [id, v] of Object.entries(got.best || {}))
    if (typeof v === 'number' && !(best[id] <= v)) { best[id] = v; if (got.runs && got.runs[id]) runs[id] = got.runs[id]; }
  for (const [id, r] of Object.entries(got.runs || {})) if (!(id in runs)) runs[id] = r;
  out.best = best; out.runs = runs;
  return out;
}

/* ---- HTTP ---- */
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const NAME = /^[a-z0-9_-]{3,24}$/;
const validSave = s => isObj(s) && typeof s.unlocked === 'number' && isObj(s.stars);
const view = u => ({ username: u.name, save: u.save ? JSON.parse(u.save) : null, savedAt: u.saved_at });

function readJson(req) {
  return new Promise((ok, no) => {
    let n = 0; const parts = [];
    req.on('data', c => { n += c.length; if (n <= MAX_BODY) parts.push(c); });   // drain the rest, then answer
    req.on('end', () => { if (n > MAX_BODY) return no(413); try { ok(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch { no(400); } });
    req.on('error', () => no(400));
  });
}

/* A write must come from this site: JSON (which a cross-site form cannot send without a
   preflight) and, when the browser says where it came from, from this host. */
function sameSite(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return false;
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

const routes = {
  'GET /api/me': async (req, res) => { const u = userOf(req); return u ? send(res, 200, view(u)) : send(res, 401, { error: 'signed out' }); },
  'POST /api/signup': async (req, res, b) => {
    if (limited(req)) return send(res, 429, { error: 'Too many tries — wait a few minutes' });
    const name = String(b.username || '').trim().toLowerCase(), pw = String(b.password || '');
    if (!NAME.test(name)) return send(res, 400, { error: 'Username: 3–24 letters, digits, - or _' });
    if (pw.length < 8 || pw.length > 200) return send(res, 400, { error: 'Password: at least 8 characters' });
    if (q.userByName.get(name)) return send(res, 409, { error: 'That username is taken' });
    const id = Number(q.addUser.run(name, await hashPw(pw), Date.now()).lastInsertRowid);
    if (validSave(b.save)) q.setSave.run(JSON.stringify(b.save), Date.now(), id);
    newSession(res, id); send(res, 201, view(q.userById.get(id)));
  },
  'POST /api/login': async (req, res, b) => {
    if (limited(req)) return send(res, 429, { error: 'Too many tries — wait a few minutes' });
    const u = q.userByName.get(String(b.username || '').trim().toLowerCase());
    const ok = await checkPw(String(b.password || ''), u ? u.pw : DUMMY);
    if (!u || !ok) return send(res, 401, { error: 'Wrong username or password' });
    if (validSave(b.save)) q.setSave.run(JSON.stringify(mergeSave(u.save && JSON.parse(u.save), b.save)), Date.now(), u.id);
    newSession(res, u.id); send(res, 200, view(q.userById.get(u.id)));
  },
  'POST /api/logout': async (req, res) => {
    const t = tokenOf(req); if (t) q.delSess.run(sha(t));
    res.setHeader('Set-Cookie', cookie('', 0)); send(res, 200, { ok: true });
  },
  'PUT /api/save': async (req, res, b) => {
    const u = userOf(req); if (!u) return send(res, 401, { error: 'signed out' });
    if (!validSave(b.save)) return send(res, 400, { error: 'not a save' });
    q.setSave.run(JSON.stringify(mergeSave(u.save && JSON.parse(u.save), b.save)), Date.now(), u.id);
    send(res, 200, view(q.userById.get(u.id)));
  },
  'DELETE /api/account': async (req, res, b) => {
    const u = userOf(req); if (!u) return send(res, 401, { error: 'signed out' });
    if (!(await checkPw(String(b.password || ''), u.pw))) return send(res, 401, { error: 'Wrong password' });
    q.delUserSess.run(u.id); q.delUser.run(u.id);
    res.setHeader('Set-Cookie', cookie('', 0)); send(res, 200, { ok: true });
  },
};

function serveStatic(req, res) {   // local testing only: the VPS's Caddy serves the game itself
  const p = new URL(req.url, 'http://x').pathname, f = path.join(STATIC, p === '/' ? 'orbit-academy.html' : path.normalize(p));
  if (!f.startsWith(path.resolve(STATIC))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); res.end(d); });
}

const server = http.createServer(async (req, res) => {
  const route = routes[req.method + ' ' + new URL(req.url, 'http://x').pathname];
  if (!route) return STATIC && req.method === 'GET' && !req.url.startsWith('/api/') ? serveStatic(req, res) : send(res, 404, { error: 'not found' });
  try {
    let body = {};
    if (req.method !== 'GET') { if (!sameSite(req)) return send(res, 403, { error: 'cross-site request refused' }); body = await readJson(req); }
    await route(req, res, isObj(body) ? body : {});
  } catch (e) {
    if (e === 413 || e === 400) return send(res, e, { error: e === 413 ? 'too large' : 'bad JSON' });
    console.error(e); if (!res.headersSent) send(res, 500, { error: 'server error' });
  }
});
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])))
  server.listen(PORT, HOST, () => console.log(`orbit-api on ${HOST}:${PORT}`));
export { server, db };
