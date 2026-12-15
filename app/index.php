<?php
/* ============================================================
   HALAMAN UNDANGAN
   ------------------------------------------------------------
   Menyajikan undangan dengan isi yang dibaca langsung dari
   database SQLite. Tampilan dan gerakannya sama dengan situs
   statis di root repo: styles.css + app.js yang sama.
   ============================================================ */

require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/db.php';
require __DIR__ . '/inc/content.php';

$doc = content_doc();

$brideNick = $doc['cover']['brideNick'];
$groomNick = $doc['cover']['groomNick'];
$fallbackTitle = trim(($brideNick !== '' ? $brideNick : 'Mempelai Wanita') . ' & ' . ($groomNick !== '' ? $groomNick : 'Mempelai Pria'));
$pageTitle = $doc['meta']['title'] !== '' ? $doc['meta']['title'] : $fallbackTitle . ' - Undangan Pernikahan';
$description = $doc['meta']['description'] !== '' ? $doc['meta']['description'] : 'Undangan pernikahan ' . $fallbackTitle . '.';
$coverPhoto = $doc['cover']['photo'];

$contentJson = json_encode(
    $doc,
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
);

require __DIR__ . '/views/invitation.php';
