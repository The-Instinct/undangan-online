<?php
/* ============================================================
   ISI UNDANGAN
   ------------------------------------------------------------
   - Pembersih data sebelum masuk database (content_normalize).
   - Penulis file content.js untuk situs statis (content_to_js).
   - Pengisian database pertama kali dari seed.json, yang isinya
     diambil dari content.js yang sekarang dipakai situs.
   ============================================================ */

const CONTENT_LIMITS = [
    'short' => 200,
    'medium' => 600,
    'long' => 4000,
    'list' => 40,
];

function content_str($value, int $max = 600): string
{
    if ($value === null || is_array($value)) {
        return '';
    }
    $text = str_replace(["\r\n", "\r"], "\n", (string) $value);
    return mb_substr($text, 0, $max, 'UTF-8');
}

function content_line($value, int $max = 200): string
{
    $text = content_str($value, $max);
    $text = preg_replace('/\n+/', ' ', $text);
    return trim((string) $text);
}

/**
 * Path foto: boleh nama file di folder uploads, nama file di folder situs,
 * atau URL http(s). Selain itu dikosongkan supaya tidak bisa dipakai
 * keluar dari folder foto.
 */
function content_photo($value): string
{
    $text = trim(content_str($value, 300));
    if ($text === '') {
        return '';
    }
    if (preg_match('#^https?://[^\s]+$#i', $text)) {
        return $text;
    }
    if (strpos($text, '..') !== false) {
        return '';
    }
    if (!preg_match('#^[A-Za-z0-9._/-]+$#', $text)) {
        return '';
    }
    return ltrim($text, '/');
}

function content_url($value): string
{
    $text = trim(content_str($value, 600));
    if ($text === '') {
        return '';
    }
    if (preg_match('#^https?://[^\s]+$#i', $text)) {
        return $text;
    }
    if (strpos($text, '..') !== false) {
        return '';
    }
    if (preg_match('#^[A-Za-z0-9._/?=&%+:;#-]+$#', $text)) {
        return $text;
    }
    return '';
}

function content_phone($value): string
{
    return preg_replace('/[^0-9]/', '', content_str($value, 30)) ?? '';
}

/** Tanggal ISO dengan zona waktu, misal 2027-03-20T08:00:00+07:00. */
function content_iso($value): string
{
    $text = trim(content_str($value, 40));
    if ($text === '') {
        return '';
    }
    if (preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/', $text)) {
        return $text;
    }
    $stamp = strtotime($text);
    return $stamp === false ? '' : gmdate('Y-m-d\TH:i:s\Z', $stamp);
}

function content_obj($value): array
{
    return is_array($value) ? $value : [];
}

function content_list($value): array
{
    return is_array($value) ? array_values($value) : [];
}

function content_person($input): array
{
    $person = content_obj($input);
    return [
        'nick' => content_line($person['nick'] ?? '', 80),
        'full' => content_line($person['full'] ?? '', 160),
        'parents' => trim(content_str($person['parents'] ?? '', 400)),
        'photo' => content_photo($person['photo'] ?? ''),
        'instagram' => ltrim(content_line($person['instagram'] ?? '', 80), '@'),
    ];
}

/** Rapikan seluruh dokumen supaya bentuknya selalu sama. */
function content_normalize($input): array
{
    $doc = content_obj($input);
    $meta = content_obj($doc['meta'] ?? []);
    $cover = content_obj($doc['cover'] ?? []);
    $quote = content_obj($doc['quote'] ?? []);
    $couple = content_obj($doc['couple'] ?? []);
    $countdown = content_obj($doc['countdown'] ?? []);
    $gift = content_obj($doc['gift'] ?? []);
    $address = content_obj($gift['address'] ?? []);
    $rsvp = content_obj($doc['rsvp'] ?? []);
    $closing = content_obj($doc['closing'] ?? []);

    $events = [];
    foreach (array_slice(content_list($doc['events'] ?? []), 0, 10) as $item) {
        $event = content_obj($item);
        $events[] = [
            'name' => content_line($event['name'] ?? '', 80),
            'dateText' => content_line($event['dateText'] ?? '', 120),
            'timeText' => content_line($event['timeText'] ?? '', 80),
            'place' => content_line($event['place'] ?? '', 160),
            'address' => trim(content_str($event['address'] ?? '', 400)),
            'mapsUrl' => content_url($event['mapsUrl'] ?? ''),
            'calendarStart' => content_iso($event['calendarStart'] ?? ''),
            'calendarEnd' => content_iso($event['calendarEnd'] ?? ''),
        ];
    }

    $story = [];
    foreach (array_slice(content_list($doc['story'] ?? []), 0, 20) as $item) {
        $one = content_obj($item);
        $story[] = [
            'date' => content_line($one['date'] ?? '', 40),
            'title' => content_line($one['title'] ?? '', 120),
            'text' => trim(content_str($one['text'] ?? '', 1200)),
        ];
    }

    $gallery = [];
    foreach (array_slice(content_list($doc['gallery'] ?? []), 0, CONTENT_LIMITS['list']) as $item) {
        $one = content_obj($item);
        $gallery[] = [
            'src' => content_photo($one['src'] ?? ''),
            'caption' => content_line($one['caption'] ?? '', 160),
        ];
    }

    $accounts = [];
    foreach (array_slice(content_list($gift['accounts'] ?? []), 0, 10) as $item) {
        $one = content_obj($item);
        $accounts[] = [
            'bank' => content_line($one['bank'] ?? '', 80),
            'number' => content_line($one['number'] ?? '', 60),
            'holder' => content_line($one['holder'] ?? '', 120),
        ];
    }

    return [
        'meta' => [
            'title' => content_line($meta['title'] ?? '', 160),
            'description' => trim(content_str($meta['description'] ?? '', 400)),
        ],
        'cover' => [
            'eyebrow' => content_line($cover['eyebrow'] ?? '', 80),
            'brideNick' => content_line($cover['brideNick'] ?? '', 60),
            'groomNick' => content_line($cover['groomNick'] ?? '', 60),
            'dateText' => content_line($cover['dateText'] ?? '', 120),
            'photo' => content_photo($cover['photo'] ?? ''),
            'openLabel' => content_line($cover['openLabel'] ?? '', 60),
        ],
        'quote' => [
            'text' => trim(content_str($quote['text'] ?? '', 800)),
            'source' => content_line($quote['source'] ?? '', 120),
        ],
        'couple' => [
            'bride' => content_person($couple['bride'] ?? []),
            'groom' => content_person($couple['groom'] ?? []),
        ],
        'countdown' => [
            'target' => content_iso($countdown['target'] ?? ''),
            'label' => content_line($countdown['label'] ?? '', 120),
        ],
        'events' => $events,
        'story' => $story,
        'gallery' => $gallery,
        'gift' => [
            'note' => trim(content_str($gift['note'] ?? '', 800)),
            'accounts' => $accounts,
            'address' => [
                'label' => content_line($address['label'] ?? '', 120),
                'text' => trim(content_str($address['text'] ?? '', 400)),
            ],
        ],
        'rsvp' => [
            'whatsapp' => content_phone($rsvp['whatsapp'] ?? ''),
            'note' => trim(content_str($rsvp['note'] ?? '', 800)),
            'messageTemplate' => trim(content_str($rsvp['messageTemplate'] ?? '', 600)),
        ],
        'closing' => [
            'text' => trim(content_str($closing['text'] ?? '', 800)),
            'thanks' => content_line($closing['thanks'] ?? '', 120),
            'signature' => content_line($closing['signature'] ?? '', 120),
        ],
    ];
}

