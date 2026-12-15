<?php
/* ============================================================
   CEK KESIAPAN SERVER
   ------------------------------------------------------------
   Menampilkan versi PHP, ekstensi yang dibutuhkan, dan folder
   yang harus bisa ditulis. Jalankan di server:

       php tools/cek.php
   ============================================================ */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Skrip ini hanya untuk command line.\n");
}

require dirname(__DIR__) . '/inc/bootstrap.php';
require APP_ROOT . '/inc/db.php';
require APP_ROOT . '/inc/content.php';

$ok = static function (bool $condition): string {
    return $condition ? 'OK  ' : 'GAGAL';
};

echo "PHP " . PHP_VERSION . " (" . PHP_SAPI . ")\n\n";

echo "Ekstensi:\n";
foreach (['pdo_sqlite', 'sqlite3', 'gd', 'mbstring', 'json', 'session'] as $extension) {
    echo '  ' . $ok(extension_loaded($extension)) . '  ' . $extension . "\n";
}

echo "\nFolder:\n";
foreach ([cfg('data_dir'), cfg('upload_dir')] as $dir) {
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    echo '  ' . $ok(is_dir($dir) && is_writable($dir)) . '  ' . $dir . ' (bisa ditulis)' . "\n";
}

$siteDir = cfg('site_dir');
echo '  ' . $ok(is_dir($siteDir) && is_writable($siteDir)) . '  ' . $siteDir . " (target content.js)\n";

echo "\nKonfigurasi:\n";
echo '  ' . $ok(is_file(APP_ROOT . '/config.php')) . "  config.php ada\n";
echo '  ' . $ok(trim((string) cfg('admin_password', '')) !== '') . "  password admin terisi\n";
echo '  ' . $ok(function_exists('imagecreatetruecolor')) . "  foto bisa dikecilkan (GD)\n";

echo "\nDatabase:\n";
$stats = db_stats();
echo '  File    : ' . cfg('data_dir') . "/undangan.db\n";
echo '  Acara   : ' . $stats['events'] . "\n";
echo '  Cerita  : ' . $stats['story'] . "\n";
echo '  Galeri  : ' . $stats['gallery'] . "\n";
echo '  Rekening: ' . $stats['accounts'] . "\n";

echo "\nSelesai.\n";
