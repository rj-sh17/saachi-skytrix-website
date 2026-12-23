// Draws a page as plain HTML on the server and works out its title for Google.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App.jsx';
import { isPrivate, meta } from './meta.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function render(url, data, site) {
  const path = url.split('?')[0].replace(/(.)\/+$/, '$1');
  const m = meta(path, data, site);
  const id = isPrivate(path) ? '' : data.site.google_tag;
  const tag = id ? `<script src="/google-tag.js" data-id="${esc(id)}"></script>\n<script async src="https://www.googletagmanager.com/${id.startsWith('GTM-') ? 'gtm.js' : 'gtag/js'}?id=${esc(id)}"></script>\n` : '';
  const head = `${tag}<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.description)}">
${m.private || m.status === 404 ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(site + (path === '/' ? '' : path))}">`}
<meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.description)}"><meta property="og:image" content="${esc(site)}/logo.png"><meta property="og:type" content="website">
${m.schema ? `<script type="application/ld+json">${JSON.stringify(m.schema).replace(/</g, '\\u003c')}</script>` : ''}`;
  return { html: renderToString(<StaticRouter location={url}><App data={data} /></StaticRouter>), head, status: m.status || 200 };
}
