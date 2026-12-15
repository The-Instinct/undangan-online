'use strict';

/* Lapisan database SQLite.
   Semua isi undangan disimpan di sini, bukan lagi di content.js. */

const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { normalizeDoc } = require('./normalize');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'undangan.db');

/* Daftar kolom tunggal (satu nilai per baris di tabel settings). */
const SCALARS = [
  ['meta.title', ['meta', 'title']],
  ['meta.description', ['meta', 'description']],
  ['cover.eyebrow', ['cover', 'eyebrow']],
  ['cover.brideNick', ['cover', 'brideNick']],
  ['cover.groomNick', ['cover', 'groomNick']],
  ['cover.dateText', ['cover', 'dateText']],
  ['cover.photo', ['cover', 'photo']],
  ['cover.openLabel', ['cover', 'openLabel']],
  ['quote.text', ['quote', 'text']],
  ['quote.source', ['quote', 'source']],
  ['countdown.target', ['countdown', 'target']],
  ['countdown.label', ['countdown', 'label']],
  ['gift.note', ['gift', 'note']],
  ['gift.address.label', ['gift', 'address', 'label']],
  ['gift.address.text', ['gift', 'address', 'text']],
  ['rsvp.whatsapp', ['rsvp', 'whatsapp']],
  ['rsvp.note', ['rsvp', 'note']],
  ['rsvp.messageTemplate', ['rsvp', 'messageTemplate']],
  ['closing.text', ['closing', 'text']],
  ['closing.thanks', ['closing', 'thanks']],
  ['closing.signature', ['closing', 'signature']]
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS people (
  role      TEXT PRIMARY KEY CHECK (role IN ('bride', 'groom')),
  nick      TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  parents   TEXT NOT NULL DEFAULT '',
  photo     TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS events (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  name           TEXT NOT NULL DEFAULT '',
  date_text      TEXT NOT NULL DEFAULT '',
  time_text      TEXT NOT NULL DEFAULT '',
  place          TEXT NOT NULL DEFAULT '',
  address        TEXT NOT NULL DEFAULT '',
  maps_url       TEXT NOT NULL DEFAULT '',
  calendar_start TEXT NOT NULL DEFAULT '',
  calendar_end   TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS story (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  date_text  TEXT NOT NULL DEFAULT '',
  title      TEXT NOT NULL DEFAULT '',
  body       TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS gallery (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  src        TEXT NOT NULL DEFAULT '',
  caption    TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS gift_accounts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  bank       TEXT NOT NULL DEFAULT '',
  number     TEXT NOT NULL DEFAULT '',
  holder     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);
`;

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

function isEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM settings').get();
  return !row || row.n === 0;
}

function readDoc(db) {
  const map = new Map();
  for (const row of db.prepare('SELECT key, value FROM settings').all()) {
    map.set(row.key, row.value);
  }

  const doc = {
    meta: {},
    cover: {},
    quote: {},
    couple: { bride: {}, groom: {} },
    countdown: {},
    events: [],
    story: [],
    gallery: [],
    gift: { note: '', accounts: [], address: {} },
    rsvp: {},
    closing: {}
  };

  for (const [key, parts] of SCALARS) {
    let target = doc;
    for (let i = 0; i < parts.length - 1; i += 1) target = target[parts[i]];
    target[parts[parts.length - 1]] = map.get(key) || '';
  }

  for (const row of db.prepare('SELECT role, nick, full_name, parents, photo, instagram FROM people').all()) {
    if (!doc.couple[row.role]) continue;
    doc.couple[row.role] = {
      nick: row.nick,
      full: row.full_name,
      parents: row.parents,
      photo: row.photo,
      instagram: row.instagram
    };
  }

  doc.events = db.prepare(
    'SELECT name, date_text, time_text, place, address, maps_url, calendar_start, calendar_end FROM events ORDER BY sort_order, id'
  ).all().map((row) => ({
    name: row.name,
    dateText: row.date_text,
    timeText: row.time_text,
    place: row.place,
    address: row.address,
    mapsUrl: row.maps_url,
    calendarStart: row.calendar_start,
    calendarEnd: row.calendar_end
  }));

  doc.story = db.prepare(
    'SELECT date_text, title, body FROM story ORDER BY sort_order, id'
  ).all().map((row) => ({ date: row.date_text, title: row.title, text: row.body }));

  doc.gallery = db.prepare(
    'SELECT src, caption FROM gallery ORDER BY sort_order, id'
  ).all().map((row) => ({ src: row.src, caption: row.caption }));

  doc.gift.accounts = db.prepare(
    'SELECT bank, number, holder FROM gift_accounts ORDER BY sort_order, id'
  ).all().map((row) => ({ bank: row.bank, number: row.number, holder: row.holder }));

  return normalizeDoc(doc);
}

function writeDoc(db, input) {
  const doc = normalizeDoc(input);
  const now = new Date().toISOString();

  const upsertSetting = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const upsertPerson = db.prepare(`
    INSERT INTO people (role, nick, full_name, parents, photo, instagram)
    VALUES (@role, @nick, @full, @parents, @photo, @instagram)
    ON CONFLICT(role) DO UPDATE SET
      nick = excluded.nick, full_name = excluded.full_name, parents = excluded.parents,
      photo = excluded.photo, instagram = excluded.instagram
  `);
  const insertEvent = db.prepare(`
    INSERT INTO events (sort_order, name, date_text, time_text, place, address, maps_url, calendar_start, calendar_end)
    VALUES (@sort, @name, @dateText, @timeText, @place, @address, @mapsUrl, @calendarStart, @calendarEnd)
  `);
  const insertStory = db.prepare(
    'INSERT INTO story (sort_order, date_text, title, body) VALUES (@sort, @date, @title, @text)'
  );
  const insertGallery = db.prepare(
    'INSERT INTO gallery (sort_order, src, caption) VALUES (@sort, @src, @caption)'
  );
  const insertAccount = db.prepare(
    'INSERT INTO gift_accounts (sort_order, bank, number, holder) VALUES (@sort, @bank, @number, @holder)'
  );
  const setMeta = db.prepare(
    'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );

  const run = db.transaction(() => {
    for (const [key, parts] of SCALARS) {
      let value = doc;
      for (const part of parts) value = value[part];
      upsertSetting.run(key, String(value == null ? '' : value));
    }

    upsertPerson.run(Object.assign({ role: 'bride' }, doc.couple.bride));
    upsertPerson.run(Object.assign({ role: 'groom' }, doc.couple.groom));

    db.prepare('DELETE FROM events').run();
    doc.events.forEach((item, index) => insertEvent.run(Object.assign({ sort: index }, item)));

    db.prepare('DELETE FROM story').run();
    doc.story.forEach((item, index) => insertStory.run(Object.assign({ sort: index }, item)));

    db.prepare('DELETE FROM gallery').run();
    doc.gallery.forEach((item, index) => insertGallery.run(Object.assign({ sort: index }, item)));

    db.prepare('DELETE FROM gift_accounts').run();
    doc.gift.accounts.forEach((item, index) => insertAccount.run(Object.assign({ sort: index }, item)));

    setMeta.run('updated_at', now);
  });

  run();
  return { doc, updatedAt: now };
}

function getMeta(db, key) {
  const row = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setMeta(db, key, value) {
  db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function stats(db) {
  return {
    events: db.prepare('SELECT COUNT(*) AS n FROM events').get().n,
    story: db.prepare('SELECT COUNT(*) AS n FROM story').get().n,
    gallery: db.prepare('SELECT COUNT(*) AS n FROM gallery').get().n,
    accounts: db.prepare('SELECT COUNT(*) AS n FROM gift_accounts').get().n,
    updatedAt: getMeta(db, 'updated_at'),
    seededAt: getMeta(db, 'seeded_at')
  };
}

/* Mengubah isi database menjadi file content.js yang dipakai situs statis. */
const CONTENT_HEADER = `/* ============================================================
   FILE KONTEN UNDANGAN (DIHASILKAN OTOMATIS)
   ------------------------------------------------------------
   File ini dibuat oleh aplikasi admin di folder app/.
   Jangan diedit manual di sini: perubahan akan tertimpa saat kamu
   menekan "Tulis content.js" di halaman admin.

   Untuk mengubah isi undangan, buka halaman admin aplikasi.
   ============================================================ */

`;

function toContentJs(doc) {
  return CONTENT_HEADER + 'window.UNDANGAN = ' + JSON.stringify(normalizeDoc(doc), null, 2) + ';\n';
}

module.exports = {
  open,
  isEmpty,
  readDoc,
  writeDoc,
  getMeta,
  setMeta,
  stats,
  toContentJs,
  DB_FILE,
  DATA_DIR
};
