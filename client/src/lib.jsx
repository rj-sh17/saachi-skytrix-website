// Small helpers shared by every page.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export const Site = createContext(null);
export const useSite = () => useContext(Site);

export async function api(method, path, body) {
  const file = body instanceof Blob;
  let r;
  try {
    r = await fetch('/api' + path, { method, headers: { 'x-app': 'skytrix', ...(body ? { 'content-type': file ? 'image/jpeg' : 'application/json' } : {}) }, body: file ? body : body && JSON.stringify(body) });
  } catch { throw new Error('No connection to the website. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}

// Loads data when a page opens. reload() fetches it again after a change.
export function useLoad(path) {
  const [s, set] = useState({});
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const n = ++latest.current;
    try { const data = await api('GET', path); if (n === latest.current) set({ data }); }
    catch (error) { if (n === latest.current) set({ error }); }
  }, [path]);
  useEffect(() => { set({}); reload(); return () => { latest.current++; }; }, [reload]);
  return { ...s, reload };
}

export const rupees = n => '₹' + Number(n || 0).toLocaleString('en-IN');
export const fee = c => c.fee ? rupees(c.fee) : 'Ask us';
export const day = s => s ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
export const waNumber = s => { const d = String(s || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 ? '91' + d : d; };
export const waLink = (site, text) => `https://wa.me/${waNumber(site.whatsapp)}?text=${encodeURIComponent(text)}`;

export const Toast = createContext(() => {});
export const useToast = () => useContext(Toast);

export function Table({ head, rows, none, off }) {
  if (!rows.length) return <p>{none || 'Nothing here yet.'}</p>;
  return <table className="stack"><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.key ?? i} className={off?.(i) ? 'off' : undefined}>{(r.cells || r).map((c, j) => <td key={j} data-l={head[j]}>{c}</td>)}</tr>)}</tbody></table>;
}
export const Facts = ({ rows }) => <dl className="dl">{rows.map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + 'v'} style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{v}</dd>])}</dl>;

export function Dialog({ onClose, wide, children }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);
  return <dialog ref={ref} className={wide ? 'wide' : ''} onClose={e => e.target === ref.current && onClose()}>{children}</dialog>;
}

// One form box. type: text, tel, email, number, date, password, area, long (optional), select
export function Field({ f: [name, label, type = 'text', options], value, id = 'f', min = 0 }) {
  const p = { id: `${id}-${name}`, name, defaultValue: value ?? '', required: type !== 'long' && !/optional/.test(label) };
  return <label htmlFor={p.id}>{label}
    {type === 'select' ? <select {...p}>{!options.some(o => String(o[0]) === String(value)) && <option value="">Choose</option>}{options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      : type === 'area' || type === 'long' ? <textarea {...p} rows={type === 'long' ? 9 : 3} />
      : <input {...p} type={type} {...(type === 'number' ? { min, step: 'any' } : {})} {...(type === 'password' ? { autoComplete: name === 'current' || name === 'password' ? 'current-password' : 'new-password' } : {})} />}
  </label>;
}
export const formData = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
export const Err = ({ children }) => <p className="err" role="alert">{children}</p>;
