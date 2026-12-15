<?php
/* ============================================================
   HALAMAN ADMIN
   ------------------------------------------------------------
   Satu halaman berpassword untuk mengubah seluruh isi undangan.
   Semua perubahan disimpan ke SQLite, dan undangan di halaman
   utama langsung ikut berubah.
   ============================================================ */

require dirname(__DIR__) . '/inc/bootstrap.php';
require APP_ROOT . '/inc/db.php';
require APP_ROOT . '/inc/content.php';
require APP_ROOT . '/inc/auth.php';
require APP_ROOT . '/inc/uploads.php';

auth_start_session();

/* ---------------- Zona waktu ---------------- */

const ZONE_OPTIONS = [
    '+07:00' => 'WIB (UTC+7)',
    '+08:00' => 'WITA (UTC+8)',
    '+09:00' => 'WIT (UTC+9)',
    '+00:00' => 'UTC',
];

/** Gabungkan "2027-03-20T08:00" + "+07:00" jadi tanggal ISO lengkap. */
function combine_local_zone(string $local, string $zone): string
{
    $local = trim($local);
    if ($local === '') {
        return '';
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/', $local)) {
        return '';
    }
    if (strlen($local) === 16) {
        $local .= ':00';
    }
    if (!isset(ZONE_OPTIONS[$zone])) {
        $zone = '+07:00';
    }
    return $local . $zone;
}

/** Pisahkan tanggal ISO jadi nilai untuk input datetime-local + zona. */
function split_local_zone(string $iso): array
{
    if ($iso === '') {
        return ['', '+07:00'];
    }
    try {
        $date = new DateTimeImmutable($iso);
    } catch (Throwable $error) {
        return ['', '+07:00'];
    }
    $zone = $date->format('P');
    if (!isset(ZONE_OPTIONS[$zone])) {
        $zone = '+07:00';
    }
    return [$date->format('Y-m-d\TH:i'), $zone];
}

/* ---------------- Susun dokumen dari isian form ---------------- */

