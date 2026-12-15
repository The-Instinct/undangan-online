'use strict';

/* ============================================================
   APLIKASI ADMIN UNDANGAN
   ------------------------------------------------------------
   Satu proses Node.js tanpa framework:
   - menyajikan undangan (index.html + app.js + styles.css),
     dengan content.js diambil langsung dari database SQLite;
   - menyajikan halaman admin berpassword untuk mengubah isi;
   - menerima upload foto;
   - bisa menulis content.js kembali ke folder situs.
   ============================================================ */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');

/* ---------------- .env ---------------- */

function loadEnvFile(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return;
  }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.join(__dirname, '.env'));

/* ---------------- Konfigurasi ---------------- */

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const SITE_DIR = process.env.SITE_DIR
  ? path.resolve(process.env.SITE_DIR)
  : path.join(__dirname, '..');
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(SITE_DIR, 'uploads');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_HOURS = Math.max(1, Number(process.env.SESSION_HOURS || 12));
const COOKIE_SECURE = /^(1|true|yes)$/i.test(process.env.COOKIE_SECURE || '');
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_JSON_BYTES = 2 * 1024 * 1024;

const store = require('./db');
const { loadSeedDoc } = require('./seed');

if (!ADMIN_PASSWORD) {
  console.error('');
  console.error('ADMIN_PASSWORD belum diisi.');
  console.error('');
  console.error('Buat file app/.env (salin dari app/.env.example) dan isi:');
  console.error('  ADMIN_PASSWORD=password-rahasiamu');
  console.error('');
  console.error('Atau jalankan langsung: ADMIN_PASSWORD=rahasia npm start');
  console.error('');
  process.exit(1);
}

const db = store.open();
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* Isi database otomatis dari content.js saat pertama kali dijalankan. */
if (store.isEmpty(db)) {
  try {
    const { doc, source } = loadSeedDoc();
    store.writeDoc(db, doc);
    store.setMeta(db, 'seeded_at', new Date().toISOString());
    console.log('Database diisi dari ' + source);
  } catch (error) {
    console.warn('Database kosong dan pengisian otomatis gagal: ' + error.message);
  }
}

/* ---------------- Utilitas ---------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({ 'X-Content-Type-Options': 'nosniff' }, headers || {}));
  res.end(body);
}

function sendJson(res, status, data) {
  send(res, status, JSON.stringify(data), {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
}

function sendText(res, status, text) {
  send(res, status, text, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
}

function sendFile(res, filePath, options) {
  const opts = options || {};
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;

  const ext = path.extname(filePath).toLowerCase();
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': opts.cache || 'no-cache'
  };
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Isi permintaan terlalu besar.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, limit) {
  const buffer = await readBody(req, limit || MAX_JSON_BYTES);
  if (!buffer.length) return {};
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    throw Object.assign(new Error('Format JSON tidak valid.'), { status: 400 });
  }
}

function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

/* ---------------- Sesi login ---------------- */

function signSession(expiresAt) {
  return crypto.createHmac('sha256', SESSION_SECRET).update('admin:' + expiresAt).digest('hex');
}

function createSessionToken() {
  const expiresAt = Date.now() + SESSION_HOURS * 3600 * 1000;
  return expiresAt + '.' + signSession(expiresAt);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

function isAuthed(req) {
  const token = parseCookies(req).sid;
  if (!token) return false;
  const dot = token.indexOf('.');
  if (dot === -1) return false;
  const expiresAt = Number(token.slice(0, dot));
  const signature = token.slice(dot + 1);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = signSession(expiresAt);
  if (signature.length !== expected.length) return false;
  return safeEqual(signature, expected);
}

function setSessionCookie(res, token) {
  const parts = [
    'sid=' + token,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + SESSION_HOURS * 3600
  ];
  if (COOKIE_SECURE) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

/* Pembatas percobaan login: 8 kali gagal per 15 menit per alamat IP. */
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 8;

function loginBlocked(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginAttempts.delete(ip);
    return false;
  }
  return entry.count >= LOGIN_MAX;
}

function noteLoginFailure(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, first: Date.now() });
    return;
  }
  entry.count += 1;
}

/* ---------------- Unggah foto ---------------- */

function sniffImage(buffer) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png';
  if (buffer.length > 12 && buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buffer.length > 4 && buffer.slice(0, 3).toString('ascii') === 'GIF') return 'gif';
  if (buffer.length > 12 && buffer.slice(4, 8).toString('ascii') === 'ftyp' && /^avi[fs]$/.test(buffer.slice(8, 12).toString('ascii'))) return 'avif';
  return null;
}

function handleUpload(body) {
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  const match = /^data:image\/[a-zA-Z0-9.+-]+;base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match) {
    throw Object.assign(new Error('Data gambar tidak dikenali.'), { status: 400 });
  }
  const buffer = Buffer.from(match[1].replace(/\s/g, ''), 'base64');
  if (!buffer.length) throw Object.assign(new Error('Gambar kosong.'), { status: 400 });
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw Object.assign(new Error('Gambar lebih dari 8 MB. Perkecil dulu.'), { status: 413 });
  }
  const ext = sniffImage(buffer);
  if (!ext) {
    throw Object.assign(new Error('File bukan gambar JPG, PNG, WEBP, GIF, atau AVIF.'), { status: 400 });
  }
  const name = 'img-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex') + '.' + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);
  return { path: 'uploads/' + name, bytes: buffer.length };
}

