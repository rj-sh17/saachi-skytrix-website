import { useState } from 'react';
import { useParams } from 'react-router';
import { SECTIONS, SERVICES } from './content.js';
import { api, day, Dialog, Err, Field, rupees, Table, useLoad, useSite, useToast, waNumber } from './lib.jsx';
import { NewPassword, useSubmit } from './login.jsx';
import { Loaded, Shell } from './portal.jsx';

const pick = (...a) => a.map(x => [x, x]);
const due = s => Math.max(0, s.fee - s.paid);
const courseList = x => x.courses.map(c => [c.id, c.name]), studentList = x => x.students.map(s => [s.id, `${s.name}, ${s.reg_no}`]);
const long = t => <span style={{ whiteSpace: 'pre-line' }}>{t.length > 220 ? t.slice(0, 220) + '...' : t}</span>;

// Each list in the admin portal: menu name, name of one item, columns, how to draw a row, and the form.
const LISTS = {
  students: { menu: 'Students', item: 'student', need: ['courses'], head: ['Reg. no.', 'Name', 'Course', 'Batch', 'Fees due', 'Status'],
    row: s => [s.reg_no, <><b>{s.name}</b><br />{s.phone}</>, s.course, s.batch, due(s) ? <span className="bad">{rupees(due(s))}</span> : 'Paid', s.status],
    form: x => [['name', 'Full name'], ['phone', 'Phone', 'tel'], ['course_id', 'Course', 'select', courseList(x)], ['batch', 'Batch', 'select', pick('Morning', 'Afternoon', 'Evening')], ['joined', 'Joining date', 'date'], ['fee', 'Course fee (₹)', 'number'], ['status', 'Status', 'select', pick('Active', 'Completed', 'Left')]] },
  payments: { menu: 'Fees', item: 'payment', add: 'Record payment', need: ['students'], head: ['Receipt', 'Student', 'Date', 'Paid by', 'Amount'], locked: true, print: 'receipt',
    row: p => [p.receipt_no, <>{p.name}<br />{p.reg_no}</>, day(p.paid_on), p.mode, <>{rupees(p.amount)}{!!p.cancelled && <b className="bad"> Cancelled</b>}</>],
    form: x => [['student_id', 'Student', 'select', x.students.filter(due).map(s => [s.id, `${s.name}, ${s.reg_no}, ${rupees(due(s))} due`])], ['amount', 'Amount (₹)', 'number'], ['paid_on', 'Date', 'date'], ['mode', 'Paid by', 'select', pick('Cash', 'UPI', 'Card', 'Bank transfer')]] },
  results: { menu: 'Results', item: 'result', need: ['students'], head: ['Student', 'Test', 'Date', 'Marks'], row: r => [<>{r.name}<br />{r.reg_no}</>, r.test, day(r.held_on), `${r.marks} of ${r.max_marks}`],
    form: x => [['student_id', 'Student', 'select', studentList(x)], ['test', 'Test name'], ['held_on', 'Date', 'date'], ['marks', 'Marks', 'number'], ['max_marks', 'Out of', 'number']] },
  certificates: { menu: 'Certificates', item: 'certificate', add: 'Issue certificate', need: ['students'], head: ['Certificate code', 'Student', 'Course', 'Grade', 'Issued'], locked: true, print: 'certificate',
    row: c => [<b style={{ whiteSpace: 'nowrap' }}>{c.code}</b>, <>{c.student_name}<br />{c.reg_no}</>, c.course_name, c.grade, <>{day(c.issued_on)}{!!c.cancelled && <b className="bad"> Cancelled</b>}</>],
    form: x => [['student_id', 'Student', 'select', studentList(x)], ['grade', 'Grade', 'select', pick('A+', 'A', 'B', 'C')], ['issued_on', 'Issue date', 'date']] },
  courses: { menu: 'Courses', item: 'course', head: ['Course', 'Duration', 'Fee', 'Topics'], row: c => [<><b>{c.name}</b><br />{SECTIONS.find(s => s[0] === c.section)[1]}</>, c.duration || 'Ask us', c.fee ? rupees(c.fee) : 'Ask us', c.topics],
    form: () => [['name', 'Course name'], ['section', 'Section', 'select', SECTIONS], ['duration', 'Duration (optional), like 3 months'], ['fee', 'Fee in ₹ (optional)', 'number'], ['topics', 'What students learn, in short', 'area'], ['syllabus', 'Full syllabus, one topic per line, like "MS Word: letters and tables"', 'long']] },
  materials: { menu: 'Study material', item: 'material', need: ['courses'], head: ['Title', 'Course', 'Content'], row: m => [<b>{m.title}</b>, m.course, long(m.body)], form: x => [['title', 'Title'], ['course_id', 'Course', 'select', courseList(x)], ['body', 'Content', 'area']] },
  enquiries: { menu: 'Enquiries', item: 'enquiry', head: ['Name', 'About', 'Message', 'Received', 'Status'], row: e => [<><b>{e.name}</b><br /><a href={'https://wa.me/' + waNumber(e.phone)} target="_blank" rel="noopener">{e.phone}</a></>, e.about, long(e.message), day(e.received_on), e.status === 'New' ? <b className="bad">New</b> : e.status],
    form: (x, site, v) => [['name', 'Name'], ['phone', 'Phone', 'tel'], ['about', 'About', 'select', pick(...new Set([...(v.about ? [v.about] : []), ...SERVICES.map(s => s[0]), ...site.courses.map(c => c.name)]))], ['message', 'Message', 'area'], ['received_on', 'Date', 'date'], ['status', 'Status', 'select', pick('New', 'Contacted', 'Closed')]] },
  notices: { menu: 'Notices', item: 'notice', head: ['Notice', 'Details', 'Date'], row: n => [<b>{n.title}</b>, long(n.body), day(n.posted_on)], form: () => [['title', 'Title'], ['body', 'Details', 'area'], ['posted_on', 'Date', 'date']] },
  staff: { menu: 'Staff', item: 'staff member', head: ['Name', 'Role', 'About'], row: s => [<b>{s.name}</b>, s.role, s.about], form: () => [['name', 'Name'], ['role', 'Role'], ['about', 'About', 'area']] },
  reviews: { menu: 'Reviews', item: 'review', head: ['Name', 'Stars', 'Review'], row: r => [<><b>{r.name}</b>{r.about && <><br />{r.about}</>}</>, `${r.stars} of 5`, long(r.body)],
    form: () => [['name', 'Name of the person'], ['stars', 'Stars they gave', 'select', [5, 4, 3, 2, 1].map(n => [n, `${n} of 5`])], ['about', 'Course or service (optional)'], ['body', 'Their review, in their own words', 'area']] },
};
const TABS = [['home', 'Dashboard'], ['students', 'Students'], ['attendance', 'Attendance'], ['payments', 'Fees'], ['results', 'Results'], ['certificates', 'Certificates'], ['courses', 'Courses'], ['materials', 'Study material'], ['enquiries', 'Enquiries'], ['notices', 'Notices'], ['staff', 'Staff'], ['reviews', 'Reviews'], ['photos', 'Gallery'], ['settings', 'Contact details'], ['admins', 'Logins']];

