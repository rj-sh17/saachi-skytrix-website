import crypto from 'node:crypto';
export class Fail extends Error { constructor(status, message) { super(message); this.status = status; } }

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

// Without I, L, O, 0 and 1, which people misread.
const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const randomCode = n => Array.from({ length: n }, () => CH[crypto.randomInt(CH.length)]).join('');
export const readCertCode = t => {
  const m = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^CER(\d{4})([A-HJKMNP-Z2-9]{6})$/);
  return m ? `CER-${m[1]}-${m[2]}` : '';
};

// Field checks. Each one returns the clean value or throws a message the person can act on.
export const text = (label, max, { optional } = {}) => v => {
  v = String(v ?? '').replace(/\r\n/g, '\n').trim();
  if (!v && !optional) throw new Fail(400, `Enter ${label}.`);
  if (v.length > max) throw new Fail(400, `Keep ${label} under ${max} characters.`);
  return v;
};
export const phone = v => {
  v = String(v ?? '').trim();
  const n = v.replace(/\D/g, '').length;
  if (!/^[+\d\s()-]{7,20}$/.test(v) || n < 7 || n > 15) throw new Fail(400, 'Enter a valid phone number.');
  return v;
};
export const whole = (label, min, max, { optional } = {}) => v => {
  if (optional && (v === '' || v == null)) return null;
  const n = Number(v);
  if (v === '' || v == null || !Number.isInteger(n) || n < min || n > max) throw new Fail(400, `Enter ${label} as a whole number from ${min} to ${max}.`);
  return n;
};
export const marks = label => v => {
  const n = Number(v);
  if (v === '' || v == null || !(n >= 0 && n <= 10000)) throw new Fail(400, `Enter ${label} as a number.`);
  return Math.round(n * 10) / 10;
};
export const date = label => v => {
  v = String(v ?? '');
  const d = new Date(v + 'T00:00:00Z');
  if (!/^(19|20)\d\d-\d\d-\d\d$/.test(v) || isNaN(d) || d.toISOString().slice(0, 10) !== v) throw new Fail(400, `Choose a valid ${label}.`);
  return v;
};
export const pastDate = label => v => { v = date(label)(v); if (v > today()) throw new Fail(400, `The ${label} cannot be in the future.`); return v; };
export const choice = (label, list) => v => { if (!list.includes(v)) throw new Fail(400, `Choose ${label}.`); return v; };
export const clean = (fields, body) => Object.fromEntries(Object.entries(fields).map(([k, check]) => [k, check(body?.[k])]));
export const slugify = s => s.toLowerCase().replace(/^\./, 'dot-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120) || 'course';
