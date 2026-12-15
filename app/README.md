# Aplikasi Admin Undangan (PHP + SQLite)

Halaman admin berpassword untuk mengubah seluruh isi undangan tanpa menyentuh kode.
Semua data disimpan di database SQLite, dan undangan membaca isinya langsung dari database itu.

Tanpa Node.js, tanpa npm, tanpa composer, tanpa database server. Cukup PHP + Apache yang sudah
jalan di server, lalu folder ini ditaruh di folder web.

Situs statis di GitHub Pages tetap jalan seperti biasa. Aplikasi ini pelengkap: kamu bisa
memakainya sebagai situs utama, atau tetap memakai GitHub Pages dan menekan tombol
**Tulis content.js** setiap kali selesai mengubah data.

## Yang dibutuhkan

- PHP 8.1 atau lebih baru (diuji di PHP 8.2).
- Ekstensi PHP: `pdo_sqlite`, `sqlite3`, `gd`, `mbstring`, `session`, `json`.
  Hampir semua hosting sudah punya. `gd` dipakai untuk mengecilkan foto.
- Web server Apache dengan PHP (modul `mod_php` atau PHP-FPM). Nginx juga bisa.
- Tidak perlu `mod_rewrite`: semua alamat memakai file biasa (`index.php`, `admin/index.php`).

Cek kesiapan server dari terminal:

```bash
php -v
php -m | grep -E 'pdo_sqlite|gd|mbstring'
php tools/cek.php
```

## Isi folder

| File / folder | Untuk apa |
| --- | --- |
| `index.php` | Halaman undangan. Membaca isi dari database. |
| `admin/` | Halaman admin: `index.php` (pengatur), `editor.php` (form), `login.php`, `admin.css`, `admin.js`. |
| `inc/bootstrap.php` | Membaca `config.php` dan helper umum. |
| `inc/db.php` | Skema database dan fungsi baca/tulis isi undangan. |
| `inc/content.php` | Pembersih data, penulis `content.js`, pengisian database pertama kali. |
| `inc/auth.php` | Sesi login admin dan pembatas percobaan password. |
| `inc/uploads.php` | Unggah foto dan pengecilan ukuran dengan GD. |
| `views/invitation.php` | Kerangka halaman undangan (sama dengan `index.html` di root repo). |
| `assets/` | `styles.css` dan `app.js` salinan dari root repo. |
| `uploads/` | Semua foto undangan. |
| `data/` | File database `undangan.db`. Dibuat otomatis. |
| `seed.json` | Isi awal database: salinan `content.js` saat aplikasi ini dibuat. |
| `tools/` | Skrip bantu untuk command line (cek server, tulis content.js, reset database). |
| `config.example.php` | Contoh konfigurasi. Salin jadi `config.php`. |

## Pasang: tiga langkah

### 1. Taruh foldernya di server

Salin seluruh isi folder `app/` ke folder web, misalnya:

```bash
sudo mkdir -p /var/www/html/undangan
sudo cp -r app/* app/.htaccess /var/www/html/undangan/
```

Boleh juga di subfolder lain, misalnya `/var/www/html/wedding/`. Semua alamat di dalam
aplikasi memakai path relatif, jadi tidak perlu diubah.

### 2. Isi password admin

```bash
cd /var/www/html/undangan
cp config.example.php config.php
nano config.php          # isi admin_password
```

`config.php` tidak ikut masuk git, jadi password-nya tidak pernah ter-commit.

### 3. Beri izin folder yang perlu ditulis

```bash
sudo chown -R www-data:www-data /var/www/html/undangan/data /var/www/html/undangan/uploads
sudo chmod 775 /var/www/html/undangan/data /var/www/html/undangan/uploads
```

Ganti `www-data` dengan user Apache di servermu (`httpd` di CentOS/AlmaLinux).

Selesai. Buka:

- Undangan: `http://alamat-server/undangan/`
- Admin: `http://alamat-server/undangan/admin/`

Saat pertama dibuka, database dibuat di `data/undangan.db` dan otomatis diisi dari
`seed.json`. Foto contoh ikut disalin ke `uploads/`, jadi tidak ada isi yang hilang.

## Cara pakai halaman admin

Masuk dengan password dari `config.php`. Setelah itu semua bagian undangan bisa diubah
lewat form, lalu tekan **Simpan perubahan** di bar bawah.

