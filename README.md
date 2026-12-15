# Undangan Pernikahan Online

Template undangan pernikahan berbentuk situs statis: satu halaman, ringan, dan nyaman dibuka di HP.
Semua isi undangan diatur dari satu file, yaitu `content.js`. Tidak perlu paham pemrograman.

## Lihat undangannya

- Situs: `https://the-instinct.github.io/undangan-online/`
- Tambahkan nama tamu di belakang link supaya namanya muncul di layar pembuka:
  `https://the-instinct.github.io/undangan-online/?to=Bapak%20Andi`

## Mengubah isi: dua cara

1. **Lewat halaman admin (disarankan).** Di folder `app/` ada aplikasi kecil PHP + SQLite
   dengan halaman admin berpassword. Semua isi (nama, tanggal, alamat, rekening, cerita, foto)
   diubah lewat formulir, dan undangan membaca datanya dari database. Cukup taruh foldernya di
   folder web Apache yang sudah ada PHP, tanpa npm dan tanpa service tambahan.
   Panduan lengkap: [`app/README.md`](app/README.md).
2. **Lewat `content.js` di GitHub.** Tetap bisa, tanpa install apa pun. Caranya di bawah.

Situs statis di GitHub Pages hanya membaca `content.js`. Kalau mengubah data lewat aplikasi
admin, tekan **Tulis content.js ke folder situs** di halaman admin, lalu commit dan push supaya
Pages ikut berubah.

## Isi folder

| File | Untuk apa |
| --- | --- |
| `index.html` | Kerangka halaman. Jarang perlu diubah. |
| `styles.css` | Tampilan dan warna. Ubah bagian `:root` kalau ingin ganti nuansa warna. |
| `app.js` | Mesin yang menyusun halaman. Tidak perlu diubah. |
| `content.js` | **Semua isi undangan.** Nama, tanggal, lokasi, cerita, foto, hadiah, RSVP. |
| `photo-*.jpg`, `gallery-*.jpg` | Foto. Ganti dengan foto sendiri memakai nama file yang sama. |
| `app/` | Aplikasi admin PHP + SQLite (opsional). Lihat [`app/README.md`](app/README.md). |
| `README.md` | Panduan ini. |

## Cara mengubah isi (lewat GitHub, tanpa install apa pun)

1. Buka repo ini di GitHub, klik file `content.js`.
2. Klik ikon pensil (Edit this file) di kanan atas.
3. Ubah tulisan di dalam tanda kutip. Contoh, ganti `"Alya"` menjadi `"Dina"`.
4. Klik **Commit changes**.
5. Tunggu 1-2 menit, lalu refresh situsnya.

Aturan aman saat mengedit:

- Jangan hapus tanda kutip `"..."`, koma, atau kurung kurawal `{ }`.
- Kalau teksnya mengandung tanda kutip, pakai kutip tunggal. Contoh: `'Kedai "Senja"'`.
- Satu baris yang diawali `//` adalah catatan, tidak ikut tampil di undangan.

## Bagian-bagian di `content.js`

| Bagian | Isinya |
| --- | --- |
| `meta` | Judul tab browser dan deskripsi saat link dibagikan. |
| `cover` | Layar pembuka: nama panggilan, tanggal, foto latar, tulisan tombol. |
| `quote` | Kutipan atau ayat pembuka. |
| `couple` | Data kedua mempelai: nama lengkap, orang tua, foto, Instagram. |
| `countdown` | Hitung mundur. Format `2027-03-20T08:00:00+07:00` (WIB `+07:00`, WITA `+08:00`, WIT `+09:00`). |
| `events` | Daftar acara. Bisa lebih dari dua: copy satu blok `{ ... }`, tempel, beri koma. |
| `story` | Cerita perjalanan. Hapus isinya (`story: []`) kalau tidak ingin bagian ini tampil. |
| `gallery` | Daftar foto galeri beserta keterangannya. |
| `gift` | Rekening dan alamat untuk hadiah. Hapus kalau tidak perlu. |
| `rsvp` | Nomor WhatsApp untuk konfirmasi kehadiran. |
| `closing` | Kalimat penutup dan tanda tangan. |

