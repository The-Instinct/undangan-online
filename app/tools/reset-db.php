<?php
/* ============================================================
   ISI ULANG DATABASE DARI seed.json
   ------------------------------------------------------------
   Semua isi undangan dihapus, lalu database diisi ulang dari
   seed.json (salinan content.js saat aplikasi ini dibuat).

       php tools/reset-db.php

   Sebaiknya salin dulu folder data/ sebelum menjalankan ini.
   ============================================================ */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Skrip ini hanya untuk command line.\n");
}

require dirname(__DIR__) . '/inc/bootstrap.php';
require APP_ROOT . '/inc/db.php';
require APP_ROOT . '/inc/content.php';

$pdo = db();
$pdo->beginTransaction();
try {
    foreach (['settings', 'people', 'events', 'story', 'gallery', 'gift_accounts'] as $table) {
        $pdo->exec('DELETE FROM ' . $table);
    }
    $pdo->commit();
} catch (Throwable $error) {
    $pdo->rollBack();
    fwrite(STDERR, 'Gagal mengosongkan database: ' . $error->getMessage() . "\n");
    exit(1);
}

$source = seed_if_empty();
if ($source === null) {
    fwrite(STDERR, "seed.json tidak ditemukan atau tidak bisa dibaca.\n");
    exit(1);
}

echo "Database diisi ulang dari seed.json.\n";
