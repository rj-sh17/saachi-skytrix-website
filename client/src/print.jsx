import { useParams } from 'react-router';
import { day, Err, Facts, rupees, useLoad, useSite } from './lib.jsx';

const Sheet = ({ from, children }) => <main className="sheet">{from.error ? <><Err>{from.error.message}</Err><a className="btn" href="/student">Go to login</a></> : !from.data ? <p>Loading</p> : <>
  <div className="row noprint" style={{ marginBottom: 20 }}><button className="p" onClick={() => window.print()}>Print or save as PDF</button><button onClick={() => history.back()}>Back</button></div>{children(from.data)}</>}</main>;

export function PrintReceipt() {
  const from = useLoad('/receipt/' + useParams().id), { site } = useSite();
  return <Sheet from={from}>{r => <div className="box"><img src="/logo.png" alt="Saachi Skytrix Solutions" width="300" height="50" style={{ height: 'auto', background: '#fff' }} /><p style={{ whiteSpace: 'pre-line' }}>{site.address}{'\n'}{site.phone}</p>
    <h1 style={{ fontSize: 30 }}>Fee receipt {r.receipt_no}</h1>{!!r.cancelled && <p className="bad">This receipt is cancelled.</p>}
    <Facts rows={[['Received from', r.name], ['Registration number', r.reg_no], ['Course', r.course], ['Date', day(r.paid_on)], ['Paid by', r.mode], ['Amount', rupees(r.amount)]]} /></div>}</Sheet>;
}
export function PrintCertificate() {
  const from = useLoad('/certificate/' + useParams().id);
  return <Sheet from={from}>{c => <div className="cert"><img src="/logo.png" alt="" width="300" height="50" style={{ height: 'auto', marginBottom: 20 }} /><h2>Certificate of completion</h2>{!!c.cancelled && <p style={{ color: '#b3261e', fontWeight: 700 }}>This certificate is cancelled.</p>}
    <p>Saachi Skytrix Solutions certifies that</p><p className="nm">{c.student_name}</p><p>has completed {c.course_name}.<br />Grade: {c.grade}</p><p>Registration number {c.reg_no}<br />Issued {day(c.issued_on)}</p>
    <img src={c.qr} alt={'QR code that opens ' + c.url} width="130" height="130" /><p>Certificate code<br /><b style={{ fontSize: 22, letterSpacing: '.04em' }}>{c.code}</b></p><p style={{ fontSize: 14, overflowWrap: 'anywhere' }}>Scan the code or visit {c.url.split('?')[0]} to check this certificate.</p></div>}</Sheet>;
}
