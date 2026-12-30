import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { Cap, Centre, Certificate, Desk, Laptop, Nanny as NannyArt, Target } from './art.jsx';
import { LPU, MAPS, SECTIONS, SERVICES } from './content.js';
import { api, day, Dialog, Err, Facts, fee, Field, formData, Table, useSite, waLink } from './lib.jsx';

const Page = ({ title, intro, children, crumb }) => <main>
  <section className="band deep" style={{ paddingBlock: 'clamp(28px,4vw,48px)' }}><div className="in">{crumb}<h1>{title}</h1><p style={{ margin: 0 }}>{intro}</p></div></section>
  <section className="band"><div className="in">{children}</div></section></main>;
const Icon = ({ d }) => <svg className="ic" viewBox="0 0 40 40" aria-hidden="true"><path d={d} /></svg>;
const HELLO = 'Hello, I want to know about your courses and services.';
const WhatsApp = ({ text = HELLO, className = 'btn', children }) => <a className={className} href={waLink(useSite().site, text)} target="_blank" rel="noopener">{children || 'Ask on WhatsApp'}</a>;
const lpuDays = d => d.site.lpu_deadline ? Math.round((new Date(d.site.lpu_deadline) - new Date(d.today)) / 864e5) : -1;
const nameWithTime = c => c.duration && !c.name.includes(c.duration) ? `${c.name}, ${c.duration}` : c.name;
const Syllabus = ({ text }) => <ol className="syl">{text.split('\n').filter(x => x.trim()).map((x, k) => { const i = x.indexOf(':'); return <li key={k}><b>{i < 0 ? x : x.slice(0, i)}</b>{i < 0 ? '' : x.slice(i + 1)}</li>; })}</ol>;

function MapBox() {
  return <figure className="mp"><a className="m" href={MAPS.directions} target="_blank" rel="noopener" aria-label="Map: Saachi Skytrix Solutions on Aliwal Road, Batala. Opens directions in Google Maps">
    <img src="/map.jpg" alt="" width="1492" height="1120" loading="lazy" /><span className="rd">Aliwal Road</span>
    <svg className="pin" viewBox="0 0 64 80" aria-hidden="true"><path d="M32 78C16 56 3 45 3 30a29 29 0 0 1 58 0c0 15-13 26-29 48z" fill="#ea5e17" stroke="#fff" strokeWidth="3" /><path d="M32 16 12 25l20 9 20-9z" fill="#fff" /><path d="M20 31v8q12 8 24 0v-8l-12 5.5z" fill="#fff" /><path d="M49 27v11" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /></svg>
    <span className="nm">Saachi Skytrix Solutions</span></a>
    <figcaption>Map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></figcaption></figure>;
}