/** Dokumen menjadi isi file content.js untuk situs statis. */
function content_to_js(array $doc): string
{
    $header = "/* ============================================================\n"
        . "   FILE KONTEN UNDANGAN (DIHASILKAN OTOMATIS)\n"
        . "   ------------------------------------------------------------\n"
        . "   File ini dibuat oleh aplikasi admin di folder app/.\n"
        . "   Jangan diedit manual di sini: perubahan akan tertimpa saat\n"
        . "   tombol \"Tulis content.js\" ditekan di halaman admin.\n"
        . "\n"
        . "   Untuk mengubah isi undangan, buka halaman admin aplikasi.\n"
        . "   ============================================================ */\n\n";

    $json = json_encode(content_normalize($doc), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    return $header . 'window.UNDANGAN = ' . $json . ";\n";
}

/** Semua path foto yang dipakai dokumen. */
function content_photo_paths(array $doc): array
{
    $paths = [
        $doc['cover']['photo'] ?? '',
        $doc['couple']['bride']['photo'] ?? '',
        $doc['couple']['groom']['photo'] ?? '',
    ];
    foreach ($doc['gallery'] ?? [] as $item) {
        $paths[] = $item['src'] ?? '';
    }
    return array_values(array_filter($paths, static function ($path) {
        return is_string($path) && $path !== '' && !preg_match('#^https?://#i', $path);
    }));
}

/**
 * Pindahkan foto contoh dari folder situs ke folder uploads aplikasi,
 * supaya folder app/ bisa berdiri sendiri tanpa folder situs.
 */
function content_adopt_photos(array &$doc): void
{
    $siteDir = cfg('site_dir');
    $uploadDir = cfg('upload_dir');
    if (!is_dir($uploadDir)) {
        @mkdir($uploadDir, 0775, true);
    }

    $map = [];
    foreach (content_photo_paths($doc) as $path) {
        if (strpos($path, 'uploads/') === 0) {
            continue;
        }
        $name = basename($path);
        $target = $uploadDir . '/' . $name;
        // Salin dari folder situs kalau fotonya belum ada di folder uploads.
        if (!is_file($target)) {
            $source = $siteDir . '/' . $path;
            if (is_file($source)) {
                @copy($source, $target);
            }
        }
        if (is_file($target)) {
            $map[$path] = 'uploads/' . $name;
        }
    }

    if (!$map) {
        return;
    }

    $swap = static function ($value) use ($map): string {
        $text = (string) $value;
        return $map[$text] ?? $text;
    };

    $doc['cover']['photo'] = $swap($doc['cover']['photo'] ?? '');
    foreach (['bride', 'groom'] as $role) {
        $doc['couple'][$role]['photo'] = $swap($doc['couple'][$role]['photo'] ?? '');
    }
    foreach ($doc['gallery'] as $index => $item) {
        $doc['gallery'][$index]['src'] = $swap($item['src'] ?? '');
    }
}

/**
 * Isi database untuk pertama kali.
 * Sumber: seed.json (salinan content.js saat aplikasi ini dibuat).
 * Mengembalikan keterangan sumber, atau null kalau database sudah berisi.
 */
function seed_if_empty(): ?string
{
    if (!db_is_empty()) {
        return null;
    }

    $seedFile = APP_ROOT . '/seed.json';
    if (!is_file($seedFile)) {
        return null;
    }
    $raw = file_get_contents($seedFile);
    $data = json_decode((string) $raw, true);
    if (!is_array($data)) {
        return null;
    }

    content_adopt_photos($data);
    db_write_doc($data);
    db_meta_set('seeded_at', gmdate('Y-m-d\TH:i:s\Z'));
    return 'seed.json';
}

/** Isi undangan yang siap dipakai halaman publik. */
function content_doc(): array
{
    seed_if_empty();
    return db_read_doc();
}