/* ---------------- API ---------------- */

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  if (method === 'POST') {
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = 'x';
      }
      if (originHost !== req.headers.host) {
        return sendJson(res, 403, { error: 'Asal permintaan tidak dikenal.' });
      }
    }
  }

  if (pathname === '/api/login' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    if (loginBlocked(ip)) {
      return sendJson(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });
    }
    const body = await readJson(req);
    if (!body.password || !safeEqual(body.password, ADMIN_PASSWORD)) {
      noteLoginFailure(ip);
      return sendJson(res, 401, { error: 'Password salah.' });
    }
    loginAttempts.delete(ip);
    setSessionCookie(res, createSessionToken());
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/session' && method === 'GET') {
    return sendJson(res, 200, {
      authed: isAuthed(req),
      siteDir: SITE_DIR,
      uploadDir: UPLOAD_DIR,
      dbFile: store.DB_FILE,
      hasContentJs: fs.existsSync(path.join(SITE_DIR, 'content.js')),
      stats: store.stats(db)
    });
  }

  if (pathname === '/api/logout' && method === 'POST') {
    clearSessionCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  if (!isAuthed(req)) {
    return sendJson(res, 401, { error: 'Sesi berakhir. Silakan masuk lagi.' });
  }

  if (pathname === '/api/data' && method === 'GET') {
    return sendJson(res, 200, { doc: store.readDoc(db), stats: store.stats(db) });
  }

  if (pathname === '/api/data' && method === 'POST') {
    const body = await readJson(req);
    const saved = store.writeDoc(db, body.doc || {});
    return sendJson(res, 200, {
      ok: true,
      doc: saved.doc,
      updatedAt: saved.updatedAt,
      stats: store.stats(db)
    });
  }

  if (pathname === '/api/upload' && method === 'POST') {
    const body = await readJson(req, MAX_UPLOAD_BYTES + 1024 * 1024);
    const result = handleUpload(body);
    return sendJson(res, 200, Object.assign({ ok: true }, result));
  }

  if (pathname === '/api/export' && method === 'GET') {
    const text = store.toContentJs(store.readDoc(db));
    return send(res, 200, text, {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Content-Disposition': 'attachment; filename="content.js"',
      'Cache-Control': 'no-store'
    });
  }

  if (pathname === '/api/export' && method === 'POST') {
    const text = store.toContentJs(store.readDoc(db));
    const target = path.join(SITE_DIR, 'content.js');
    fs.writeFileSync(target, text);
    return sendJson(res, 200, { ok: true, path: target, bytes: Buffer.byteLength(text) });
  }

  return sendJson(res, 404, { error: 'Alamat API tidak dikenal.' });
}

/* ---------------- Penanganan permintaan ---------------- */

const ROOT_ASSETS = new Set(['styles.css', 'app.js', 'index.html']);
const IMAGE_AT_ROOT = /^\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|gif|svg|ico)$/i;

function handleRequest(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return sendText(res, 400, 'Alamat tidak valid.');
  }

  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname).catch((error) => {
      const status = error.status || 500;
      if (status >= 500) console.error(error);
      sendJson(res, status, { error: error.message || 'Terjadi kesalahan.' });
    });
    return;
  }

  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    return sendText(res, 405, 'Metode tidak didukung.');
  }

  if (pathname === '/' || pathname === '/index.html') {
    if (sendFile(res, path.join(SITE_DIR, 'index.html'))) return;
    return sendText(res, 500, 'index.html tidak ditemukan di ' + SITE_DIR);
  }

  if (pathname === '/content.js') {
    const text = store.toContentJs(store.readDoc(db));
    return send(res, 200, text, {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-store'
    });
  }

  if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin/index.html') {
    if (sendFile(res, path.join(__dirname, 'public', 'admin.html'))) return;
    return sendText(res, 500, 'Halaman admin tidak ditemukan.');
  }

  if (pathname === '/admin/admin.css' || pathname === '/admin/admin.js') {
    const file = path.join(__dirname, 'public', path.basename(pathname));
    if (sendFile(res, file)) return;
    return sendText(res, 404, 'Tidak ditemukan.');
  }

  if (pathname === '/favicon.ico') {
    const icon = path.join(SITE_DIR, 'favicon.ico');
    if (sendFile(res, icon, { cache: 'public, max-age=3600' })) return;
    res.writeHead(204);
    return res.end();
  }

  if (pathname.startsWith('/uploads/')) {
    const name = path.basename(pathname);
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('.')) {
      return sendText(res, 404, 'Tidak ditemukan.');
    }
    if (sendFile(res, path.join(UPLOAD_DIR, name), { cache: 'public, max-age=300' })) return;
    return sendText(res, 404, 'Foto tidak ditemukan.');
  }

  const asset = pathname.slice(1);
  if (ROOT_ASSETS.has(asset)) {
    if (sendFile(res, path.join(SITE_DIR, asset))) return;
    return sendText(res, 404, 'Tidak ditemukan.');
  }

  if (IMAGE_AT_ROOT.test(pathname)) {
    if (sendFile(res, path.join(SITE_DIR, asset), { cache: 'public, max-age=300' })) return;
    return sendText(res, 404, 'Foto tidak ditemukan.');
  }

  return sendText(res, 404, 'Halaman tidak ditemukan.');
}

const server = http.createServer((req, res) => {
  try {
    handleRequest(req, res);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: 'Terjadi kesalahan di server.' });
  }
});

server.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' ? 'localhost' : HOST;
  console.log('');
  console.log('  Undangan  : http://' + shown + ':' + PORT + '/');
  console.log('  Admin     : http://' + shown + ':' + PORT + '/admin');
  console.log('  Situs     : ' + SITE_DIR);
  console.log('  Database  : ' + store.DB_FILE);
  console.log('  Foto      : ' + UPLOAD_DIR);
  console.log('');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    try {
      db.close();
    } catch {
      /* abaikan */
    }
    process.exit(0);
  });
}
