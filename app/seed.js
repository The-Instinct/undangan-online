'use strict';

/* Mengisi database dari content.js yang sekarang dipakai situs.
   Dipakai sekali saat aplikasi pertama kali dijalankan, atau manual:
     npm run seed        (hanya kalau database masih kosong)
     npm run seed -- --force   (timpa database dengan isi content.js)
*/

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { normalizeDoc } = require('./normalize');

const SITE_DIR = process.env.SITE_DIR
  ? path.resolve(process.env.SITE_DIR)
  : path.join(__dirname, '..');

function loadContentFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: file, timeout: 2000 });
  const data = sandbox.window && sandbox.window.UNDANGAN;
  if (!data || typeof data !== 'object') {
    throw new Error('Tidak menemukan window.UNDANGAN di ' + file);
  }
  return data;
}

function loadSeedDoc() {
  const siteContent = path.join(SITE_DIR, 'content.js');
  const bundled = path.join(__dirname, 'seed.json');

  if (fs.existsSync(siteContent)) {
    return { doc: normalizeDoc(loadContentFile(siteContent)), source: siteContent };
  }
  if (fs.existsSync(bundled)) {
    return { doc: normalizeDoc(JSON.parse(fs.readFileSync(bundled, 'utf8'))), source: bundled };
  }
  throw new Error('Tidak ada content.js di ' + SITE_DIR + ' maupun seed.json di folder app/.');
}

module.exports = { loadSeedDoc, loadContentFile };

if (require.main === module) {
  const force = process.argv.includes('--force');
  const store = require('./db');
  const db = store.open();

  if (!force && !store.isEmpty(db)) {
    console.log('Database sudah berisi data. Tidak ada yang diubah.');
    console.log('Pakai "npm run seed -- --force" kalau memang ingin menimpanya.');
    process.exit(0);
  }

  const { doc, source } = loadSeedDoc();
  store.writeDoc(db, doc);
  store.setMeta(db, 'seeded_at', new Date().toISOString());
  console.log('Database diisi dari: ' + source);
  console.log('File database: ' + store.DB_FILE);
  process.exit(0);
}
