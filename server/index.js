import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { config, isHttps, ROOT } from './config.js';
import { one, prepareDatabase, q } from './db.js';
import { api, publicData } from './api.js';

const DIST = path.join(ROOT, 'dist');
const template = fs.readFileSync(path.join(DIST, 'client/index.html'), 'utf8');
const { render } = await import(pathToFileURL(path.join(DIST, 'server/entry-server.js')).href);

const app = express();
app.set('trust proxy', 1); // the host's own proxy sits in front of the website
app.disable('x-powered-by');
app.use(helmet({
  hsts: isHttps,
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'", 'https://*.googletagmanager.com'], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:', 'https://*.google-analytics.com', 'https://*.googletagmanager.com'],
    connectSrc: ["'self'", 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'],
    fontSrc: ["'self'", 'data:'], frameSrc: ['https://www.google.com'], frameAncestors: ["'none'"], upgradeInsecureRequests: isHttps ? [] : null,
  } },
}));
app.use(compression());
app.use('/api', api);

app.get('/photo/:id', async (req, res) => {
  const p = /^\d{1,9}$/.test(req.params.id) && await one('SELECT data FROM photos WHERE id=?', [req.params.id]);
  if (!p) return res.sendStatus(404);
  res.set('Cache-Control', 'public, max-age=86400').type('image/jpeg').send(p.data);
});
app.get('/robots.txt', (_req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /student\nDisallow: /print\nSitemap: ${config.publicUrl}/sitemap.xml\n`));
app.get('/sitemap.xml', async (_req, res) => {
  const pages = ['', '/services', '/courses', '/nanny-training', '/lpu-distance-education', '/verify', '/staff', '/gallery', '/about', '/contact', '/privacy'];
  const courses = (await q('SELECT slug FROM courses ORDER BY sort')).map(c => '/courses/' + c.slug);
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages, ...courses].map(p => `<url><loc>${config.publicUrl}${p}</loc></url>`).join('')}</urlset>`);
});
app.use('/assets', express.static(path.join(DIST, 'client/assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(path.join(DIST, 'client'), { index: false, maxAge: '1d' }));

// Every page is drawn on the server first, so Google and slow phones get the full text at once.
app.use(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.sendStatus(405);
  const data = await publicData();
  const { html, head, status } = render(req.originalUrl, data, config.publicUrl);
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  res.status(status).set('Cache-Control', 'no-cache').type('html')
    .send(template.replace('<!--head-->', () => head).replace('<!--app-->', () => html).replace('<!--data-->', () => `<script id="data" type="application/json">${json}</script>`));
});
app.use((err, _req, res, _next) => { if (!(err.status < 500)) console.error(err); res.status(err.status || 500).type('text').send(err.status < 500 ? 'Page not found.' : 'The website has a problem. Please try again in a minute.'); });

try { await prepareDatabase(); }
catch (e) { console.error('Could not open the database. Check DATABASE_URL, or DB_HOST, DB_USER, DB_PASSWORD and DB_NAME.\n', e.message); process.exit(1); }
if (isHttps && config.setupKey.length < 12 && !(await one("SELECT id FROM users WHERE role='admin' LIMIT 1"))) console.warn('No admin yet: set SETUP_KEY, then open /setup.');
app.listen(config.port, () => console.log(`Website running on port ${config.port}`));