const Password = ({ login, password, onClose }) => <Dialog onClose={onClose}><h2>Login details</h2><p>Write this down or send it to the person now. The password is not shown again. They set their own password at the first login.</p><p>Login<br /><span className="pw">{login}</span></p><p>Password<br /><span className="pw">{password}</span></p><button className="p" onClick={onClose}>Done</button></Dialog>;
function Confirm({ title, text, button, work, onClose }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <Dialog onClose={onClose}><h2>{title}</h2><p>{text}</p><Err>{err}</Err><div className="row"><button className="p" disabled={busy} onClick={async () => { setBusy(true); try { await work(); onClose(); } catch (e) { setErr(e.message); setBusy(false); } }}>{button}</button><button onClick={onClose}>Cancel</button></div></Dialog>;
}

function EditForm({ k, L, value, extra, onSaved, onClose }) {
  const site = useSite();
  const start = value || { joined: site.today, paid_on: site.today, held_on: site.today, issued_on: site.today, received_on: site.today, posted_on: site.today, max_marks: 100, status: k === 'enquiries' ? 'New' : 'Active' };
  const f = useSubmit(async v => onSaved(await api(value ? 'PUT' : 'POST', `/admin/${k}${value ? '/' + value.id : ''}`, v)));
  // Choosing a course for a new student fills in that course's fee.
  const change = e => { if (k === 'students' && !value && e.target.name === 'course_id') { const c = extra.courses.find(c => String(c.id) === e.target.value), box = e.currentTarget.elements.fee; if (c?.fee) box.value = c.fee; } };
  return <Dialog onClose={onClose}><form onSubmit={f.submit} onChange={change}><h2>{value ? `Edit ${L.item}` : L.add || `Add ${L.item}`}</h2>{L.form(extra, site, start).map(x => <Field key={x[0]} f={x} value={start[x[0]]} />)}<Err>{f.err}</Err><div className="row"><button className="p" disabled={f.busy}>{f.busy ? 'Saving' : `Save ${L.item}`}</button><button type="button" onClick={onClose}>Cancel</button></div></form></Dialog>;
}

