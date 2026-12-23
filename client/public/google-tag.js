// Starts Google Analytics. The server adds this file only to the public pages.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
{ const id = document.currentScript.dataset.id; if (!id.startsWith('GTM-')) gtag('config', id); }
