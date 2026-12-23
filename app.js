// Startup file for cPanel hosting such as Namecheap, which cannot start server/index.js directly.
import('./server/index.js').catch(e => { console.error(e); process.exit(1); });