function List({ k }) {
  const L = LISTS[k], from = useLoad('/admin/' + k), say = useToast();
  const [find, setFind] = useState(''), [box, setBox] = useState(null), close = () => setBox(null);
  const cap = L.item[0].toUpperCase() + L.item.slice(1);
  const open = async value => {
    try { const extra = {}; for (const n of L.need || []) extra[n] = await api('GET', '/admin/' + n); setBox({ kind: 'form', value, extra }); } catch (e) { say(e.message); }
  };
  const act = (method, path, body, done) => async () => { const r = await api(method, path, body); await from.reload(); say(done); return r; };
  return <Loaded from={from} base="admin">{rows => {
    const words = find.toLowerCase().trim(), shown = words ? rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(words)) : rows;
    return <><div className="row tools"><input type="search" placeholder={`Search ${L.menu.toLowerCase()}`} aria-label="Search" value={find} onChange={e => setFind(e.target.value)} /><div className="row"><a className="btn" href={`/api/admin/export/${k}`}>Download for Excel</a><button className="p" onClick={() => open()}>{L.add || `Add ${L.item}`}</button></div></div>
      <Table head={[...L.head, 'Actions']} none={words ? 'Nothing matches your search.' : `No ${L.menu.toLowerCase()} yet. Add the first one.`} off={i => shown[i].cancelled} rows={shown.map(r => ({ key: r.id, cells: [...L.row(r), <>
        {L.print && <a className="btn" style={{ padding: '6px 12px', fontSize: 15, margin: '0 6px 4px 0' }} href={`/print/${L.print}/${r.id}`}>Open</a>}
        {!L.locked && <button onClick={() => open(r)}>Edit</button>}
        {k === 'students' && <button onClick={() => setBox({ kind: 'confirm', title: `New password for ${r.name}?`, text: 'Their old password stops working.', button: 'Create new password', work: async () => { const p = await api('POST', `/admin/students/${r.id}/password`); setTimeout(() => setBox({ kind: 'password', ...p })); } })}>New password</button>}
        {L.locked ? !r.cancelled && <button onClick={() => setBox({ kind: 'confirm', title: `Cancel this ${L.item}?`, text: k === 'payments' ? 'The amount becomes due again. The cancelled receipt stays in the list.' : 'The verification page will say this certificate is not valid. This cannot be undone.', button: `Cancel ${L.item}`, work: act('POST', `/admin/${k}/${r.id}/cancel`, undefined, `${cap} cancelled`) })}>Cancel</button>
          : <button onClick={() => setBox({ kind: 'confirm', title: `Delete this ${L.item}?`, text: 'This cannot be undone.', button: `Delete ${L.item}`, work: act('DELETE', `/admin/${k}/${r.id}`, undefined, `${cap} deleted`) })}>Delete</button>}</>] }))} />
      {box?.kind === 'form' && <EditForm k={k} L={L} value={box.value} extra={box.extra} onClose={close} onSaved={r => { from.reload(); say(`${cap} saved`); setBox(r.password ? { kind: 'password', login: r.login, password: r.password } : null); }} />}
      {box?.kind === 'confirm' && <Confirm {...box} onClose={close} />}{box?.kind === 'password' && <Password {...box} onClose={close} />}</>;
  }}</Loaded>;
}

