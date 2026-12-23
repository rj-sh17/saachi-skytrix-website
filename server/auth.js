import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { isHttps } from './config.js';
import { one, q } from './db.js';
import { Fail } from './util.js';

const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const COOKIE = 'sss_session', DAYS = { admin: 1, student: 14 };
export const hashPassword = p => bcrypt.hash(p, 12);
const DUMMY = bcrypt.hashSync('not a real password', 12);

export function checkNewPassword(p, role) {
  const min = role === 'admin' ? 10 : 8;
  if (typeof p !== 'string' || p.length < min) throw new Fail(400, `Use at least ${min} characters for the password.`);
  if (Buffer.byteLength(p) > 72) throw new Fail(400, 'Use a password under 72 characters.');
  return p;
}

const options = role => ({ httpOnly: true, sameSite: 'lax', secure: isHttps, path: '/', maxAge: DAYS[role] * 864e5 });

export async function startSession(res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  await q('DELETE FROM sessions WHERE expires < UTC_TIMESTAMP()');
  await q('INSERT INTO sessions (token_hash,user_id,expires) VALUES (?,?,UTC_TIMESTAMP() + INTERVAL ? DAY)', [sha(token), user.id, DAYS[user.role]]);
  res.cookie(COOKIE, token, options(user.role));
}

export async function endSession(req, res) {
  if (req.token) await q('DELETE FROM sessions WHERE token_hash = ?', [sha(req.token)]);
  const { maxAge, ...o } = options('student');
  res.clearCookie(COOKIE, o);
}

// Runs before every /api request and works out who is asking.
export async function loadUser(req, _res, next) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([a-f0-9]{64})(?:;|$)`));
  if (m) {
    const u = await one(`SELECT u.id, u.role, u.login, u.name, u.must_change, u.student_id FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires > UTC_TIMESTAMP() AND u.active = 1`, [sha(m[1])]);
    if (u) { req.user = u; req.token = m[1]; }
  }
  next();
}

export async function verifyLogin(login, password, role) {
  const u = await one('SELECT * FROM users WHERE login = ? AND role = ?', [login, role]);
  // The comparison runs even when there is no such user, so the response time gives nothing away.
  const good = await bcrypt.compare(String(password ?? '').slice(0, 200), u?.pass_hash || DUMMY);
  if (!u || !good || !u.active) throw new Fail(401, 'The login or password is not correct.');
  return u;
}

export async function changePassword(req, current, next) {
  const u = await one('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(current ?? ''), u.pass_hash))) throw new Fail(400, 'The current password is not correct.');
  checkNewPassword(next, u.role);
  if (next === current) throw new Fail(400, 'Choose a password different from the current one.');
  await q('UPDATE users SET pass_hash = ?, must_change = 0 WHERE id = ?', [await hashPassword(next), u.id]);
  await q('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [u.id, sha(req.token)]);
}

export const only = role => (req, _res, next) => {
  if (!req.user) throw new Fail(401, 'Please log in.');
  if (req.user.role !== role) throw new Fail(403, 'You do not have access to this page.');
  if (req.user.must_change) throw new Fail(403, 'Set your own password first.');
  next();
};
