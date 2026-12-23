import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config, ROOT } from './config.js';
import { schema } from './schema.js';

export let pool;
async function connect() {
  let problem;
  for (const choice of config.databases) {
    pool = mysql.createPool({ ...choice, connectionLimit: 8, dateStrings: true, decimalNumbers: true, charset: 'utf8mb4' });
    try { await pool.query('SELECT 1'); return; }
    catch (e) { problem ??= e; await pool.end().catch(() => {}); }
  }
  throw problem;
}

// Always use ? placeholders for values. Never join user input into the SQL text.
export const q = async (sql, params = [], c = pool) => (await c.query(sql, params))[0];
export const one = async (sql, params, c) => (await q(sql, params, c))[0];

export async function tx(work) {
  const c = await pool.getConnection();
  try { await c.beginTransaction(); const r = await work(c); await c.commit(); return r; }
  catch (e) { await c.rollback(); throw e; }
  finally { c.release(); }
}

// Gives the next registration or receipt number. Two people saving together can never get the same one.
export async function nextNumber(name, c) {
  await q('UPDATE counters SET value = LAST_INSERT_ID(value + 1) WHERE name = ?', [name], c);
  return (await one('SELECT LAST_INSERT_ID() AS n', [], c)).n;
}

export async function prepareDatabase() {
  await connect();
  for (const sql of schema) await q(sql);
  if (await one('SELECT 1 AS x FROM settings WHERE k = ?', ['seeded'])) return;
  const seed = JSON.parse(await fs.readFile(path.join(ROOT, 'server/seed-data.json'), 'utf8'));
  await tx(async c => {
    for (const [i, x] of seed.courses.entries())
      await q('INSERT INTO courses (slug,name,section,duration,fee,topics,syllabus,sort) VALUES (?)', [[x.slug, x.name, x.section, x.duration, x.fee, x.topics, x.syllabus, (i + 1) * 10]], c);
    for (const [i, x] of seed.staff.entries())
      await q('INSERT INTO staff (name,role,about,sort) VALUES (?)', [[x.name, x.role, x.about, (i + 1) * 10]], c);
    for (const [k, v] of Object.entries({ ...seed.settings, lpu_deadline: '2026-12-26', seeded: '1' }))
      await q('INSERT INTO settings (k,v) VALUES (?)', [[k, v]], c);
    await q("INSERT INTO counters (name,value) VALUES ('student',1000),('receipt',500)", [], c);
  });
  console.log('Database prepared with your courses, staff and contact details.');
}