const Home = () => <Loaded from={useLoad('/admin/summary')} base="admin">{d => <><div className="kp"><div><b>{d.active}</b>Active students</div><div><b>{d.present} of {d.active}</b>Marked present today</div><div><b>{rupees(d.due.reduce((a, s) => a + s.due, 0))}</b>Fees due</div><div><b>{d.enquiries.length}</b>New enquiries</div></div>
  <div className="two"><div><h2>Fees collected by course</h2>{d.courses.length ? d.courses.map(c => <div key={c.name}>{c.name}: {rupees(c.paid)} of {rupees(c.fee)}<div className="bar"><i style={{ width: (c.fee ? Math.min(100, c.paid / c.fee * 100) : 0) + '%' }} /></div></div>) : <p>Add your first student to see this.</p>}</div>
    <div><h2>Fees to follow up</h2><Table head={['Student', 'Phone', 'Due']} none="No fees are due." rows={d.due.map(s => ({ key: s.id, cells: [s.name, s.phone, rupees(s.due)] }))} /></div></div>
  <h2 style={{ marginTop: 30 }}>New enquiries</h2><Table head={['Name', 'About', 'Message']} none="No new enquiries." rows={d.enquiries.map(e => ({ key: e.id, cells: [<>{e.name}<br />{e.phone}</>, e.about, long(e.message)] }))} /></>}</Loaded>;