/* An enquiry is saved for the admin first. Then the visitor may also send it on WhatsApp. */
function Enquiry({ title, fields, about, message, button = 'Send enquiry', id }) {
  const { site } = useSite();
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(null);
  const submit = async e => {
    const form = e.currentTarget, v = formData(e);
    const body = { name: v.name, phone: v.phone, about: about || v.about, message: message ? message(v) : v.message, website: v.website };
    setBusy(true); setErr('');
    try { await api('POST', '/enquiries', body); form.reset(); setSent(body); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return <form className="box" onSubmit={submit}><h2>{title}</h2>
    {[['name', 'Your name'], ['phone', 'Phone number', 'tel'], ...fields].map(f => <Field key={f[0]} f={f} id={id} />)}
    <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <p className="note">We use your number only to answer this enquiry. <a href="/privacy">Privacy</a></p>
    <Err>{err}</Err><button className="p" disabled={busy}>{busy ? 'Sending' : button}</button>
    {sent && <Dialog onClose={() => setSent(null)}><h2>We have received your enquiry</h2><p>We will call you on {sent.phone}. For a faster reply, send it on WhatsApp too.</p>
      <div className="row"><a className="btn p" target="_blank" rel="noopener" href={waLink(site, `New enquiry from the website\nName: ${sent.name}\nPhone: ${sent.phone}\nAbout: ${sent.about}\n${sent.message}`)}>Send on WhatsApp</a><button type="button" onClick={() => setSent(null)}>Close</button></div></Dialog>}
  </form>;
}

/* Reviews are added in Admin, Reviews. The section stays hidden until there is one. */
const Star = ({ on }) => <svg viewBox="0 0 24 24" aria-hidden="true" className={on ? 'on' : undefined}><path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.8z" /></svg>;
function Reviews() {
  const { reviews = [] } = useSite(), list = useRef(null);
  const [at, setAt] = useState({ start: true, end: true });
  const look = () => { const e = list.current; if (e) setAt({ start: e.scrollLeft < 4, end: e.scrollLeft + e.clientWidth > e.scrollWidth - 4 }); };
  useEffect(() => { look(); addEventListener('resize', look); return () => removeEventListener('resize', look); }, [reviews.length]);
  if (!reviews.length) return null;
  const move = way => { const e = list.current, step = e.firstElementChild.offsetWidth + 20; e.scrollBy({ left: way * step * Math.max(1, Math.floor(e.clientWidth / step)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return <section className="band" id="reviews"><div className="in"><div className="rvh"><h2>What our students and customers say</h2>
    {!(at.start && at.end) && <div className="row"><button type="button" aria-label="Previous reviews" disabled={at.start} onClick={() => move(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><button type="button" aria-label="Next reviews" disabled={at.end} onClick={() => move(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button></div>}</div>
    <ul className="rv" ref={list} onScroll={look} tabIndex={0} aria-label="Reviews. Scroll sideways to read more">{reviews.map(r => <li key={r.id}><span className="stars" role="img" aria-label={`${r.stars} out of 5 stars`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} on={n <= r.stars} />)}</span><p>{r.body}</p><div><b>{r.name}</b>{r.about}</div></li>)}</ul>
    <p style={{ margin: '22px 0 0' }}><a className="btn" href={MAPS.reviews} target="_blank" rel="noopener">See us on Google</a></p></div></section>;
}

export function Home() {
  const d = useSite(), left = lpuDays(d);
  const featured = ['basic-computer-course', 'advanced-excel-and-ms-office', 'tally-prime-with-gst', 'dca-6-months', 'digital-marketing-3-months', 'artificial-intelligence-3-months'];
  const list = d.courses.filter(c => featured.includes(c.slug)), nanny = d.courses.filter(c => c.section === 'nanny'), dev = d.courses.filter(c => c.section === 'dev');
  const tones = ['#089fd1', '#ea5e17', '#d6456b', '#37a36c'];
  return <main>
    <section className="hero"><div className="in"><div className="t"><h1>Learn computers, train as a nanny or study for a degree</h1><p>Join a course at our centre, apply for LPU distance education, or get your forms, Aadhaar and printing work done.</p>
      <div className="row"><a className="btn p" href="/courses">See courses and fees</a><WhatsApp /></div></div><Centre /></div></section>
    {left >= 0 && <section id="lpub"><div className="in"><div className="d"><b>{left || 'Last'}</b><span>{left === 1 ? 'day left' : left ? 'days left' : 'day today'}</span></div><div className="n"><h2>LPU distance education admissions are open</h2><p>BA, B.Com, BBA, BCA, B.Sc. IT, MA, MBA and more. Last date: {day(d.site.lpu_deadline)}.</p></div><a className="btn" href="/lpu-distance-education">See LPU programmes</a></div></section>}
    <section className="band"><div className="in"><h2>Choose what you want to learn</h2><div className="feat">
      <article className="fa"><div className="x"><h3>Computer courses</h3><p>From basics and DCA to digital marketing and AI. Every class is taught on a computer.</p>
        <ul id="hc">{(list.length ? list : d.courses.slice(0, 6)).map(c => <li key={c.id}><a href={'/courses/' + c.slug} style={{ color: 'inherit' }}>{nameWithTime(c)}</a><b>{fee(c)}</b></li>)}</ul><a className="btn" href="/courses">See all courses</a></div><Desk /></article>
      <article className="fb h"><div className="x"><h3>Nanny training</h3><p>Learn to care for babies and young children.</p><p>{nanny.map(c => <span key={c.id} style={{ display: 'inline-block', marginRight: 22 }}>{c.duration}<br /><b style={{ fontSize: 19 }}>{fee(c)}</b></span>)}</p><a className="btn" href="/nanny-training">See nanny courses</a></div><NannyArt /></article>
      <article className="fc h"><div className="x"><h3>LPU distance education</h3><p>Study for a Bachelor, Master or diploma course from home. We help with your DEB-ID, form and documents.</p><a className="btn" href="/lpu-distance-education">See LPU programmes</a></div><Cap /></article>
    </div></div></section>
    <section className="band dev"><div className="in"><div><h2>Become a developer</h2><p>Learn to build websites and software, from your first HTML page to a complete app.</p><Laptop /></div>
      <div><ul>{dev.map(c => <li key={c.id}><a href={'/courses/' + c.slug} style={{ display: 'block', padding: '16px 0', color: '#fff', textDecoration: 'none' }}><b>{c.name}</b>{c.topics}</a></li>)}</ul><p style={{ margin: '24px 0 0' }}><a className="btn p" href="/courses#dev">See programming courses</a></p></div></div></section>
    <section className="band tint"><div className="in"><h2>Get your work done here too</h2><p>Walk in with your documents or files. These services are open to everyone, not only students.</p>
      <ul className="sv">{SERVICES.filter(s => !/^(Computer courses|LPU|Nanny)/.test(s[0])).map((s, i) => <li key={s[0]}><span style={{ background: '#fff', borderColor: tones[(i + (i > 3 ? 2 : 0)) % 4] }}><Icon d={s[3]} /></span><h3><a href="/services">{s[0]}</a></h3><p>{s[1]}</p></li>)}</ul></div></section>
    <Reviews />
    <section className="band deep"><div className="in"><h2>How to join a course</h2><ol className="join">{[['Send an enquiry', 'Use WhatsApp or the form. Tell us which course you want.'], ['Visit the centre', 'See the lab, meet your teacher and choose a batch.'], ['Start your classes', 'Follow your attendance, fees and results in the student portal.']].map(x => <li key={x[0]}><h3>{x[0]}</h3><p>{x[1]}</p></li>)}<Target /></ol>
      <div className="why">{[['Practical teaching', 'You learn by doing the work yourself in every class.'], ['Records you can see', 'Fee receipts, marks and study material are in one place.'], ['Certificates anyone can check', 'Employers can confirm yours with the code printed on it.']].map(x => <div key={x[0]}><h3>{x[0]}</h3><p>{x[1]}</p></div>)}</div></div></section>
    <section className="band"><div className="in chk"><Certificate /><div><h2>Check a certificate</h2><p>Enter the code printed on the certificate to see if it is genuine.</p>
      <form action="/verify" className="row" style={{ alignItems: 'end' }}><CodeBox /><button className="p">Verify certificate</button></form></div></div></section>
    <section className="band tint find"><div className="in"><div><h2>Find us in Batala</h2><h3 style={{ marginBottom: 4 }}>Saachi Skytrix Solutions</h3><p>{(d.site.address || '').replace(/\s*\n/g, ' ')}</p><h3 style={{ marginBottom: 4 }}>Open hours</h3><p>{d.site.timings}</p>
      <div className="row"><a className="btn p" href={MAPS.directions} target="_blank" rel="noopener">Get directions</a><a className="btn" href={MAPS.reviews} target="_blank" rel="noopener">Google reviews</a></div></div><MapBox /></div></section>
    <section className="band end"><div className="in"><div><h2>Talk to us about your course or work</h2><p>Phone and WhatsApp: {d.site.phone}</p></div><div className="row"><WhatsApp className="btn d" /><a className="btn" href="/contact">Send an enquiry</a></div></div></section>
  </main>;
}

export const Services = () => <Page title="Our services" intro="See what each service covers, then send us an enquiry."><div className="svc">{SERVICES.map(s => <section key={s[0]}><Icon d={s[3]} /><h2 style={{ fontSize: 26, marginTop: 8 }}>{s[0]}</h2><ul>{s[2].map(x => <li key={x}>{x}</li>)}</ul><a className="btn" href={s[5] || '/contact'}>{s[4] || 'Send an enquiry'}</a></section>)}</div></Page>;

export function Courses() {
  const { courses } = useSite();
  return <Page title="Our courses" intro="Computer, programming, design, marketing, AI and nanny training courses.">
    {SECTIONS.map(([k, l]) => { const cs = courses.filter(c => c.section === k); return cs.length > 0 && <section className="cg" id={k} key={k}><h2>{l}</h2>
      <Table head={['Course', 'Duration', 'What you learn', 'Fee']} rows={cs.map(c => ({ key: c.id, cells: [<a href={'/courses/' + c.slug}><b>{c.name}</b></a>, <span style={{ whiteSpace: 'nowrap' }}>{c.duration || 'Ask us'}</span>, c.topics, <span className="fee1">{fee(c)}</span>] }))} /></section>; })}
    <a className="btn p" href="/contact">Ask about admission</a></Page>;
}
export function Course() {
  const { slug } = useParams(), { courses } = useSite(), c = courses.find(c => c.slug === slug);
  if (!c) return <NotFound />;
  const more = courses.filter(x => x.section === c.section && x.id !== c.id).slice(0, 5);
  return <Page title={c.name} intro={c.topics} crumb={<p className="crumb"><a href="/courses">All courses</a></p>}><div className="two"><div>
    <Facts rows={[['Duration', c.duration || 'Ask us'], ['Fee', fee(c)], ['Place', 'Aliwal Road, Batala']]} />
    {c.syllabus && <><h2 style={{ marginTop: 34 }}>What you learn</h2><div style={{ maxWidth: '66ch' }}><Syllabus text={c.syllabus} /></div></>}
    {more.length > 0 && <><h2 style={{ marginTop: 34 }}>Similar courses</h2><ul style={{ paddingLeft: 20 }}>{more.map(x => <li key={x.id}><a href={'/courses/' + x.slug}>{nameWithTime(x)}</a></li>)}</ul></>}</div>
    <div><Enquiry key={slug} id="k" title="Ask about this course" about={c.name} fields={[['message', 'Your question', 'area']]} /><p style={{ marginTop: 16 }}><WhatsApp text={`Hello, I want to know about the ${c.name} course.`} /></p></div></div></Page>;
}
const QUAL = ['Below 10th', '10th', '12th', 'Diploma', 'Graduation', 'Post graduation'].map(x => [x, x]);
export function Nanny() {
  const list = useSite().courses.filter(c => c.section === 'nanny');
  return <Page title="Nanny training courses" intro="Learn to look after babies and young children, with classroom teaching and practical training."><div className="two"><div><h2>Choose your course</h2>
    {list.map(c => <div key={c.id} style={{ padding: '16px 0', borderTop: '1px solid var(--line)' }}><h3 style={{ margin: '0 0 4px' }}>{c.duration || c.name}</h3><p style={{ margin: 0 }}>{c.topics}</p><p style={{ margin: '10px 0', fontSize: 22, fontWeight: 700 }}>{fee(c)}</p><a className="btn" href={'/courses/' + c.slug}>See full syllabus</a></div>)}</div>
    <Enquiry id="n" title="Ask about nanny training" about="Nanny training courses" fields={[['course', 'Course', 'select', [...list.map(c => c.name), 'Not sure yet'].map(x => [x, x])], ['qual', 'Last qualification', 'select', QUAL]]} message={v => `Course: ${v.course}. Last qualification: ${v.qual}.`} /></div></Page>;
}
export function Lpu() {
  const d = useSite(), open = lpuDays(d) >= 0;
  return <Page title="LPU distance education" intro="Study for a Lovely Professional University degree from home. We help with the form and documents."><div className="two"><div>
    <h2>{open ? `Apply by ${day(d.site.lpu_deadline)}` : 'Ask us for the next admission date'}</h2>
    <p>{open ? 'This is the last date shown on the LPU Distance Education website. Bring your documents early, because the DEB-ID has to be ready first.' : 'Send us your details and we will tell you when admission opens.'}</p>
    {Object.entries(LPU).map(([k, v]) => <div key={k}><h3 style={{ margin: '22px 0 8px' }}>{k}</h3><div className="days">{v.map(x => <span key={x}>{x}</span>)}</div></div>)}
    <h3 style={{ margin: '28px 0 8px' }}>How we help</h3><ul style={{ paddingLeft: 20 }}><li>Choose a programme that suits your last qualification</li><li>Create your DEB-ID, which is required for distance and online degrees</li><li>Fill in the application form and upload your documents</li></ul>
    <p className="note">Programme list from <a href="https://www.lpude.in/admissions/overview.php" target="_blank" rel="noopener">lpude.in</a>, checked on 22 Dec 2026. LPU decides admission, eligibility and fees. Confirm the current details on its website before you pay.</p></div>
    <Enquiry id="l" title="Ask about LPU distance education" about="LPU distance education" fields={[['prog', 'Programme', 'select', [...Object.values(LPU).flat(), 'Not sure yet'].map(x => [x, x])], ['qual', 'Last qualification', 'select', QUAL]]} message={v => `Programme: ${v.prog}. Last qualification: ${v.qual}.`} /></div></Page>;
}

const CodeBox = ({ value }) => <label htmlFor="code" style={{ flex: '1 1 240px', margin: 0 }}>Certificate code<input id="code" name="code" defaultValue={value} required autoComplete="off" autoCapitalize="characters" spellCheck="false" placeholder="CER-2026-XXXXXX" /></label>;
export function Verify() {
  const code = new URLSearchParams(useLocation().search).get('code') || '';
  const [r, setR] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const check = async c => {
    setBusy(true); setErr(''); setR(null);
    try { setR(await api('GET', '/verify/' + encodeURIComponent(c.trim().slice(0, 60)))); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  useEffect(() => { if (code.trim()) check(code); }, [code]); // a QR code opens this page with the code filled in
  return <Page title="Certificate verification" intro="Enter the certificate code printed on the certificate.">
    <form className="row" style={{ maxWidth: 680, alignItems: 'end' }} onSubmit={e => { const v = formData(e); if (v.code.trim()) check(v.code); }}><CodeBox key={code} value={code} /><button className="p" disabled={busy}>{busy ? 'Checking' : 'Verify certificate'}</button></form>
    <div aria-live="polite" style={{ marginTop: 20 }}><Err>{err}</Err>
      {r?.result === 'valid' && <div className="box ver" style={{ maxWidth: 680 }}><h2 className="ok">Certificate is valid</h2><Facts rows={[['Name', r.student_name], ['Registration number', r.reg_no], ['Course', r.course_name], ['Grade', r.grade], ['Certificate code', r.code], ['Issued', day(r.issued_on)]]} /><p style={{ margin: '14px 0 0' }}>Compare these details with the certificate you have.</p></div>}
      {r?.result === 'none' && <p className="bad">No certificate has been issued with the code {r.code}. Compare it with the certificate and try again.</p>}
      {r?.result === 'cancelled' && <p className="bad">The certificate {r.code} was cancelled and is not valid. Please contact us.</p>}
      {r?.result === 'format' && <p className="bad">This is not a certificate code. It starts with CER, then the year and 6 letters or numbers, like CER-2026-XXXXXX. The last 6 never include I, L, O, 0 or 1.</p>}</div></Page>;
}

export const Staff = () => <Page title="Our staff" intro="The people you will meet at the centre."><div className="svc">{useSite().staff.map(s => <section key={s.id}><h2 style={{ fontSize: 26, margin: 0 }}>{s.name}</h2><p style={{ fontWeight: 700, margin: '4px 0' }}>{s.role}</p><p style={{ margin: 0 }}>{s.about}</p></section>)}</div></Page>;
export function Gallery() {
  const { photos } = useSite();
  return <Page title="Gallery" intro="Photos of the centre, classes and events.">{photos.length ? <div className="gal">{photos.map(p => <figure key={p.id}><img src={'/photo/' + p.id} alt={p.caption} loading="lazy" /><figcaption>{p.caption}</figcaption></figure>)}</div> : <p>Photos are coming soon. You are welcome to visit the centre and see it yourself.</p>}</Page>;
}
export const About = () => <Page title="About us" intro="A single centre for learning and digital work."><div className="two"><div><h2>Who we are</h2><p>Saachi Skytrix Solutions offers computer courses, online form filling, printing, design, travel bookings and nanny training courses on Aliwal Road, Batala.</p><a className="btn" href="/staff">Meet our staff</a></div><div><h3>Our mission</h3><p>To teach practical job skills and complete everyday digital work correctly.</p><h3>Our vision</h3><p>To be the place local people turn to for skills and services.</p></div></div></Page>;
export function Contact() {
  const { site, courses } = useSite();
  return <Page title="Contact us" intro="Ask about a course or service and we will reply."><div className="two"><div><h2>Visit or call</h2><h3>Saachi Skytrix Solutions</h3>
    <Facts rows={[['Address', site.address], ['Phone', <a href={'tel:+' + waLink({ whatsapp: site.phone }, '').match(/\d+/)[0]}>{site.phone}</a>], ['WhatsApp', <WhatsApp className="">{site.whatsapp}</WhatsApp>], ['Email', <a href={'mailto:' + site.email}>{site.email}</a>], ['Timings', site.timings]]} />
    <p style={{ marginTop: 22 }}><a className="btn p" href={MAPS.directions} target="_blank" rel="noopener">Get directions</a></p></div>
    <Enquiry id="c" title="Send an enquiry" fields={[['about', 'I am interested in', 'select', [...SERVICES.map(s => s[0]), ...courses.map(c => c.name)].map(x => [x, x])], ['message', 'Message', 'area']]} /></div>
    <div style={{ marginTop: 44 }}><h2>Our location</h2><iframe className="gmap" src={MAPS.embed} title="Saachi Skytrix Solutions on Google Maps" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div></Page>;
}
export const Privacy = () => <Page title="Privacy" intro="What this website keeps and why."><h3>If you send an enquiry</h3><p>We keep your name, phone number and message so that we can answer you. We do not sell them.</p><h3>If you are a student</h3><p>We keep your name, phone number, course, attendance, fee payments, results and certificate. Only you and our staff can see them in the portal.</p><h3>Certificate checks</h3><p>Anyone who has your certificate code can see your name, registration number, course, grade and issue date.</p><h3>Cookies</h3><p>One cookie keeps you logged in to the portal. We do not use advertising cookies. Google Analytics counts visits to our public pages, such as which course pages are read, and uses its own cookies for this. It does not run on the student, admin or certificate checking pages. The map on the contact page comes from Google, which may set its own.</p><h3>Your choices</h3><p>To see, correct or remove your details, contact us at {useSite().site.email}. Some records, such as fee receipts, may have to be kept by law.</p></Page>;
export const NotFound = () => <Page title="Page not found" intro="The address may be old or typed wrongly."><a className="btn p" href="/">Go to the home page</a></Page>;

export function Footer() {
  const { site } = useSite();
  return <footer className="band deep" id="foot"><div className="in foot"><div><img src="/logo.png" alt="Saachi Skytrix Solutions" width="280" height="46" style={{ background: '#fff', padding: '10px 14px', borderRadius: 4, marginBottom: 12, height: 'auto' }} /><p>Computer education, digital services and nanny training.</p></div>
    <div><h3>Quick links</h3>{[['/services', 'Services'], ['/courses', 'Courses'], ['/lpu-distance-education', 'LPU distance education'], ['/nanny-training', 'Nanny training'], ['/verify', 'Certificate verification'], ['/staff', 'Our staff'], ['/privacy', 'Privacy']].map(([h, l]) => <a key={h} href={h}>{l}</a>)}</div>
    <div><h3>Contact</h3><p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{[site.address, site.phone, site.email].filter(Boolean).join('\n')}</p><a href="/contact">Send an enquiry</a></div></div></footer>;
}
