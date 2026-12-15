<?php
/* ============================================================
   PENGATURAN APLIKASI UNDANGAN
   ------------------------------------------------------------
   Salin file ini menjadi config.php, lalu isi admin_password.

       cp config.example.php config.php

   File config.php tidak ikut masuk git (sudah ada di .gitignore),
   jadi password-nya tidak pernah ikut ter-commit.
   ============================================================ */

return [
    /* Password halaman admin.
       Boleh teks biasa: 'rahasia-panjang-ku'
       Boleh juga hash dari password_hash(), contoh membuatnya:
           php -r "echo password_hash('rahasia', PASSWORD_DEFAULT), PHP_EOL;"  */
    'admin_password' => 'ganti-dengan-password-panjang',

    /* Folder database SQLite.
       Boleh path absolut. Kalau .htaccess di host diabaikan, pindahkan
       folder ini ke luar folder web, misal '/var/lib/undangan'. */
    'data_dir' => __DIR__ . '/data',

    /* Folder foto. Harus bisa ditulis oleh user Apache (www-data). */
    'upload_dir' => __DIR__ . '/uploads',

    /* Folder situs statis: tempat tombol "Tulis content.js" menaruh
       file content.js untuk GitHub Pages. Default: folder di atas app/. */
    'site_dir' => dirname(__DIR__),

    /* Masa berlaku sesi login admin, dalam jam. */
    'session_hours' => 12,

    /* Cookie login hanya lewat HTTPS.
       'auto' = ikuti permintaan (HTTPS atau tidak). */
    'cookie_secure' => 'auto',

    /* Batas ukuran file foto yang diterima, dalam byte (8 MB). */
    'max_upload_bytes' => 8 * 1024 * 1024,

    /* Sisi terpanjang foto setelah dikecilkan, dalam piksel. */
    'max_image_side' => 1600,
];
