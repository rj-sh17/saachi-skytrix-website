// Reads settings from a .env file (on your computer) or from the hosting panel's environment variables.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* no .env file: the host supplies the values */ }

const e = process.env;

// The database details come either from DATABASE_URL, which Hostinger adds by itself, or from the separate DB_ values.
// Returns the ways to connect, in the order to try them.
function databaseChoices() {
  const m = (e.DATABASE_URL || '').trim().match(/^mysql2?:\/\/([^:@/]+):(.*)@([^@/:?]+)(?::(\d+))?\/([^?]+)/);
  const decode = v => { try { return decodeURIComponent(v); } catch { return v; } };
  const found = m ? [...new Set([decode(m[2]), m[2]])].map(password => ({ user: decode(m[1]), password, host: m[3], port: Number(m[4]) || 3306, database: decode(m[5]) })) : [];
  if (e.DB_USER || !m) found.push({ host: e.DB_HOST || '127.0.0.1', port: Number(e.DB_PORT) || 3306, user: e.DB_USER, password: e.DB_PASSWORD, database: e.DB_NAME });
  // "localhost" and 127.0.0.1 are the same computer, but some hosts accept only one of them.
  const twin = { localhost: '127.0.0.1', '127.0.0.1': 'localhost' };
  return found.flatMap(d => twin[d.host] ? [d, { ...d, host: twin[d.host] }] : [d]);
}
export const config = {
  port: Number(e.PORT) || 3000,
  publicUrl: (e.PUBLIC_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  setupKey: e.SETUP_KEY || '',
  databases: databaseChoices(),
  mail: {
    host: e.SMTP_HOST, port: Number(e.SMTP_PORT) || 465,
    user: e.SMTP_USER, pass: e.SMTP_PASSWORD, to: e.ENQUIRY_EMAIL,
  },
};
export const isHttps = config.publicUrl.startsWith('https://');
