/* ============================================================
   FILE KONTEN UNDANGAN
   ------------------------------------------------------------
   Ini satu-satunya file yang perlu kamu ubah untuk mengganti
   isi undangan. Cukup ganti tulisan di dalam tanda kutip ("...").

   Aturan aman:
   - Jangan menghapus tanda kutip, koma, atau kurung kurawal.
   - Kalau ada teks yang mengandung tanda kutip, tulis dengan
     tanda kutip tunggal, contoh: 'Kedai "Senja"'.
   - Simpan file, tunggu 1-2 menit, lalu refresh halamannya.
   ============================================================ */

window.UNDANGAN = {

  /* ---------- 1. JUDUL TAB BROWSER & PREVIEW LINK ---------- */
  meta: {
    title: "Alya & Raka - Undangan Pernikahan",
    description: "Kami mengundang Anda untuk berbagi kebahagiaan di hari pernikahan kami."
  },

  /* ---------- 2. HALAMAN PEMBUKA (COVER) ---------- */
  cover: {
    eyebrow: "The Wedding Of",            // tulisan kecil di atas nama
    brideNick: "Alya",                    // nama panggilan mempelai wanita
    groomNick: "Raka",                    // nama panggilan mempelai pria
    dateText: "Sabtu, 20 Maret 2027",     // tanggal yang tampil di cover
    photo: "photo-cover.jpg",             // foto latar cover (lihat README)
    openLabel: "Buka Undangan"            // tulisan di tombol
  },

  /* ---------- 3. KUTIPAN PEMBUKA ---------- */
  quote: {
    text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu dapat ketenangan hati dan menjadikan kasih sayang di antara kamu.",
    source: "Q.S. Ar-Rum: 21"
  },

  /* ---------- 4. MEMPELAI ---------- */
  couple: {
    bride: {
      nick: "Alya",
      full: "Alya Rahmadani, S.Pd.",
      parents: "Putri dari Bapak Hendra Wijaya & Ibu Siti Nurhaliza",
      photo: "photo-bride.jpg",
      instagram: ""                        // contoh: "alyaa.rmd" (tanpa @). Kosongkan kalau tidak perlu
    },
    groom: {
      nick: "Raka",
      full: "Raka Pratama, S.T.",
      parents: "Putra dari Bapak Bambang Pratama & Ibu Ratna Dewi",
      photo: "photo-groom.jpg",
      instagram: ""                        // contoh: "rakaprtma"
    }
  },

  /* ---------- 5. HITUNG MUNDUR ---------- */
  countdown: {
    // Format: TAHUN-BULAN-TANGGAL T JAM:MENIT:DETIK +ZONA
    // +07:00 itu WIB. Kalau di WITA pakai +08:00, WIT pakai +09:00.
    target: "2027-03-20T08:00:00+07:00",
    label: "Menuju hari bahagia"
  },

  /* ---------- 6. ACARA ---------- */
  // Mau menambah acara lain? Copy satu blok { ... }, tempel di bawahnya,
  // dan beri koma di antara blok.
  events: [
    {
      name: "Akad Nikah",
      dateText: "Sabtu, 20 Maret 2027",
      timeText: "08.00 - 10.00 WIB",
      place: "Masjid Al-Ikhlas",
      address: "Jl. Melati Raya No. 12, Kebayoran Baru, Jakarta Selatan",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Masjid+Al-Ikhlas+Kebayoran+Baru+Jakarta",
      // Untuk tombol "Simpan ke Kalender" (format sama seperti hitung mundur)
      calendarStart: "2027-03-20T08:00:00+07:00",
      calendarEnd: "2027-03-20T10:00:00+07:00"
    },
    {
      name: "Resepsi",
      dateText: "Sabtu, 20 Maret 2027",
      timeText: "11.00 - 14.00 WIB",
      place: "Gedung Serbaguna Melati",
      address: "Jl. Melati Raya No. 20, Kebayoran Baru, Jakarta Selatan",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Gedung+Serbaguna+Melati+Kebayoran+Baru+Jakarta",
      calendarStart: "2027-03-20T11:00:00+07:00",
      calendarEnd: "2027-03-20T14:00:00+07:00"
    }
  ],

  /* ---------- 7. CERITA KITA ---------- */
  // Isi sebanyak yang kamu mau. Hapus blok kalau tidak ingin bagian ini tampil.
  story: [
    {
      date: "2019",
      title: "Pertama Bertemu",
      text: "Dikenalkan oleh teman satu kantor di sebuah acara makan malam. Obrolan singkat yang ternyata tidak berhenti sampai hari itu."
    },
    {
      date: "2022",
      title: "Mulai Berjalan Bersama",
      text: "Dari sekadar teman menjadi teman pulang. Kami belajar bahwa hal-hal kecil yang dilakukan bersama terasa jauh lebih berarti."
    },
    {
      date: "2026",
      title: "Lamaran",
      text: "Di depan keluarga besar, dengan doa yang sama, kami memutuskan untuk melangkah lebih jauh dan saling menjaga seumur hidup."
    }
  ],

  /* ---------- 8. GALERI FOTO ---------- */
  // Ganti "src" dengan nama file foto yang kamu upload (lihat README).
  gallery: [
    { src: "gallery-1.jpg", caption: "Momen pertama" },
    { src: "gallery-2.jpg", caption: "Sore di pantai" },
    { src: "gallery-3.jpg", caption: "Keluarga" },
    { src: "gallery-4.jpg", caption: "Lamaran" },
    { src: "gallery-5.jpg", caption: "Jalan pagi" },
    { src: "gallery-6.jpg", caption: "Satu langkah lagi" }
  ],

  /* ---------- 9. HADIAH / AMPLOP DIGITAL ---------- */
  gift: {
    note: "Kehadiran dan doa Anda sudah cukup berarti bagi kami. Namun jika ingin memberi tanda kasih, kami sediakan kanal berikut.",
    accounts: [
      { bank: "BCA", number: "1234567890", holder: "Alya Rahmadani" },
      { bank: "Mandiri", number: "0987654321", holder: "Raka Pratama" }
    ],
    address: {
      label: "Kirim hadiah ke alamat",
      text: "Jl. Melati Raya No. 12, Kebayoran Baru, Jakarta Selatan 12110 (a.n. Alya Rahmadani)"
    }
  },

  /* ---------- 10. RSVP ---------- */
  rsvp: {
    // Nomor WhatsApp untuk konfirmasi kehadiran. Format: 62 + nomor tanpa 0.
    // Contoh: 081234567890 ditulis "6281234567890".
    whatsapp: "6281234567890",
    note: "Silakan konfirmasi kehadiran lewat WhatsApp agar kami bisa menyiapkan tempat terbaik untuk Anda.",
    // {status} otomatis diganti tombol yang diklik (Hadir / Tidak hadir / Masih ragu).
    // {nama} otomatis diganti nama tamu kalau link dibuka dengan ?to=Nama.
    messageTemplate: "Halo, saya {nama}. Saya ingin mengonfirmasi kehadiran di pernikahan Alya & Raka: {status}."
  },

  /* ---------- 11. PENUTUP ---------- */
  closing: {
    text: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara berkenan hadir dan memberikan doa restu.",
    thanks: "Terima kasih",
    signature: "Alya & Raka"
  }
};