function doc_from_request(array $post, array $files): array
{
    $doc = [
        'meta' => [
            'title' => post_str($post, ['meta', 'title']),
            'description' => post_str($post, ['meta', 'description']),
        ],
        'cover' => [
            'eyebrow' => post_str($post, ['cover', 'eyebrow']),
            'brideNick' => post_str($post, ['cover', 'brideNick']),
            'groomNick' => post_str($post, ['cover', 'groomNick']),
            'dateText' => post_str($post, ['cover', 'dateText']),
            'photo' => post_str($post, ['cover', 'photo']),
            'openLabel' => post_str($post, ['cover', 'openLabel']),
        ],
        'quote' => [
            'text' => post_str($post, ['quote', 'text']),
            'source' => post_str($post, ['quote', 'source']),
        ],
        'couple' => [
            'bride' => [
                'nick' => post_str($post, ['bride', 'nick']),
                'full' => post_str($post, ['bride', 'full']),
                'parents' => post_str($post, ['bride', 'parents']),
                'photo' => post_str($post, ['bride', 'photo']),
                'instagram' => post_str($post, ['bride', 'instagram']),
            ],
            'groom' => [
                'nick' => post_str($post, ['groom', 'nick']),
                'full' => post_str($post, ['groom', 'full']),
                'parents' => post_str($post, ['groom', 'parents']),
                'photo' => post_str($post, ['groom', 'photo']),
                'instagram' => post_str($post, ['groom', 'instagram']),
            ],
        ],
        'countdown' => [
            'target' => combine_local_zone(
                post_str($post, ['countdown_local']),
                post_str($post, ['countdown_zone'])
            ),
            'label' => post_str($post, ['countdown', 'label']),
        ],
        'events' => [],
        'story' => [],
        'gallery' => [],
        'gift' => [
            'note' => post_str($post, ['gift', 'note']),
            'accounts' => [],
            'address' => [
                'label' => post_str($post, ['gift', 'address', 'label']),
                'text' => post_str($post, ['gift', 'address', 'text']),
            ],
        ],
        'rsvp' => [
            'whatsapp' => post_str($post, ['rsvp', 'whatsapp']),
            'note' => post_str($post, ['rsvp', 'note']),
            'messageTemplate' => post_str($post, ['rsvp', 'messageTemplate']),
        ],
        'closing' => [
            'text' => post_str($post, ['closing', 'text']),
            'thanks' => post_str($post, ['closing', 'thanks']),
            'signature' => post_str($post, ['closing', 'signature']),
        ],
    ];

    /* Foto yang diunggah menimpa kolom path. */
    foreach (['cover' => 'file_cover', 'bride' => 'file_bride', 'groom' => 'file_groom'] as $key => $field) {
        $path = upload_store_image(upload_from_request($field));
        if ($path !== null) {
            if ($key === 'cover') {
                $doc['cover']['photo'] = $path;
            } else {
                $doc['couple'][$key]['photo'] = $path;
            }
        }
    }

    /* Acara */
    foreach (post_array($post, 'events') as $index => $row) {
        if (!is_array($row)) {
            continue;
        }
        $start = combine_local_zone(
            isset($row['calendarStart_local']) ? (string) $row['calendarStart_local'] : '',
            isset($row['calendarZone']) ? (string) $row['calendarZone'] : '+07:00'
        );
        $end = combine_local_zone(
            isset($row['calendarEnd_local']) ? (string) $row['calendarEnd_local'] : '',
            isset($row['calendarZone']) ? (string) $row['calendarZone'] : '+07:00'
        );
        $event = [
            'name' => isset($row['name']) ? (string) $row['name'] : '',
            'dateText' => isset($row['dateText']) ? (string) $row['dateText'] : '',
            'timeText' => isset($row['timeText']) ? (string) $row['timeText'] : '',
            'place' => isset($row['place']) ? (string) $row['place'] : '',
            'address' => isset($row['address']) ? (string) $row['address'] : '',
            'mapsUrl' => isset($row['mapsUrl']) ? (string) $row['mapsUrl'] : '',
            'calendarStart' => $start,
            'calendarEnd' => $end,
        ];
        // Kalau link Maps belum diisi, bikin otomatis dari tempat + alamat.
        if (trim($event['mapsUrl']) === '') {
            $query = trim($event['place'] . ' ' . $event['address']);
            if ($query !== '') {
                $event['mapsUrl'] = 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode($query);
            }
        }
        $doc['events'][] = $event;
    }

    /* Cerita */
    foreach (post_array($post, 'story') as $row) {
        if (!is_array($row)) {
            continue;
        }
        $doc['story'][] = [
            'date' => isset($row['date']) ? (string) $row['date'] : '',
            'title' => isset($row['title']) ? (string) $row['title'] : '',
            'text' => isset($row['text']) ? (string) $row['text'] : '',
        ];
    }

    /* Galeri */
    foreach (post_array($post, 'gallery') as $index => $row) {
        if (!is_array($row)) {
            continue;
        }
        $src = isset($row['src']) ? (string) $row['src'] : '';
        $uploaded = upload_store_image(upload_from_request('file_gallery', is_int($index) ? $index : (int) $index));
        if ($uploaded !== null) {
            $src = $uploaded;
        }
        $doc['gallery'][] = [
            'src' => $src,
            'caption' => isset($row['caption']) ? (string) $row['caption'] : '',
        ];
    }

    /* Rekening */
    foreach (post_array($post, 'accounts') as $row) {
        if (!is_array($row)) {
            continue;
        }
        $doc['gift']['accounts'][] = [
            'bank' => isset($row['bank']) ? (string) $row['bank'] : '',
            'number' => isset($row['number']) ? (string) $row['number'] : '',
            'holder' => isset($row['holder']) ? (string) $row['holder'] : '',
        ];
    }

    /* Buang baris yang benar-benar kosong. */
    $doc = content_normalize($doc);
    $doc['events'] = array_values(array_filter($doc['events'], static function (array $row): bool {
        return implode('', $row) !== '';
    }));
    $doc['story'] = array_values(array_filter($doc['story'], static function (array $row): bool {
        return implode('', $row) !== '';
    }));
    $doc['gallery'] = array_values(array_filter($doc['gallery'], static function (array $row): bool {
        return $row['src'] !== '' || $row['caption'] !== '';
    }));
    $doc['gift']['accounts'] = array_values(array_filter($doc['gift']['accounts'], static function (array $row): bool {
        return implode('', $row) !== '';
    }));

    return content_normalize($doc);
}

/* ---------------- Aksi ---------------- */

$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$action = (string) ($_POST['action'] ?? $_GET['action'] ?? '');
$loginError = '';

