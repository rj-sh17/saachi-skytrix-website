// The frame around both portals: side menu, title and log out.
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { api, Err, useToast } from './lib.jsx';

export function Shell({ base, tabs, tab, who, children }) {
  const go = useNavigate(), say = useToast();
  useEffect(() => { const c = document.querySelector('.side [aria-current]'); if (c) c.parentNode.scrollLeft = c.offsetLeft - 40; }, [tab]);
  const out = async () => { try { await api('POST', '/logout'); go('/' + base); } catch (e) { say(e.message); } };
  return <div className="shell"><nav className="side" aria-label="Portal">{tabs.map(([k, l]) => <a key={k} href={`/${base}/${k}`} aria-current={k === tab ? 'page' : undefined}>{l}</a>)}</nav>
    <main className="pane"><div className="row" style={{ justifyContent: 'space-between' }}><p className="note" style={{ margin: 0 }}>{who}</p><button onClick={out}>Log out</button></div><h1>{tabs.find(t => t[0] === tab)?.[1]}</h1>{children}</main></div>;
}
// Shows loading and problems. Sends people to the login page when their login has ended.
export function Loaded({ from, base, children }) {
  const go = useNavigate(), s = from.error?.status, out = s === 401 || s === 403;
  useEffect(() => { if (out) go('/' + base, { replace: true }); }, [out]);
  if (from.error) return out ? null : <><Err>{from.error.message}</Err><button onClick={from.reload}>Try again</button></>;
  return from.data ? children(from.data) : <p>Loading</p>;
}
