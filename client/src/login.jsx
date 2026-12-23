import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, Err, Field, formData } from './lib.jsx';

const Card = ({ title, children }) => <main className="band"><div className="in"><div className="box" style={{ maxWidth: 480, margin: 'auto' }}><h1 style={{ fontSize: 32 }}>{title}</h1>{children}</div></div></main>;
export function useSubmit(work) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return { err, busy, submit: async e => { const v = formData(e); setErr(''); setBusy(true); try { await work(v); } catch (x) { setErr(x.message); } finally { setBusy(false); } } };
}

export function NewPassword({ role, onDone, first }) {
  const f = useSubmit(async v => { if (v.next !== v.again) throw new Error('The two new passwords do not match.'); await api('POST', '/password', { current: v.current, next: v.next }); onDone(); });
  return <form onSubmit={f.submit}>{first && <p>This is your first login. Set your own password to continue.</p>}
    <Field f={['current', first ? 'Password you were given' : 'Current password', 'password']} /><Field f={['next', `New password (${role === 'admin' ? 10 : 8} or more characters)`, 'password']} /><Field f={['again', 'New password again', 'password']} />
    <Err>{f.err}</Err><button className="p" disabled={f.busy}>Save new password</button></form>;
}

export function Login({ role }) {
  const go = useNavigate(), [user, setUser] = useState(), home = `/${role}/home`;
  useEffect(() => { let on = true; setUser(undefined); api('GET', '/me').then(r => on && setUser(r.user), () => on && setUser(null)); return () => { on = false; }; }, [role]);
  useEffect(() => { if (user && user.role === role && !user.mustChange) go(home, { replace: true }); }, [user]);
  const f = useSubmit(async v => setUser((await api('POST', '/login', { ...v, role })).user));
  const title = role === 'admin' ? 'Admin login' : 'Student login';
  if (user?.role === role && user.mustChange) return <Card title="Set your password"><NewPassword role={role} first onDone={() => go(home, { replace: true })} /></Card>;
  return <Card title={title}><form onSubmit={f.submit}>
    <Field f={role === 'admin' ? ['login', 'Email', 'email'] : ['login', 'Registration number, like SSS-1001']} /><Field f={['password', 'Password', 'password']} />
    <Err>{f.err}</Err><button className="p" disabled={f.busy}>{f.busy ? 'Logging in' : 'Log in'}</button></form>
    <p className="note" style={{ margin: '18px 0 0' }}>{role === 'admin' ? 'Forgot your password? Ask another admin to add a new login for you.' : 'Forgot your password? Ask the front desk for a new one.'}</p></Card>;
}

export function Setup() {
  const go = useNavigate(), [needed, setNeeded] = useState();
  useEffect(() => { api('GET', '/setup').then(r => setNeeded(r.needed), () => setNeeded(false)); }, []);
  const f = useSubmit(async v => { if (v.next !== v.again) throw new Error('The two passwords do not match.'); await api('POST', '/setup', { key: v.key, name: v.name, email: v.email, password: v.next }); go('/admin'); });
  if (needed === undefined) return <Card title="Set up the website"><p>Loading</p></Card>;
  if (!needed) return <Card title="Setup is finished"><p>An admin already exists.</p><a className="btn p" href="/admin">Go to admin login</a></Card>;
  return <Card title="Create the first admin"><form onSubmit={f.submit}><Field f={['key', 'Setup key from your hosting settings', 'password']} /><Field f={['name', 'Your name']} /><Field f={['email', 'Email', 'email']} /><Field f={['next', 'Password (10 or more characters)', 'password']} /><Field f={['again', 'Password again', 'password']} /><Err>{f.err}</Err><button className="p" disabled={f.busy}>Create admin</button></form></Card>;
}
