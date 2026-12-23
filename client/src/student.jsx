import { useState } from 'react';
import { useParams } from 'react-router';
import { day, Facts, rupees, Table, useLoad, useToast } from './lib.jsx';
import { Loaded, Shell } from './portal.jsx';
import { NewPassword } from './login.jsx';

const TABS = [['home', 'Overview'], ['profile', 'Profile'], ['attendance', 'Attendance'], ['fees', 'Fees'], ['material', 'Study material'], ['results', 'Results'], ['certificate', 'Certificate'], ['password', 'Password']];
const views = {
  home: d => { const p = d.attendance.filter(a => a.present).length; return <><div className="kp"><div><b>{d.attendance.length ? Math.round(p / d.attendance.length * 100) + '%' : 'None'}</b>Attendance</div><div><b>{rupees(Math.max(0, d.student.fee - d.student.paid))}</b>Fees due</div><div><b>{d.results.length}</b>Results</div><div><b>{d.student.status}</b>Course status</div></div>
    <h2>Notices</h2>{d.notices.length ? d.notices.map(n => <div key={n.id}><h3 style={{ marginBottom: 2 }}>{n.title}</h3><p style={{ whiteSpace: 'pre-line' }}>{n.body} <span className="note">{day(n.posted_on)}</span></p></div>) : <p>No notices.</p>}</>; },
  profile: ({ student: s }) => <><Facts rows={[['Name', s.name], ['Registration number', s.reg_no], ['Course', s.course], ['Batch', s.batch], ['Joined', day(s.joined)], ['Phone', s.phone]]} /><p className="note" style={{ marginTop: 20 }}>To correct a detail, ask the front desk.</p></>,
  attendance: d => d.attendance.length ? <><p>Present on {d.attendance.filter(a => a.present).length} of {d.attendance.length} recorded days.</p><div className="days">{d.attendance.map(a => <span key={a.day}>{day(a.day)} <b className={a.present ? 'ok' : 'bad'}>{a.present ? 'Present' : 'Absent'}</b></span>)}</div></> : <p>No attendance recorded yet.</p>,
  fees: d => <><div className="kp"><div><b>{rupees(d.student.fee)}</b>Course fee</div><div><b>{rupees(d.student.paid)}</b>Paid</div><div><b>{rupees(Math.max(0, d.student.fee - d.student.paid))}</b>Due</div></div>
    <Table head={['Receipt', 'Date', 'Paid by', 'Amount', '']} none="No payments recorded." rows={d.payments.map(p => ({ key: p.id, cells: [p.receipt_no, day(p.paid_on), p.mode, rupees(p.amount), <a href={'/print/receipt/' + p.id}>Open receipt</a>] }))} /></>,
  material: d => d.materials.length ? d.materials.map(m => <div key={m.id}><h3>{m.title}</h3><p style={{ whiteSpace: 'pre-line' }}>{m.body}</p></div>) : <p>Your teacher has not added material for this course yet.</p>,
  results: d => <Table head={['Test', 'Date', 'Marks', 'Percent']} none="No results yet." rows={d.results.map(r => ({ key: r.id, cells: [r.test, day(r.held_on), `${r.marks} of ${r.max_marks}`, Math.round(r.marks / r.max_marks * 100) + '%'] }))} />,
  certificate: d => d.certificates.length ? d.certificates.map(c => <div key={c.id}><Facts rows={[['Course', c.course_name], ['Grade', c.grade], ['Certificate code', c.code], ['Issued', day(c.issued_on)]]} /><p style={{ marginTop: 20 }}><a className="btn p" href={'/print/certificate/' + c.id}>Open certificate</a></p></div>) : <p>Your certificate appears here after you finish the course and the centre issues it.</p>,
};
export function StudentPortal() {
  const { tab } = useParams(), from = useLoad('/student'), say = useToast(), [round, setRound] = useState(0);
  return <Loaded from={from} base="student">{d => <Shell base="student" tabs={TABS} tab={tab} who={`${d.student.name}, ${d.student.reg_no}, ${d.student.course}`}>
    {tab === 'password' ? <div style={{ maxWidth: 440 }}><NewPassword key={round} role="student" onDone={() => { say('New password saved'); setRound(round + 1); }} /></div> : views[tab] ? views[tab](d) : <p>This page does not exist.</p>}</Shell>}</Loaded>;
}
