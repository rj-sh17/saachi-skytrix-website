import crypto from 'node:crypto';
import express, { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import QRCode from 'qrcode';
import { config } from './config.js';
import { nextNumber, one, q, tx } from './db.js';
import { changePassword, checkNewPassword, endSession, hashPassword, loadUser, only, startSession, verifyLogin } from './auth.js';
import { mailEnquiry } from './mail.js';
import { Fail, choice, clean, date, marks, pastDate, phone, randomCode, readCertCode, slugify, text, today, whole } from './util.js';

export const api = Router();
const limit = (minutes, max, message) => rateLimit({ windowMs: minutes * 6e4, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

api.use((req, _res, next) => {
  // Requests that change something must come from our own pages. Other websites cannot send this header.
  if (!['GET', 'HEAD'].includes(req.method) && req.get('x-app') !== 'skytrix') throw new Fail(403, 'Request refused.');
  next();
});
api.use(express.json({ limit: '100kb' }));
api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
api.use(loadUser);

/* ---------- Public ---------- */

export async function publicData() {
  const [courses, staff, photos, reviews, settings] = await Promise.all([
    q('SELECT id,slug,name,section,duration,fee,topics,syllabus FROM courses ORDER BY sort,id'),
    q('SELECT id,name,role,about FROM staff ORDER BY sort,id'),
    q('SELECT id,caption FROM photos ORDER BY id DESC'),
    q('SELECT id,name,stars,about,body FROM reviews ORDER BY id DESC LIMIT 30'),
    q("SELECT k,v FROM settings WHERE k <> 'seeded'"),
  ]);
  // The Google tag can be changed or emptied in Admin, Contact details.
  return { today: today(), courses, staff, photos, reviews, site: { google_tag: 'GTM-MD4KPKZB', ...Object.fromEntries(settings.map(s => [s.k, s.v])) } };
}
api.get('/public', async (_req, res) => res.json(await publicData()));

api.get('/verify/:code', limit(15, 40, 'Too many checks. Please try again in 15 minutes.'), async (req, res) => {
  const code = readCertCode(req.params.code);
  if (!code) return res.json({ result: 'format' });
  const c = await one('SELECT code,student_name,reg_no,course_name,grade,issued_on,cancelled FROM certificates WHERE code = ?', [code]);
  if (!c) return res.json({ result: 'none', code });
  if (c.cancelled) return res.json({ result: 'cancelled', code });
  res.json({ result: 'valid', ...c });
});

api.post('/enquiries', limit(10, 8, 'Too many enquiries. Please call or WhatsApp us.'), async (req, res) => {
  if (req.body?.website) return res.json({ ok: true }); // hidden box that only spam programs fill in
  const e = clean({ name: text('your name', 120), phone, about: text('what it is about', 120), message: text('a message', 1500) }, req.body);
  await q('INSERT INTO enquiries (name,phone,about,message,received_on) VALUES (?)', [[e.name, e.phone, e.about, e.message, today()]]);
  mailEnquiry(e);
  res.json({ ok: true });
});

/* ---------- Logging in ---------- */

const loginLimit = limit(15, 60, 'Too many attempts. Please wait 15 minutes and try again.');
const typed = req => String(req.body?.login ?? '').trim().toLowerCase().slice(0, 160);
const wrongLimit = (max, keyGenerator) => rateLimit({ windowMs: 15 * 6e4, limit: max, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, keyGenerator,
  message: { error: 'Too many wrong attempts. Please wait 15 minutes.' } });
// 8 wrong tries from one connection, or 60 in total for one login from anywhere.
const perLogin = [wrongLimit(8, req => `${ipKeyGenerator(req.ip)}|${typed(req)}`), wrongLimit(60, req => `login|${typed(req)}`)];
const publicUser = u => u && { role: u.role, name: u.name, login: u.login, mustChange: !!u.must_change };

api.get('/me', (req, res) => res.json({ user: publicUser(req.user) || null }));
api.post('/login', loginLimit, perLogin, async (req, res) => {
  const role = choice('a login type', ['admin', 'student'])(req.body?.role);
  const u = await verifyLogin(String(req.body?.login ?? '').trim().slice(0, 160), req.body?.password, role);
  await startSession(res, u);
  res.json({ user: publicUser(u) });
});
api.post('/logout', async (req, res) => { await endSession(req, res); res.json({ ok: true }); });
api.post('/password', loginLimit, async (req, res) => {
  if (!req.user) throw new Fail(401, 'Please log in.');
  await changePassword(req, req.body?.current, req.body?.next);
  res.json({ ok: true });
});

// First-time setup: works only while there is no admin, and only with the SETUP_KEY from your hosting settings.
const noAdmin = async c => !(await one("SELECT id FROM users WHERE role='admin' LIMIT 1", [], c));
api.get('/setup', async (_req, res) => res.json({ needed: await noAdmin() }));
const email = v => { v = String(v ?? '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.length > 160) throw new Fail(400, 'Enter a valid email.'); return v; };
api.post('/setup', limit(15, 10, 'Too many attempts. Please wait 15 minutes.'), async (req, res) => {
  const h = s => crypto.createHash('sha256').update(String(s ?? '')).digest();
  if (config.setupKey.length < 12) throw new Fail(400, 'Set SETUP_KEY (12 or more characters) in your hosting settings and restart the website.');
  if (!crypto.timingSafeEqual(h(req.body?.key), h(config.setupKey))) throw new Fail(403, 'The setup key is not correct.');
  const b = clean({ name: text('your name', 120), email }, req.body);
  const hash = await hashPassword(checkNewPassword(req.body?.password, 'admin'));
  await tx(async c => {
    await q("SELECT value FROM counters WHERE name='student' FOR UPDATE", [], c);
    if (!(await noAdmin(c))) throw new Fail(409, 'An admin already exists. Please log in.');
    await q("INSERT INTO users (role,login,name,pass_hash,must_change) VALUES ('admin',?,?,?,0)", [b.email, b.name, hash], c);
  });
  res.json({ ok: true });
});

/* ---------- Student portal ---------- */

const PAID = '(SELECT COALESCE(SUM(p.amount),0) FROM payments p WHERE p.student_id = s.id AND p.cancelled = 0)';
api.get('/student', only('student'), async (req, res) => {
  const id = req.user.student_id;
  const student = await one(`SELECT s.id,s.reg_no,s.name,s.phone,s.batch,s.joined,s.fee,s.status,s.course_id,c.name AS course,${PAID} AS paid
    FROM students s JOIN courses c ON c.id=s.course_id WHERE s.id = ?`, [id]);
  const [attendance, payments, results, certificates, notices, materials] = await Promise.all([
    q('SELECT day,present FROM attendance WHERE student_id=? ORDER BY day DESC', [id]),
    q('SELECT id,receipt_no,amount,paid_on,mode FROM payments WHERE student_id=? AND cancelled=0 ORDER BY paid_on DESC,id DESC', [id]),
    q('SELECT id,test,held_on,marks,max_marks FROM results WHERE student_id=? ORDER BY held_on DESC,id DESC', [id]),
    q('SELECT id,code,course_name,grade,issued_on FROM certificates WHERE student_id=? AND cancelled=0', [id]),
    q('SELECT id,title,body,posted_on FROM notices ORDER BY posted_on DESC,id DESC LIMIT 30'),
    q('SELECT id,title,body FROM materials WHERE course_id=? ORDER BY id', [student.course_id]),
  ]);
  res.json({ student, attendance, payments, results, certificates, notices, materials });
});

// Printable receipt and certificate: an admin may open any, a student only their own.
const mine = (req, row) => {
  if (!req.user || req.user.must_change) throw new Fail(401, 'Please log in.');
  if (!row || (req.user.role !== 'admin' && row.student_id !== req.user.student_id)) throw new Fail(404, 'Not found.');
  return row;
};
api.get('/receipt/:id', async (req, res) => {
  const r = mine(req, req.user && await one(`SELECT p.*, s.name, s.reg_no, c.name AS course FROM payments p JOIN students s ON s.id=p.student_id JOIN courses c ON c.id=s.course_id WHERE p.id=?`, [req.params.id]));
  res.json(r);
});
api.get('/certificate/:id', async (req, res) => {
  const c = mine(req, req.user && await one('SELECT * FROM certificates WHERE id=?', [req.params.id]));
  const url = `${config.publicUrl}/verify?code=${c.code}`;
  res.json({ ...c, url, qr: await QRCode.toDataURL(url, { margin: 1, width: 320 }) });
});

/* ---------- Admin portal ---------- */

const admin = Router();
api.use('/admin', only('admin'), admin);
const log = (req, action, target, detail, c) => q('INSERT INTO audit (user_id,action,target,detail) VALUES (?)', [[req.user.id, action, target, JSON.stringify(detail ?? '')]], c);
const id = v => whole('the record', 1, 2147483647)(v);

const courseFields = { name: text('the course name', 120), section: choice('a section', ['office', 'dev', 'design', 'nanny']), duration: text('the duration', 40, { optional: true }),
  fee: whole('the fee', 0, 1000000, { optional: true }), topics: text('the topics', 500), syllabus: text('the syllabus', 8000, { optional: true }) };
const TABLES = {
  courses: { fields: courseFields, list: 'SELECT * FROM courses ORDER BY sort,id' },
  students: { fields: { name: text("the student's name", 120), phone, course_id: id, batch: choice('a batch', ['Morning', 'Afternoon', 'Evening']), joined: date('joining date'),
      fee: whole('the course fee', 0, 1000000), status: choice('a status', ['Active', 'Completed', 'Left']) },
    list: `SELECT s.*, c.name AS course, ${PAID} AS paid FROM students s JOIN courses c ON c.id=s.course_id ORDER BY s.id DESC` },
  payments: { fields: { student_id: id, amount: whole('the amount', 1, 1000000), paid_on: pastDate('payment date'), mode: choice('how it was paid', ['Cash', 'UPI', 'Card', 'Bank transfer']) },
    list: 'SELECT p.*, s.name, s.reg_no FROM payments p JOIN students s ON s.id=p.student_id ORDER BY p.id DESC', locked: true },
  results: { fields: { student_id: id, test: text('the test name', 120), held_on: pastDate('test date'), marks: marks('the marks'), max_marks: marks('the total marks') },
    list: 'SELECT r.*, s.name, s.reg_no FROM results r JOIN students s ON s.id=r.student_id ORDER BY r.held_on DESC, r.id DESC',
    check: b => { if (!(b.max_marks > 0) || b.marks > b.max_marks) throw new Fail(400, 'Marks cannot be more than the total.'); } },
  certificates: { fields: { student_id: id, grade: text('the grade', 5), issued_on: pastDate('issue date') }, list: 'SELECT * FROM certificates ORDER BY id DESC', locked: true },
  enquiries: { fields: { name: text('the name', 120), phone, about: text('what it is about', 120), message: text('the message', 1500), received_on: date('date'), status: choice('a status', ['New', 'Contacted', 'Closed']) },
    list: 'SELECT * FROM enquiries ORDER BY id DESC' },
  notices: { fields: { title: text('a title', 160), body: text('the details', 5000), posted_on: date('date') }, list: 'SELECT * FROM notices ORDER BY posted_on DESC, id DESC' },
  materials: { fields: { title: text('a title', 160), course_id: id, body: text('the content', 20000) }, list: 'SELECT m.*, c.name AS course FROM materials m JOIN courses c ON c.id=m.course_id ORDER BY m.id DESC' },
  staff: { fields: { name: text('the name', 160), role: text('the role', 120), about: text('a short description', 500) }, list: 'SELECT * FROM staff ORDER BY sort,id' },
  reviews: { fields: { name: text('the name', 120), stars: whole('the stars', 1, 5), about: text('the course or service', 120, { optional: true }), body: text('the review', 1000) }, list: 'SELECT * FROM reviews ORDER BY id DESC' },
};
const table = req => { if (!Object.hasOwn(TABLES, req.params.table)) throw new Fail(404, 'Not found.'); return TABLES[req.params.table]; };

admin.get('/summary', async (_req, res) => {
  const [counts, due, courses, enquiries] = await Promise.all([
    one(`SELECT (SELECT COUNT(*) FROM students WHERE status='Active') AS active,
      (SELECT COUNT(*) FROM attendance a JOIN students s ON s.id=a.student_id WHERE a.day=? AND a.present=1 AND s.status='Active') AS present`, [today()]),
    q(`SELECT * FROM (SELECT s.id,s.name,s.phone,s.reg_no,CAST(s.fee AS SIGNED)-${PAID} AS due FROM students s WHERE s.status<>'Left') t WHERE due>0 ORDER BY due DESC`),
    q(`SELECT c.name, SUM(s.fee) AS fee, SUM(${PAID}) AS paid FROM students s JOIN courses c ON c.id=s.course_id WHERE s.status<>'Left' GROUP BY c.id,c.name,c.sort ORDER BY c.sort`),
    q("SELECT * FROM enquiries WHERE status='New' ORDER BY id DESC"),
  ]);
  res.json({ ...counts, due, courses, enquiries });
});

admin.get('/attendance', async (req, res) => {
  const day = date('date')(req.query.day);
  res.json(await q(`SELECT s.id,s.name,s.reg_no,s.course_id,c.name AS course,a.present FROM students s JOIN courses c ON c.id=s.course_id
    LEFT JOIN attendance a ON a.student_id=s.id AND a.day=? WHERE s.status='Active' AND s.joined<=? ORDER BY s.name`, [day, day]));
});
admin.put('/attendance', async (req, res) => {
  const b = clean({ student_id: id, day: pastDate('date') }, req.body), p = req.body.present;
  if (p === null) await q('DELETE FROM attendance WHERE student_id=? AND day=?', [b.student_id, b.day]);
  else await q('INSERT INTO attendance (student_id,day,present) VALUES (?,?,?) ON DUPLICATE KEY UPDATE present=VALUES(present)', [b.student_id, b.day, p ? 1 : 0]);
  res.json({ ok: true });
});

admin.put('/settings', async (req, res) => {
  const b = clean({ address: text('the address', 500), phone, whatsapp: phone, email, timings: text('the timings', 500),
    lpu_deadline: v => v ? date('LPU last date')(v) : '',
    google_tag: v => { v = String(v ?? '').trim().toUpperCase(); if (v && !/^(GTM|GT|G)-[A-Z0-9]{4,20}$/.test(v)) throw new Fail(400, 'Enter a Google tag like GTM-XXXXXXX or G-XXXXXXX, or leave it empty.'); return v; } }, req.body);
  await tx(async c => { for (const kv of Object.entries(b)) await q('INSERT INTO settings (k,v) VALUES (?) ON DUPLICATE KEY UPDATE v=VALUES(v)', [kv], c); await log(req, 'edit', 'settings', b, c); });
  res.json({ ok: true });
});

const isJpeg = b => Buffer.isBuffer(b) && b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
admin.get('/photos', async (_req, res) => res.json(await q('SELECT id,caption FROM photos ORDER BY id DESC')));
admin.post('/photos', express.raw({ type: 'image/jpeg', limit: '2mb' }), async (req, res) => {
  const caption = text('a caption', 160)(req.query.caption);
  if (!isJpeg(req.body)) throw new Fail(400, 'Choose a photo.');
  const r = await q('INSERT INTO photos (caption,data) VALUES (?,?)', [caption, req.body]);
  res.json({ id: r.insertId });
});
admin.delete('/photos/:id', async (req, res) => { await q('DELETE FROM photos WHERE id=?', [id(req.params.id)]); await log(req, 'delete', 'photo ' + req.params.id); res.json({ ok: true }); });

admin.get('/admins', async (_req, res) => res.json(await q("SELECT id,name,login,active FROM users WHERE role='admin' ORDER BY id")));
admin.post('/admins', async (req, res) => {
  const b = clean({ name: text('the name', 120), login: email }, req.body), password = randomCode(12);
  await q("INSERT INTO users (role,login,name,pass_hash) VALUES ('admin',?,?,?)", [b.login, b.name, await hashPassword(password)]);
  await log(req, 'add', 'admin', b.login);
  res.json({ login: b.login, password });
});
admin.post('/admins/:id/active', async (req, res) => {
  const uid = id(req.params.id);
  if (uid === req.user.id) throw new Fail(400, 'You cannot switch off your own login.');
  await q("UPDATE users SET active=? WHERE id=? AND role='admin'", [req.body?.active ? 1 : 0, uid]);
  if (!req.body?.active) await q('DELETE FROM sessions WHERE user_id=?', [uid]);
  await log(req, req.body?.active ? 'allow' : 'block', 'admin ' + uid);
  res.json({ ok: true });
});

admin.post('/students/:id/password', async (req, res) => {
  const u = await one('SELECT id,login FROM users WHERE student_id=?', [id(req.params.id)]);
  if (!u) throw new Fail(404, 'Student not found.');
  const password = randomCode(8);
  await q('UPDATE users SET pass_hash=?, must_change=1 WHERE id=?', [await hashPassword(password), u.id]);
  await q('DELETE FROM sessions WHERE user_id=?', [u.id]);
  await log(req, 'reset password', u.login);
  res.json({ login: u.login, password });
});

// Payments and certificates are never edited or deleted, only cancelled, so the records stay honest.
admin.post('/:table/:id/cancel', async (req, res) => {
  const t = choice('a record', ['payments', 'certificates'])(req.params.table);
  const r = await q(`UPDATE ${t} SET cancelled=1 WHERE id=? AND cancelled=0`, [id(req.params.id)]);
  if (!r.affectedRows) throw new Fail(404, 'This record is already cancelled.');
  await log(req, 'cancel', `${t} ${req.params.id}`);
  res.json({ ok: true });
});

admin.get('/export/:table', async (req, res) => {
  const rows = await q(table(req).list);
  // A leading quote stops Excel from running text that starts like a formula.
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && isNaN(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
  const head = rows[0] ? Object.keys(rows[0]) : ['empty'];
  res.type('text/csv').attachment(`${req.params.table}-${today()}.csv`).send('\ufeff' + [head, ...rows.map(r => head.map(k => r[k]))].map(r => r.map(cell).join(',')).join('\r\n'));
});

admin.get('/:table', async (req, res) => res.json(await q(table(req).list)));

const freeSlug = async (name, c) => { const base = slugify(name); let s = base, n = 1; while (await one('SELECT id FROM courses WHERE slug=?', [s], c)) s = `${base}-${++n}`; return s; };
const special = {
  async courses(b, c) { return { ...b, slug: await freeSlug(b.name, c) }; },
  async students(b, c, out) {
    const reg_no = 'SSS-' + await nextNumber('student', c);
    out.password = randomCode(8); out.login = reg_no;
    return { ...b, reg_no };
  },
  async payments(b, c) {
    const s = await one('SELECT id,name,fee FROM students WHERE id=? FOR UPDATE', [b.student_id], c);
    if (!s) throw new Fail(400, 'Choose a student.');
    const due = s.fee - (await one('SELECT COALESCE(SUM(amount),0) AS n FROM payments WHERE student_id=? AND cancelled=0', [s.id], c)).n;
    if (b.amount > due) throw new Fail(400, `Only ₹${Math.max(0, due).toLocaleString('en-IN')} is due for ${s.name}.`);
    return { ...b, receipt_no: 'R-' + await nextNumber('receipt', c) };
  },
  async certificates(b, c) {
    const s = await one('SELECT s.id,s.name,s.reg_no,c.name AS course FROM students s JOIN courses c ON c.id=s.course_id WHERE s.id=? FOR UPDATE', [b.student_id], c);
    if (!s) throw new Fail(400, 'Choose a student.');
    if (await one('SELECT id FROM certificates WHERE student_id=? AND cancelled=0', [s.id], c)) throw new Fail(400, 'This student already has a certificate. Cancel it first to issue a new one.');
    await q("UPDATE students SET status='Completed' WHERE id=?", [s.id], c);
    return { ...b, code: `CER-${b.issued_on.slice(0, 4)}-${randomCode(6)}`, student_name: s.name, reg_no: s.reg_no, course_name: s.course };
  },
};

admin.post('/:table', async (req, res) => {
  const t = table(req), name = req.params.table, b = clean(t.fields, req.body);
  t.check?.(b);
  const out = {};
  await tx(async c => {
    const row = special[name] ? await special[name](b, c, out) : b;
    out.id = (await q(`INSERT INTO ${name} SET ?`, [row], c)).insertId;
    if (name === 'students') await q("INSERT INTO users (role,login,name,pass_hash,student_id) VALUES ('student',?,?,?,?)", [out.login, b.name, await hashPassword(out.password), out.id], c);
    await log(req, 'add', `${name} ${out.id}`, b, c);
  });
  res.json(out);
});
admin.put('/:table/:id', async (req, res) => {
  const t = table(req), name = req.params.table, rid = id(req.params.id);
  if (t.locked) throw new Fail(400, 'This record cannot be edited. Cancel it and add a new one.');
  const b = clean(t.fields, req.body);
  t.check?.(b);
  await tx(async c => {
    const old = await one(`SELECT * FROM ${name} WHERE id=? FOR UPDATE`, [rid], c);
    if (!old) throw new Fail(404, 'This record no longer exists.');
    if (name === 'students') {
      const paid = (await one('SELECT COALESCE(SUM(amount),0) AS n FROM payments WHERE student_id=? AND cancelled=0', [rid], c)).n;
      if (b.fee < paid) throw new Fail(400, `This student has already paid ₹${Number(paid).toLocaleString('en-IN')}. The fee cannot be lower.`);
      await q('UPDATE users SET name=?, active=? WHERE student_id=?', [b.name, b.status === 'Left' ? 0 : 1, rid], c);
    }
    await q(`UPDATE ${name} SET ? WHERE id=?`, [b, rid], c);
    await log(req, 'edit', `${name} ${rid}`, old, c);
  });
  res.json({ ok: true });
});
admin.delete('/:table/:id', async (req, res) => {
  const t = table(req), name = req.params.table, rid = id(req.params.id);
  if (t.locked) throw new Fail(400, 'This record cannot be deleted. Cancel it instead.');
  await tx(async c => { const old = await one(`SELECT * FROM ${name} WHERE id=?`, [rid], c); await q(`DELETE FROM ${name} WHERE id=?`, [rid], c); await log(req, 'delete', `${name} ${rid}`, old, c); })
    .catch(e => { if (e.code === 'ER_ROW_IS_REFERENCED_2') throw new Fail(409, name === 'students' ? 'This student has payments or a certificate, so the record must stay. Change the status to Left instead.' : 'Students are in this course. Move them to another course first.'); throw e; });
  res.json({ ok: true });
});

api.use((_req, _res) => { throw new Fail(404, 'Not found.'); });
api.use((err, _req, res, _next) => {
  if (err.code === 'ER_DUP_ENTRY') err = new Fail(409, 'This already exists.');
  if (err.code === 'ER_NO_REFERENCED_ROW_2') err = new Fail(400, 'Choose an item from the list.');
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err instanceof Fail ? err.message : status === 413 ? 'The file is too large.' : status < 500 ? 'The request was not valid.' : 'Something went wrong on the server. Please try again.' });
});