## Cara mengganti foto

1. Siapkan foto, sebaiknya ukuran sisi panjang 1200-1600 piksel dan ukuran file di bawah 1 MB (supaya cepat dibuka).
2. Di halaman repo, klik **Add file** lalu **Upload files**.
3. Beri nama file persis sama seperti yang sekarang, lalu **Commit changes**. Filenya otomatis menggantikan yang lama.

Nama file yang dipakai:

| Nama file | Dipakai di |
| --- | --- |
| `photo-cover.jpg` | Foto latar layar pembuka (paling enak yang gelap atau agak redup, karena ada tulisan di atasnya). |
| `photo-bride.jpg` | Foto mempelai wanita. |
| `photo-groom.jpg` | Foto mempelai pria. |
| `gallery-1.jpg` sampai `gallery-6.jpg` | Foto galeri. |

Mau foto galeri lebih dari enam? Upload `gallery-7.jpg`, lalu tambahkan satu baris di `gallery`:

```js
{ src: "gallery-7.jpg", caption: "Keterangan foto" },
```

Mau kurang? Cukup hapus barisnya.

## Cara mengganti warna

Buka `styles.css`, lihat bagian paling atas:

```css
:root {
  --paper: #f6f1e7;      /* latar utama */
  --paper-deep: #ece2d1; /* latar bagian tertentu */
  --paper-card: #fffaf2; /* latar kartu */
  --ink: #232b26;        /* warna teks */
  --gold: #a4824f;       /* warna aksen */
}
```

Ganti kode warnanya, commit, selesai. Semua bagian mengikuti warna tersebut.

## Cara mengganti nomor WhatsApp RSVP

Di `content.js`, bagian `rsvp`:

```js
whatsapp: "6281234567890",
```

Tulis dengan awalan `62` dan tanpa angka `0` di depan. Contoh: `081234567890` menjadi `6281234567890`.

Tamu yang mengklik tombol RSVP akan langsung membuka WhatsApp ke nomor itu dengan pesan yang sudah terisi otomatis.

Di `messageTemplate` ada dua kode yang diganti otomatis:

- `{status}` menjadi Hadir, Tidak hadir, atau Masih ragu, sesuai tombol yang diklik.
- `{nama}` menjadi nama tamu, kalau link dibuka dengan `?to=Nama`. Kalau tanpa `?to=`, kalimat itu dibuang.

## Cara mengganti link lokasi

Di `content.js`, pada setiap acara ada `mapsUrl`. Cara mendapatkannya: buka Google Maps, cari lokasinya, klik **Share**, lalu **Copy link**, dan tempel di situ.

## Cara menambah nama tamu di link

Akhiri link dengan `?to=` dan nama tamu:

```
https://the-instinct.github.io/undangan-online/?to=Keluarga%20Bapak%20Sutrisno
```

Spasi ditulis `%20`. Nama itu akan muncul di layar pembuka, dan tamu tetap melihat undangan yang sama.

## Catatan privasi

Repo GitHub Pages harus publik supaya situsnya bisa diakses gratis. Artinya isi `content.js` (termasuk nomor rekening dan nomor WhatsApp) bisa dibaca siapa pun yang tahu alamat repo-nya. Kalau itu tidak diinginkan, taruh nomor rekening hanya di gambar, atau pakai hosting lain yang mendukung situs privat.

## Catatan teknis

- Situs ini statis: tidak ada database dan tidak ada server. Konfirmasi kehadiran masuk ke WhatsApp, bukan ke dashboard.
- Font diambil dari Google Fonts, jadi butuh koneksi internet. Kalau ingin sepenuhnya mandiri, unduh fontnya dan ubah bagian `@font-face` di `styles.css`.
- Foto contoh di repo ini hanya gradasi warna, bukan foto asli. Ganti dengan foto sendiri.
- Isi contoh (nama, tanggal, rekening, nomor WhatsApp) wajib diganti sebelum dibagikan ke tamu.
