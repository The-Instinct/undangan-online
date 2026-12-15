# Aplikasi Admin Undangan (Node.js + SQLite)

Halaman admin berpassword untuk mengubah seluruh isi undangan tanpa menyentuh kode.
Semua data disimpan di database SQLite, dan undangan membaca isinya langsung dari database itu.

Situs statis di GitHub Pages tetap jalan seperti biasa. Aplikasi ini pelengkap, bukan pengganti.

## Isi folder

| File | Untuk apa |
| --- | --- |
| `server.js` | Server: menyajikan undangan, halaman admin, API, dan upload foto. |
| `db.js` | Skema database dan fungsi baca/tulis isi undangan. |
| `normalize.js` | Pembersih data sebelum masuk database. |
| `seed.js`, `seed.json` | Isi awal database (diambil dari `content.js`). |
| `public/admin.html`, `admin.css`, `admin.js` | Halaman admin. |
| `data/` | File database. Dibuat otomatis, tidak masuk git. |
| `.env.example` | Contoh konfigurasi. Salin jadi `.env`. |

## Yang dibutuhkan

- Node.js 18 atau lebih baru (disarankan 20 LTS). Cek dengan `node -v`.
- Tidak perlu database server terpisah. SQLite tertanam di dalam aplikasi.

## Pasang dan jalankan

```bash
cd app
npm install
cp .env.example .env      # Windows: copy .env.example .env
# buka .env, isi ADMIN_PASSWORD
npm start
```

Lalu buka:

- Undangan: `http://localhost:3000/`
- Admin: `http://localhost:3000/admin`

Saat pertama dijalankan, database dibuat di `app/data/undangan.db` dan otomatis diisi dari
`content.js` yang sekarang dipakai situs. Jadi tidak ada isi yang hilang.

## Yang bisa diubah dari halaman admin

| Bagian | Isinya |
| --- | --- |
| Layar pembuka | Nama panggilan, tulisan kecil, tanggal, tulisan tombol, foto latar. |
| Info halaman | Judul tab browser dan deskripsi saat link dibagikan. |
| Mempelai | Nama lengkap, orang tua, Instagram, foto, untuk kedua mempelai. |
| Hitung mundur | Tanggal, jam, dan zona waktu (WIB/WITA/WIT). |
| Acara | Nama acara, tanggal, jam, tempat, alamat, link Maps, waktu untuk "Simpan Tanggal". Bisa tambah, hapus, dan urutkan. |
| Cerita kita | Daftar cerita: tahun, judul, isi. |
| Galeri foto | Sampai 40 foto beserta keterangannya. |
| Hadiah | Kalimat pembuka, daftar rekening, alamat kirim hadiah. |
| RSVP | Nomor WhatsApp, kalimat pengantar, dan isi pesan (`{nama}` dan `{status}` diganti otomatis). |
| Kutipan pembuka | Isi kutipan dan sumbernya. |
| Penutup | Kalimat penutup, ucapan terima kasih, tanda tangan. |
| Terbitkan | Tulis ulang `content.js`, unduh `content.js`, pratinjau dengan nama tamu. |

Tombol **Simpan** di bawah menyimpan semua perubahan ke database sekaligus.
Tombol **Batalkan** mengembalikan isi ke versi terakhir yang tersimpan.

## Foto

- Klik **Pilih foto**, pilih dari HP atau laptop. Foto otomatis dikecilkan ke sisi terpanjang
  1600 piksel dan disimpan sebagai JPG, jadi tidak perlu diolah dulu.
- File tersimpan di folder `uploads/` di root repo, dan path-nya dicatat di database.
- Kolom path bisa juga diisi manual kalau fotonya sudah ada di folder situs
  (contoh: `photo-cover.jpg` atau `gallery-3.jpg`).
- Supaya foto baru ikut tampil di GitHub Pages, folder `uploads/` harus ikut di-commit.

## Database

- Lokasi: `app/data/undangan.db` (bisa dipindah lewat `DATA_DIR` di `.env`).
- Tabel: `settings` (teks tunggal), `people` (kedua mempelai), `events`, `story`,
  `gallery`, `gift_accounts`, dan `app_meta` (catatan waktu simpan).
- Melihat isi tanpa aplikasi: `sqlite3 app/data/undangan.db '.tables'` atau aplikasi
  DB Browser for SQLite.
- **Backup:** hentikan aplikasi, lalu salin folder `app/data/` (file `.db` dan `.db-wal`).
- **Reset:** hapus folder `app/data/`, jalankan `npm start` lagi. Database dibuat ulang dari
  `content.js`.
