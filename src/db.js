import { DatabaseSync } from 'node:sqlite';
import { cairoLocalToUtc } from './format.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.SHEGHL_DB || path.join(DB_DIR, 'sheghl.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Every human-readable column carries an English twin so the English interface
// never falls back to Arabic copy.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','provider','client')),
  job_title TEXT NOT NULL DEFAULT '',
  job_title_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  provider_id INTEGER,
  client_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  icon TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  city_en TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT '',
  rating REAL NOT NULL DEFAULT 4.8,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  response_minutes INTEGER NOT NULL DEFAULT 45,
  verified INTEGER NOT NULL DEFAULT 1,
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  price_from REAL NOT NULL,
  delivery_days INTEGER NOT NULL DEFAULT 3,
  photo TEXT NOT NULL DEFAULT '',
  orders_count INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 4.8,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  city_en TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  company_en TEXT NOT NULL DEFAULT '',
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  budget REAL NOT NULL,
  deadline TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','in_progress','closed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS offers (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  price REAL NOT NULL,
  days INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  note_en TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('new','accepted','rejected')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  service_id INTEGER REFERENCES services(id),
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL,
  commission REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','in_progress','completed','cancelled')),
  progress INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  side TEXT NOT NULL CHECK (side IN ('client','provider')),
  body TEXT NOT NULL,
  body_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  method TEXT NOT NULL,
  method_en TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid','review')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  client_id INTEGER NOT NULL REFERENCES clients(id),
  rating INTEGER NOT NULL,
  body TEXT NOT NULL,
  body_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS disputes (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  reason TEXT NOT NULL,
  reason_en TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','review','closed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  value_en TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_services_cat ON services(category_id);
CREATE INDEX IF NOT EXISTS idx_services_provider ON services(provider_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_offers_project ON offers(project_id);
`;

export const SCHEMA_VERSION = 'sheghl-2026-12-29-v2';

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}
export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}
export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}
export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
export function getSettingEn(key, fallback = '') {
  const row = one('SELECT value_en FROM settings WHERE key = ?', key);
  return row && row.value_en ? row.value_en : getSetting(key, fallback);
}

export function isSeeded() {
  const t = one("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='services'");
  if (!t || t.n === 0) return false;
  const v = one("SELECT value FROM settings WHERE key = 'schema_version'");
  if (!v || v.value !== SCHEMA_VERSION) return false;
  return one('SELECT count(*) AS n FROM services').n > 0;
}

export function resetData() {
  const tables = ['disputes', 'reviews', 'payments', 'messages', 'offers', 'orders', 'projects', 'services', 'providers', 'clients', 'categories', 'users', 'settings'];
  for (const t of tables) {
    try { db.exec(`DROP TABLE IF EXISTS ${t}`); } catch { /* ignore */ }
  }
  db.exec(SCHEMA);
}

// ---- timestamp shape migration -------------------------------------------
// Timestamps used to be stored as Cairo wall-clock strings ('YYYY-MM-DD HH:MM:SS').
// They are UTC instants now, so the stored value is a real moment and every
// reader formats it in the office timezone. Idempotent: it only rewrites values
// that still match the naive shape, so running it on every boot is safe.
// SAFETY: this migration is safe to run on every boot only because it matches
// one exact shape. If a writer ever produces a different naive format (a 'T'
// separator, a milliseconds suffix, a date without a time), those rows stop
// matching and are silently left behind. Change the matcher with the writer.
const NAIVE_STAMP = /^(\d{4}-\d{2}-\d{2})[ ](\d{2}:\d{2}:\d{2})$/;

export function migrateTimestamps({ log = true } = {}) {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .all();
  let moved = 0;
  let unparsed = 0;
  for (const { name } of tables) {
    const cols = db.prepare(`PRAGMA table_info(${name})`).all().filter((c) => /_at$/.test(c.name));
    for (const col of cols) {
      const rows = db.prepare(`SELECT rowid AS rid, ${col.name} AS v FROM ${name} WHERE ${col.name} IS NOT NULL`).all();
      for (const row of rows) {
        const value = String(row.v).trim();
        const m = NAIVE_STAMP.exec(value);
        if (!m) {
          // an ISO instant, a bare date, or something we do not recognise: leave it
          if (value && !/Z$|[+-]\d{2}:\d{2}$/.test(value) && /\d{2}:\d{2}/.test(value)) unparsed += 1;
          continue;
        }
        const iso = cairoLocalToUtc(`${m[1]} ${m[2]}`);
        if (!iso) { unparsed += 1; continue; }
        db.prepare(`UPDATE ${name} SET ${col.name} = ? WHERE rowid = ?`).run(iso, row.rid);
        moved += 1;
      }
    }
  }
  if (log) console.log(`[timestamps] rewrote ${moved} rows to UTC instants, left ${unparsed} unparsed`);
  return { moved, unparsed };
}

migrateTimestamps();
