<?php
/* ============================================================
   TULIS content.js DARI DATABASE
   ------------------------------------------------------------
   Jalankan dari terminal:

       php tools/export-content-js.php

   Gunanya kalau kamu lebih suka lewat command line daripada
   menekan tombol "Tulis content.js" di halaman admin.
   ============================================================ */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Skrip ini hanya untuk command line.\n");
}

require dirname(__DIR__) . '/inc/bootstrap.php';
require APP_ROOT . '/inc/db.php';
require APP_ROOT . '/inc/content.php';

$target = cfg('site_dir') . '/content.js';
$text = content_to_js(content_doc());
$bytes = @file_put_contents($target, $text);

if ($bytes === false) {
    fwrite(STDERR, 'Gagal menulis ke ' . $target . "\n");
    fwrite(STDERR, "Periksa izin folder situs, atau ubah 'site_dir' di config.php.\n");
    exit(1);
}

echo 'content.js ditulis ke ' . $target . ' (' . $bytes . " byte)\n";