- **Timpa dari `content.js`:** `npm run seed -- --force`.

## Hubungan dengan GitHub Pages

Situs GitHub Pages hanya membaca `content.js`, bukan database. Dua pilihan:

1. **Pakai aplikasi ini sebagai situs utama** (misal di VPS). Isi selalu terbaru tanpa langkah
   tambahan, karena undangan disajikan langsung dari database.
2. **Tetap pakai GitHub Pages.** Setelah mengubah data di admin, tekan
   **Tulis content.js ke folder situs**, lalu commit dan push. Tunggu 1-2 menit, Pages ikut berubah.

## Menjalankan di VPS (contoh)

```bash
cd /var/www/undangan-online/app
npm install --omit=dev
cp .env.example .env && nano .env      # isi ADMIN_PASSWORD dan SESSION_SECRET
npm start                              # tes dulu di port 3000
```

Contoh service systemd (`/etc/systemd/system/undangan-admin.service`):

```ini
[Unit]
Description=Admin Undangan
After=network.target

[Service]
Type=simple
WorkingDirectory=/var/www/undangan-online/app
EnvironmentFile=/var/www/undangan-online/app/.env
ExecStart=/usr/bin/node server.js
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now undangan-admin
```

Contoh nginx sebagai pintu depan (port 80/443 ke aplikasi):

```nginx
server {
  server_name undangan.contoh.com;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Kalau sudah memakai HTTPS, set `COOKIE_SECURE=1` di `.env` lalu restart aplikasi.

Kalau service berjalan sebagai `www-data`, pastikan folder yang perlu ditulis bisa diakses:

```bash
sudo chown -R www-data:www-data /var/www/undangan-online/app/data /var/www/undangan-online/uploads
```

Kalau tidak mau memakai systemd, `pm2 start server.js --name undangan-admin` juga bisa.

## Mengganti password admin

1. Buka `app/.env`.
2. Ganti `ADMIN_PASSWORD=...`.
3. Restart aplikasi (`systemctl restart undangan-admin` atau hentikan `npm start` lalu jalankan lagi).

Sesi login lama otomatis tidak berlaku kalau `SESSION_SECRET` juga diganti.
Buat kunci acak dengan `openssl rand -hex 32`.

## Keamanan

- File `.env` tidak boleh di-commit. Sudah masuk `.gitignore`.
- Aplikasi hanya menyajikan file yang memang perlu: `index.html`, `styles.css`, `app.js`,
  foto di root situs, folder `uploads/`, dan `content.js` hasil database. Folder `app/`,
  `data/`, dan `.git` tidak bisa diakses lewat HTTP.
- Login dibatasi 8 percobaan gagal per 15 menit per alamat IP.
- Pakai password panjang, dan pasang HTTPS kalau aplikasi bisa diakses dari internet.
- Halaman admin tidak diindeks mesin pencari.

## Kalau ada masalah

| Gejala | Solusi |
| --- | --- |
| `ADMIN_PASSWORD belum diisi` | Isi `ADMIN_PASSWORD` di `.env`, atau jalankan `ADMIN_PASSWORD=rahasia npm start`. |
| `EADDRINUSE` | Port 3000 sedang dipakai. Ganti `PORT` di `.env`. |
| Gagal memasang `better-sqlite3` | Jalankan `npm rebuild better-sqlite3`. Kalau tetap gagal, pasang `python3` dan `build-essential`, lalu ulangi. |
| Foto tidak muncul | Cek kolom path di admin dan pastikan filenya ada di folder `uploads/`. |
| Login selalu ditolak | Pastikan `.env` terbaca (satu baris `ADMIN_PASSWORD=`), lalu restart. |
| Perubahan tidak muncul di GitHub Pages | Tekan **Tulis content.js**, lalu commit dan push. |

## Bentuk data

Isi database sama persis dengan struktur `content.js`:

```js
{
  meta: { title, description },
  cover: { eyebrow, brideNick, groomNick, dateText, photo, openLabel },
  quote: { text, source },
  couple: { bride: { nick, full, parents, photo, instagram }, groom: { ... } },
  countdown: { target, label },
  events: [{ name, dateText, timeText, place, address, mapsUrl, calendarStart, calendarEnd }],
  story: [{ date, title, text }],
  gallery: [{ src, caption }],
  gift: { note, accounts: [{ bank, number, holder }], address: { label, text } },
  rsvp: { whatsapp, note, messageTemplate },
  closing: { text, thanks, signature }
}
```