| Bagian | Isinya |
| --- | --- |
| Info halaman | Judul tab browser dan deskripsi saat link dibagikan. |
| Layar pembuka | Nama panggilan, tulisan kecil, tanggal, tulisan tombol, foto latar. |
| Kutipan pembuka | Isi kutipan dan sumbernya. |
| Mempelai wanita / pria | Nama panggilan, nama lengkap, orang tua, Instagram, foto. |
| Hitung mundur | Tanggal, jam, dan zona waktu (WIB/WITA/WIT/UTC). |
| Acara | Nama, tanggal, jam, tempat, alamat, link Maps, waktu untuk tombol Simpan Tanggal. Bisa tambah/hapus, urutan mengikuti urutan di halaman. |
| Cerita kita | Daftar cerita: tahun, judul, isi. |
| Galeri foto | Sampai 40 foto beserta keterangannya. |
| Hadiah | Kalimat pembuka, daftar rekening, alamat kirim hadiah. |
| RSVP | Nomor WhatsApp, kalimat pengantar, isi pesan (`{nama}` dan `{status}` diganti otomatis). |
| Penutup | Kalimat penutup, ucapan terima kasih, tanda tangan. |
| Terbitkan | Unduh `content.js`, tulis `content.js` ke folder situs, info lokasi file. |

### Foto

- Tekan **Choose File** di bagian foto, pilih dari HP atau laptop. Foto otomatis dikecilkan
  ke sisi terpanjang 1600 piksel dan disimpan sebagai JPG di folder `uploads/`.
- Kolom path di atas tombol file boleh juga diisi manual, misalnya `uploads/foto-baru.jpg`,
  kalau fotonya sudah kamu unggah lewat FTP.
- Foto lama tidak dihapus otomatis dari folder `uploads/`. Kalau mau bersih-bersih, hapus
  manual file yang sudah tidak dipakai.

### Nama tamu

Tambahkan `?to=Nama%20Tamu` di belakang link undangan. Nama itu muncul di layar pembuka dan
dipakai di pesan WhatsApp RSVP.

## Mau dipakai sebagai situs utama, atau tetap GitHub Pages?

**Pilihan 1: aplikasi ini jadi situs utama.** Bagikan link `http://alamat-server/undangan/`.
Setiap perubahan langsung tampil, tanpa langkah tambahan.

**Pilihan 2: tetap GitHub Pages.** GitHub Pages hanya membaca `content.js`, bukan database.
Setelah mengubah data, tekan **Tulis content.js ke folder situs**, lalu commit dan push:

```bash
cd /var/www/html/undangan-situs   # folder situs statis
git add content.js uploads
git commit -m "Perbarui isi undangan"
git push
```

Tunggu 1-2 menit, Pages ikut berubah. Tombol itu menulis ke folder yang diatur di
`site_dir` (default: folder di atas `app/`). Kalau aplikasi ditaruh terpisah dari folder
situs, isi `site_dir` dengan path folder situs, atau pakai tombol **Unduh content.js**
lalu unggah sendiri.

## Perintah bantu

```bash
php tools/cek.php                 # cek PHP, ekstensi, izin folder, isi database
php tools/export-content-js.php   # tulis content.js dari database
php tools/reset-db.php            # kosongkan database, isi ulang dari seed.json
```

Semua skrip itu menolak dijalankan lewat browser.

## Mengganti password admin

1. Buka `config.php`.
2. Ganti `admin_password`.
3. Simpan. Tidak perlu restart apa pun.

Boleh juga memakai hash, supaya password aslinya tidak ada di file:

```bash
php -r "echo password_hash('password-baru', PASSWORD_DEFAULT), PHP_EOL;"
```

Salin hasilnya (diawali `$2y$`) ke `admin_password`. Kedua bentuk sama-sama diterima.

## Keamanan

- `config.php` tidak masuk git (lihat `.gitignore`).
- Folder `inc/`, `views/`, `tools/`, dan `data/` ditolak lewat `.htaccess` masing-masing.
  File database juga tidak bisa diunduh karena ekstensinya diblokir di `.htaccess` utama.