/* Form terlalu besar: PHP membuang seluruh isi POST. */
if ($isPost && empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    $loginError = '';
    flash('Kiriman form terlalu besar (kemungkinan fotonya melebihi batas server). Perkecil foto atau naikkan post_max_size di PHP.', 'error');
    redirect(app_url('admin/'));
}

if ($action === 'logout') {
    if ($isPost && !csrf_valid($_POST['csrf'] ?? null)) {
        flash('Sesi form kedaluwarsa. Silakan keluar lagi.', 'error');
        redirect(app_url('admin/'));
    }
    auth_logout();
    redirect(app_url('admin/'));
}

if ($isPost && $action === 'login') {
    if (!auth_is_configured()) {
        $loginError = 'Password admin belum diisi. Lihat petunjuk di bawah.';
    } elseif (!csrf_valid($_POST['csrf'] ?? null)) {
        $loginError = 'Sesi form kedaluwarsa. Coba kirim lagi.';
    } elseif (auth_is_throttled()) {
        $loginError = 'Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.';
    } elseif (!auth_password_matches((string) ($_POST['password'] ?? ''))) {
        auth_note_failure();
        $loginError = 'Password salah.';
    } else {
        auth_note_success();
        auth_login();
        flash('Selamat datang. Semua perubahan di halaman ini langsung tersimpan ke database.', 'ok');
        redirect(app_url('admin/'));
    }
}

$loggedIn = auth_is_logged_in();

if ($loggedIn && $isPost && $action !== 'login') {
    if (!csrf_valid($_POST['csrf'] ?? null)) {
        flash('Sesi form kedaluwarsa. Halaman dimuat ulang, silakan ulangi perubahan terakhir.', 'error');
        redirect(app_url('admin/'));
    }

    if ($action === 'save') {
        try {
            $saved = db_write_doc(doc_from_request($_POST, $_FILES));
            $photos = count(content_photo_paths($saved));
            flash('Tersimpan. Undangan sekarang memakai isi terbaru (' . $photos . ' foto terpasang).', 'ok');
        } catch (Throwable $error) {
            flash('Gagal menyimpan: ' . $error->getMessage(), 'error');
        }
        redirect(app_url('admin/'));
    }

    if ($action === 'export-write') {
        $target = cfg('site_dir') . '/content.js';
        $text = content_to_js(db_read_doc());
        $written = @file_put_contents($target, $text);
        if ($written === false) {
            flash('content.js gagal ditulis ke ' . $target . '. Pastikan folder situs bisa ditulis user Apache, atau ubah site_dir di config.php.', 'error');
        } else {
            flash('content.js diperbarui (' . $written . ' byte) di ' . $target . '. Commit dan push supaya GitHub Pages ikut berubah.', 'ok');
        }
        redirect(app_url('admin/'));
    }

    if ($action === 'download') {
        $text = content_to_js(db_read_doc());
        header('Content-Type: application/javascript; charset=utf-8');
        header('Content-Disposition: attachment; filename="content.js"');
        header('Content-Length: ' . strlen($text));
        header('Cache-Control: no-store');
        echo $text;
        exit;
    }

    if ($action === 'reseed') {
        db()->beginTransaction();
        try {
            db()->exec('DELETE FROM settings');
            db()->exec('DELETE FROM people');
            db()->exec('DELETE FROM events');
            db()->exec('DELETE FROM story');
            db()->exec('DELETE FROM gallery');
            db()->exec('DELETE FROM gift_accounts');
            db()->commit();
        } catch (Throwable $error) {
            db()->rollBack();
            flash('Gagal mengosongkan database: ' . $error->getMessage(), 'error');
            redirect(app_url('admin/'));
        }
        seed_if_empty();
        flash('Database diisi ulang dari seed.json (salinan content.js saat aplikasi dibuat).', 'ok');
        redirect(app_url('admin/'));
    }
}

/* ---------------- Tampilan ---------------- */

$flashes = take_flashes();

if (!$loggedIn) {
    $loginConfigured = auth_is_configured();
    require __DIR__ . '/login.php';
    exit;
}

seed_if_empty();
$doc = db_read_doc();
$stats = db_stats();

$dbFile = cfg('data_dir') . '/undangan.db';
$uploadDir = cfg('upload_dir');
$siteContent = cfg('site_dir') . '/content.js';

require __DIR__ . '/editor.php';