function Attendance() {
  const { today } = useSite(), [date, setDate] = useState(today), [course, setCourse] = useState(''), say = useToast(), from = useLoad('/admin/attendance?day=' + date);
  const mark = async (s, v) => { try { await api('PUT', '/admin/attendance', { student_id: s.id, day: date, present: s.present === v ? null : v }); await from.reload(); } catch (e) { say(e.message); } };
  return <><div className="row" style={{ marginBottom: 16 }}><label htmlFor="ad">Date<input id="ad" type="date" max={today} value={date} onChange={e => e.target.value && e.target.value <= today && setDate(e.target.value)} /></label>
    {from.data && <label htmlFor="ac">Course<select id="ac" value={course} onChange={e => setCourse(e.target.value)}><option value="">All courses</option>{[...new Map(from.data.map(s => [s.course_id, s.course]))].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}</div>
    <Loaded from={from} base="admin">{rows => <Table head={['Student', 'Course', 'Attendance']} none="No active students on this date." rows={rows.filter(s => !course || String(s.course_id) === course).map(s => ({ key: s.id, cells: [<>{s.name}<br />{s.reg_no}</>, s.course, <>{[[1, 'Present'], [0, 'Absent']].map(([v, l]) => <button key={v} aria-pressed={s.present === v} className={s.present === v ? 'p' : ''} onClick={() => mark(s, v)}>{l}</button>)}</>] }))} />}</Loaded></>;
}

// Makes the photo smaller in the browser before it is sent.
const shrink = file => new Promise((ok, no) => {
  const url = URL.createObjectURL(file), i = new Image();
  i.onload = () => { const z = Math.min(1, 1400 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * z; c.height = i.height * z; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', .82); };
  i.onerror = no; i.src = url;
});
function Photos() {
  const from = useLoad('/admin/photos'), say = useToast(), [box, setBox] = useState(null);
  const f = useSubmit(async v => {
    let b; try { b = await shrink(v.photo); } catch { throw new Error('This file is not a photo the browser can open. Use JPG or PNG.'); }
    await api('POST', '/admin/photos?caption=' + encodeURIComponent(v.caption), b); say('Photo added'); from.reload();
  });
  return <><form className="box" style={{ maxWidth: 520, marginBottom: 30 }} onSubmit={e => { const t = e.currentTarget; f.submit(e).then(() => t.reset()); }}><h2 style={{ fontSize: 24 }}>Add a photo</h2><label htmlFor="photo">Photo<input id="photo" name="photo" type="file" accept="image/*" required /></label><Field f={['caption', 'Caption']} id="p" /><Err>{f.err}</Err><button className="p" disabled={f.busy}>{f.busy ? 'Adding' : 'Add photo'}</button><p className="note" style={{ margin: '12px 0 0' }}>Get permission from people whose faces are visible.</p></form>
    <Loaded from={from} base="admin">{rows => rows.length ? <div className="gal">{rows.map(p => <figure key={p.id}><img src={'/photo/' + p.id} alt={p.caption} loading="lazy" /><figcaption>{p.caption}</figcaption><button onClick={() => setBox(p)}>Delete</button></figure>)}</div> : <p>No photos yet.</p>}</Loaded>
    {box && <Confirm title="Delete this photo?" text={box.caption} button="Delete photo" onClose={() => setBox(null)} work={async () => { await api('DELETE', '/admin/photos/' + box.id); await from.reload(); say('Photo deleted'); }} />}</>;
}
function Settings() {
  const from = useLoad('/public'), say = useToast();
  const f = useSubmit(async v => { await api('PUT', '/admin/settings', v); say('Contact details saved. They show on the website after a page reload.'); });
  return <Loaded from={from} base="admin">{({ site }) => <form onSubmit={f.submit} style={{ maxWidth: 560 }}><p>These details appear on the Contact page and in the footer.</p>{[['address', 'Address with PIN code', 'area'], ['phone', 'Phone number', 'tel'], ['whatsapp', 'WhatsApp number for enquiries', 'tel'], ['email', 'Email', 'email'], ['timings', 'Timings', 'area'], ['lpu_deadline', 'LPU last date for admission (optional). The Home page countdown stops after it', 'date'], ['google_tag', 'Google Analytics tag (optional), like GTM-XXXXXXX or G-XXXXXXX']].map(x => <Field key={x[0]} f={x} value={site[x[0]]} />)}<Err>{f.err}</Err><button className="p" disabled={f.busy}>Save contact details</button></form>}</Loaded>;
}
function Admins() {
  const from = useLoad('/admin/admins'), say = useToast(), [box, setBox] = useState(null);
  const f = useSubmit(async v => { setBox(await api('POST', '/admin/admins', v)); from.reload(); });
  return <div className="two"><div><h2>Admin logins</h2><Loaded from={from} base="admin">{rows => <Table head={['Name', 'Email', '']} rows={rows.map(a => ({ key: a.id, cells: [a.name, a.login, <button onClick={async () => { try { await api('POST', `/admin/admins/${a.id}/active`, { active: !a.active }); await from.reload(); } catch (e) { say(e.message); } }}>{a.active ? 'Block login' : 'Allow login'}</button>] }))} />}</Loaded>
    <h2 style={{ marginTop: 34 }}>Add an admin</h2><p>An admin can see and change every record. Add only people you trust.</p><form onSubmit={f.submit}><Field f={['name', 'Name']} id="a" /><Field f={['login', 'Email', 'email']} id="a" /><Err>{f.err}</Err><button className="p" disabled={f.busy}>Add admin</button></form></div>
    <div><h2>Change your password</h2><NewPassword role="admin" onDone={() => say('New password saved')} /></div>{box && <Password {...box} onClose={() => setBox(null)} />}</div>;
}

export function AdminPortal() {
  const { tab } = useParams(), me = useLoad('/me');
  const special = { home: Home, attendance: Attendance, photos: Photos, settings: Settings, admins: Admins }, View = special[tab];
  if (me.data && (me.data.user?.role !== 'admin' || me.data.user.mustChange)) me.error = { status: 401 };
  return <Loaded from={me} base="admin">{({ user }) => <Shell base="admin" tabs={TABS} tab={tab} who={user.name}>{View ? <View /> : LISTS[tab] ? <List key={tab} k={tab} /> : <p>This page does not exist.</p>}</Shell>}</Loaded>;
}