- Folder `uploads/` tidak bisa menjalankan skrip; hanya gambar yang dilayani.
- Login dibatasi 8 percobaan gagal per 15 menit per alamat IP.
- Semua form memakai token CSRF, dan cookie sesi `HttpOnly` + `SameSite=Lax`.
- Nama file foto dibuat sendiri oleh server, nama asli dari perangkat tidak dipakai.
- Pakai password panjang dan pasang HTTPS kalau bisa diakses dari internet.
- Halaman admin diberi `noindex, nofollow`.

**Kalau hosting mengabaikan `.htaccess`** (Apache dengan `AllowOverride None`), folder `data/`
bisa ikut terbaca dari browser. Pindahkan database ke luar folder web:

```bash
sudo mkdir -p /var/lib/undangan && sudo chown www-data:www-data /var/lib/undangan
```

lalu di `config.php`:

```php
'data_dir' => '/var/lib/undangan',
```

Cara yang sama bisa dipakai untuk `upload_dir`.

**Kalau muncul error 500 setelah `.htaccess` dipasang**, biasanya hosting melarang direktif
`Options`. Hapus baris `Options -Indexes` di `app/.htaccess` dan `app/uploads/.htaccess`.

## Backup dan reset

- **Backup:** salin folder `data/` (file `.db` dan `.db-wal` kalau ada) dan folder `uploads/`.
  Itu seluruh isi undangan.
- **Reset:** `php tools/reset-db.php` mengosongkan database dan mengisinya ulang dari `seed.json`.
  Salin dulu folder `data/` kalau ragu.
- **Pindah server:** salin seluruh folder aplikasi, termasuk `data/` dan `uploads/`, lalu
  sesuaikan izin foldernya.

## Contoh di VPS

```bash
# 1. taruh di folder web
sudo mkdir -p /var/www/undangan
sudo cp -r app/* app/.htaccess /var/www/undangan/

# 2. konfigurasi
cd /var/www/undangan
sudo cp config.example.php config.php
sudo nano config.php

# 3. izin
sudo chown -R www-data:www-data data uploads
```

Contoh virtual host Apache (`/etc/apache2/sites-available/undangan.conf`):

```apache
<VirtualHost *:80>
    ServerName undangan.contoh.com
    DocumentRoot /var/www/undangan

    <Directory /var/www/undangan>
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/undangan-error.log
    CustomLog ${APACHE_LOG_DIR}/undangan-access.log combined
</VirtualHost>
```

```bash
sudo a2ensite undangan && sudo systemctl reload apache2
sudo certbot --apache -d undangan.contoh.com     # HTTPS gratis
```

Tidak ada service tambahan, tidak ada port yang perlu dibuka selain 80/443. Kalau Apache
memakai PHP-FPM, pastikan pool-nya berjalan sebagai user yang sama dengan pemilik
folder `data/` dan `uploads/`.

## Masalah umum

| Gejala | Solusi |
| --- | --- |
| Halaman putih atau error 500 | Cek log Apache (`/var/log/apache2/error.log`). Biasanya `.htaccess` atau versi PHP terlalu tua. |
| "Folder database belum bisa ditulis" | `sudo chown -R www-data:www-data data uploads`. |
| "Password admin belum diisi" | Belum ada `config.php`, atau `admin_password` masih kosong. |
| Login selalu ditolak | Pastikan `config.php` yang dipakai memang yang itu (bukan `config.example.php`), lalu muat ulang. |
| Foto gagal diunggah | Ekstensi `gd` belum aktif, atau ukuran foto melebihi batas PHP (`upload_max_filesize`, `post_max_size`). |
| "Kiriman form terlalu besar" | Naikkan `post_max_size` dan `upload_max_filesize` di `php.ini`, atau unggah foto lebih kecil. |
| Foto tidak muncul | Cek kolom path di admin dan pastikan filenya ada di folder `uploads/`. |
| Perubahan tidak muncul di GitHub Pages | Tekan **Tulis content.js**, lalu commit dan push. |
| Tampilan undangan berbeda dari GitHub Pages | `assets/styles.css` dan `assets/app.js` adalah salinan dari root repo. Salin ulang kalau root diubah. |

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

Tabel di SQLite: `settings` (teks tunggal), `people` (kedua mempelai), `events`, `story`,
`gallery`, `gift_accounts`, `app_meta` (waktu simpan), dan `login_attempts` (pembatas login).

Melihat isi tanpa aplikasi:

```bash
sqlite3 data/undangan.db '.tables'
sqlite3 data/undangan.db 'SELECT key, value FROM settings;'
```
