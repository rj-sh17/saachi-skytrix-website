import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { Site, Toast } from './lib.jsx';
import { isPrivate, meta } from './meta.js';
import * as P from './public.jsx';
import { AdminPortal } from './admin.jsx';
import { StudentPortal } from './student.jsx';
import { Login, Setup } from './login.jsx';
import { PrintCertificate, PrintReceipt } from './print.jsx';

const MENU = [['/', 'Home'], ['/services', 'Services'], ['/courses', 'Courses'], ['/nanny-training', 'Nanny training'], ['/verify', 'Verification'], ['/staff', 'Our staff'], ['/gallery', 'Gallery'], ['/about', 'About'], ['/contact', 'Contact']];

class Guard extends Component {
  state = {};
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <main className="band"><div className="in"><h1>This page has a problem</h1><p>Please reload the page. If it happens again, call us.</p></div></main> : this.props.children; }
}

function Header({ portal, path }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return <header id="top"><div className="in">
    <a className="logo" href="/"><img src="/logo.png" width="1000" height="165" style={{ height: 'auto' }} alt="Saachi Skytrix Solutions, Your Gateway to IT Excellence" /></a>
    {portal ? <nav id="nav"><a className="keep btn" href="/">Back to website</a></nav> : <>
      <button id="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>Menu</button>
      <nav id="nav" className={open ? 'open' : ''}>
        {MENU.map(([h, l]) => <a key={h} href={h} aria-current={path === h ? 'page' : undefined}>{l}</a>)}
        <a className="btn" href="/student">Student login</a><a className="btn" href="/admin">Admin login</a>
      </nav></>}
  </div></header>;
}

export default function App({ data }) {
  const { pathname, hash } = useLocation(), navigate = useNavigate();
  const path = pathname.replace(/(.)\/+$/, '$1');
  const portal = /^\/(admin|student)\/./.test(path) || path.startsWith('/print');
  const [toast, setToast] = useState(''), timer = useRef(), first = useRef(true);
  const say = useMemo(() => m => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 4000); }, []);

  useEffect(() => {
    if (!first.current) { document.title = meta(path, data, '').title; if (!hash) scrollTo(0, 0); }
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    first.current = false;
  }, [path, hash]);

  // Lets ordinary links change the page without a full reload.
  const click = e => {
    const a = e.target.closest?.('a'), href = a?.getAttribute('href');
    if (!href?.startsWith('/') || href.startsWith('/api') || a.getAttribute('target') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    if (isPrivate(href) !== isPrivate(path)) return; // a full page load here keeps Google Analytics out of the private pages
    e.preventDefault(); navigate(href);
  };
  return <Site.Provider value={data}><Toast.Provider value={say}><div onClick={click} className={portal ? 'portal' : ''}>
    <Header portal={portal} path={path} />
    <Guard key={path.split('/')[1]}><Routes>
      <Route path="/" element={<P.Home />} />
      <Route path="/services" element={<P.Services />} />
      <Route path="/courses" element={<P.Courses />} />
      <Route path="/courses/:slug" element={<P.Course />} />
      <Route path="/nanny-training" element={<P.Nanny />} />
      <Route path="/lpu-distance-education" element={<P.Lpu />} />
      <Route path="/verify" element={<P.Verify />} />
      <Route path="/staff" element={<P.Staff />} />
      <Route path="/gallery" element={<P.Gallery />} />
      <Route path="/about" element={<P.About />} />
      <Route path="/contact" element={<P.Contact />} />
      <Route path="/privacy" element={<P.Privacy />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/admin" element={<Login role="admin" />} />
      <Route path="/student" element={<Login role="student" />} />
      <Route path="/admin/:tab" element={<AdminPortal />} />
      <Route path="/student/:tab" element={<StudentPortal />} />
      <Route path="/print/receipt/:id" element={<PrintReceipt />} />
      <Route path="/print/certificate/:id" element={<PrintCertificate />} />
      <Route path="*" element={<P.NotFound />} />
    </Routes></Guard>
    {!portal && <P.Footer />}
    {toast && <div id="toast" role="status">{toast}</div>}
  </div></Toast.Provider></Site.Provider>;
}
