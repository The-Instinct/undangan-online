<?php
/* ============================================================
   DATABASE
   ------------------------------------------------------------
   SQLite lewat PDO. Semua isi undangan disimpan di sini,
   bukan lagi di content.js.
   ============================================================ */

function db_schema_sql(): string
{
    return <<<'SQL'
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS people (
  role      TEXT PRIMARY KEY CHECK (role IN ('bride', 'groom')),
  nick      TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  parents   TEXT NOT NULL DEFAULT '',
  photo     TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS events (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  name           TEXT NOT NULL DEFAULT '',
  date_text      TEXT NOT NULL DEFAULT '',
  time_text      TEXT NOT NULL DEFAULT '',
  place          TEXT NOT NULL DEFAULT '',
  address        TEXT NOT NULL DEFAULT '',
  maps_url       TEXT NOT NULL DEFAULT '',
  calendar_start TEXT NOT NULL DEFAULT '',
  calendar_end   TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS story (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  date_text  TEXT NOT NULL DEFAULT '',
  title      TEXT NOT NULL DEFAULT '',
  body       TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS gallery (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  src        TEXT NOT NULL DEFAULT '',
  caption    TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS gift_accounts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  bank       TEXT NOT NULL DEFAULT '',
  number     TEXT NOT NULL DEFAULT '',
  holder     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT NOT NULL,
  ts INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS login_attempts_ts ON login_attempts (ts);
SQL;
}

/** Koneksi database (satu koneksi per permintaan). */
function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dir = cfg('data_dir');
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    if (!is_dir($dir) || !is_writable($dir)) {
        fail(
            'Folder database belum bisa ditulis',
            'Aplikasi perlu membuat file database di <code>' . h($dir) . '</code>.<br><br>'
            . 'Di server, jalankan:<br><code>sudo mkdir -p ' . h($dir) . ' &amp;&amp; sudo chown -R www-data:www-data ' . h($dir) . '</code><br><br>'
            . 'Atau ubah <code>data_dir</code> di <code>config.php</code> ke folder lain yang bisa ditulis.'
        );
    }

    $file = $dir . '/undangan.db';
    try {
        $pdo = new PDO('sqlite:' . $file, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec(db_schema_sql());
    } catch (Throwable $error) {
        fail(
            'Database tidak bisa dibuka',
            'File: <code>' . h($file) . '</code><br>Pesan: ' . h($error->getMessage()) . '<br><br>'
            . 'Pastikan folder <code>data/</code> bisa ditulis user Apache (www-data).'
        );
    }

    return $pdo;
}

/** Daftar nilai tunggal (satu baris di tabel settings) beserta posisinya di dokumen. */
function doc_scalars(): array
{
    return [
        ['meta.title', ['meta', 'title']],
        ['meta.description', ['meta', 'description']],
        ['cover.eyebrow', ['cover', 'eyebrow']],
        ['cover.brideNick', ['cover', 'brideNick']],
        ['cover.groomNick', ['cover', 'groomNick']],
        ['cover.dateText', ['cover', 'dateText']],
        ['cover.photo', ['cover', 'photo']],
        ['cover.openLabel', ['cover', 'openLabel']],
        ['quote.text', ['quote', 'text']],
        ['quote.source', ['quote', 'source']],
        ['countdown.target', ['countdown', 'target']],
        ['countdown.label', ['countdown', 'label']],
        ['gift.note', ['gift', 'note']],
        ['gift.address.label', ['gift', 'address', 'label']],
        ['gift.address.text', ['gift', 'address', 'text']],
        ['rsvp.whatsapp', ['rsvp', 'whatsapp']],
        ['rsvp.note', ['rsvp', 'note']],
        ['rsvp.messageTemplate', ['rsvp', 'messageTemplate']],
        ['closing.text', ['closing', 'text']],
        ['closing.thanks', ['closing', 'thanks']],
        ['closing.signature', ['closing', 'signature']],
    ];
}

function db_is_empty(): bool
{
    $row = db()->query('SELECT COUNT(*) AS n FROM settings')->fetch();
    return !$row || (int) $row['n'] === 0;
}

/** Susun dokumen undangan lengkap dari database. */
function db_read_doc(): array
{
    $pdo = db();

    $values = [];
    foreach ($pdo->query('SELECT key, value FROM settings') as $row) {
        $values[$row['key']] = $row['value'];
    }

    $doc = [
        'meta' => [],
        'cover' => [],
        'quote' => [],
        'couple' => ['bride' => [], 'groom' => []],
        'countdown' => [],
        'events' => [],
        'story' => [],
        'gallery' => [],
        'gift' => ['note' => '', 'accounts' => [], 'address' => []],
        'rsvp' => [],
        'closing' => [],
    ];

    foreach (doc_scalars() as [$key, $path]) {
        $target = &$doc;
        foreach ($path as $step) {
            if (!isset($target[$step]) || !is_array($target[$step])) {
                $target[$step] = [];
            }
            $target = &$target[$step];
        }
        $target = (string) ($values[$key] ?? '');
        unset($target);
    }

    foreach ($pdo->query('SELECT role, nick, full_name, parents, photo, instagram FROM people') as $row) {
        $role = $row['role'];
        if (!isset($doc['couple'][$role])) {
            continue;
        }
        $doc['couple'][$role] = [
            'nick' => $row['nick'],
            'full' => $row['full_name'],
            'parents' => $row['parents'],
            'photo' => $row['photo'],
            'instagram' => $row['instagram'],
        ];
    }

    foreach ($pdo->query('SELECT name, date_text, time_text, place, address, maps_url, calendar_start, calendar_end FROM events ORDER BY sort_order, id') as $row) {
        $doc['events'][] = [
            'name' => $row['name'],
            'dateText' => $row['date_text'],
            'timeText' => $row['time_text'],
            'place' => $row['place'],
            'address' => $row['address'],
            'mapsUrl' => $row['maps_url'],
            'calendarStart' => $row['calendar_start'],
            'calendarEnd' => $row['calendar_end'],
        ];
    }

    foreach ($pdo->query('SELECT date_text, title, body FROM story ORDER BY sort_order, id') as $row) {
        $doc['story'][] = ['date' => $row['date_text'], 'title' => $row['title'], 'text' => $row['body']];
    }

    foreach ($pdo->query('SELECT src, caption FROM gallery ORDER BY sort_order, id') as $row) {
        $doc['gallery'][] = ['src' => $row['src'], 'caption' => $row['caption']];
    }

    foreach ($pdo->query('SELECT bank, number, holder FROM gift_accounts ORDER BY sort_order, id') as $row) {
        $doc['gift']['accounts'][] = ['bank' => $row['bank'], 'number' => $row['number'], 'holder' => $row['holder']];
    }

    return content_normalize($doc);
}

/** Simpan seluruh dokumen ke database. */
function db_write_doc(array $input): array
{
    $pdo = db();
    $doc = content_normalize($input);

    $pdo->beginTransaction();
    try {
        $setting = $pdo->prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
        foreach (doc_scalars() as [$key, $path]) {
            $value = $doc;
            foreach ($path as $step) {
                $value = is_array($value) && array_key_exists($step, $value) ? $value[$step] : '';
            }
            $setting->execute([$key, (string) (is_scalar($value) ? $value : '')]);
        }

        $person = $pdo->prepare('INSERT INTO people (role, nick, full_name, parents, photo, instagram)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(role) DO UPDATE SET
              nick = excluded.nick, full_name = excluded.full_name, parents = excluded.parents,
              photo = excluded.photo, instagram = excluded.instagram');
        foreach (['bride', 'groom'] as $role) {
            $one = $doc['couple'][$role];
            $person->execute([$role, $one['nick'], $one['full'], $one['parents'], $one['photo'], $one['instagram']]);
        }

        $pdo->exec('DELETE FROM events');
        $insertEvent = $pdo->prepare('INSERT INTO events (sort_order, name, date_text, time_text, place, address, maps_url, calendar_start, calendar_end)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach (array_values($doc['events']) as $index => $one) {
            $insertEvent->execute([$index, $one['name'], $one['dateText'], $one['timeText'], $one['place'], $one['address'], $one['mapsUrl'], $one['calendarStart'], $one['calendarEnd']]);
        }

        $pdo->exec('DELETE FROM story');
        $insertStory = $pdo->prepare('INSERT INTO story (sort_order, date_text, title, body) VALUES (?, ?, ?, ?)');
        foreach (array_values($doc['story']) as $index => $one) {
            $insertStory->execute([$index, $one['date'], $one['title'], $one['text']]);
        }

        $pdo->exec('DELETE FROM gallery');
        $insertGallery = $pdo->prepare('INSERT INTO gallery (sort_order, src, caption) VALUES (?, ?, ?)');
        foreach (array_values($doc['gallery']) as $index => $one) {
            $insertGallery->execute([$index, $one['src'], $one['caption']]);
        }

        $pdo->exec('DELETE FROM gift_accounts');
        $insertAccount = $pdo->prepare('INSERT INTO gift_accounts (sort_order, bank, number, holder) VALUES (?, ?, ?, ?)');
        foreach (array_values($doc['gift']['accounts']) as $index => $one) {
            $insertAccount->execute([$index, $one['bank'], $one['number'], $one['holder']]);
        }

        db_meta_set('updated_at', gmdate('Y-m-d\TH:i:s\Z'));
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }

    return $doc;
}

function db_meta_get(string $key): ?string
{
    $stmt = db()->prepare('SELECT value FROM app_meta WHERE key = ?');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    return $row ? (string) $row['value'] : null;
}

function db_meta_set(string $key, string $value): void
{
    $stmt = db()->prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    $stmt->execute([$key, $value]);
}

function db_stats(): array
{
    $pdo = db();
    $count = static function (string $table) use ($pdo): int {
        $row = $pdo->query('SELECT COUNT(*) AS n FROM ' . $table)->fetch();
        return $row ? (int) $row['n'] : 0;
    };
    return [
        'events' => $count('events'),
        'story' => $count('story'),
        'gallery' => $count('gallery'),
        'accounts' => $count('gift_accounts'),
        'updatedAt' => db_meta_get('updated_at'),
        'seededAt' => db_meta_get('seeded_at'),
    ];
}

/* ---------------- Pembatas percobaan login ---------------- */

function login_attempts_count(string $ip, int $windowSeconds = 900): int
{
    $stmt = db()->prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ts >= ?');
    $stmt->execute([$ip, time() - $windowSeconds]);
    $row = $stmt->fetch();
    return $row ? (int) $row['n'] : 0;
}

function login_attempts_add(string $ip): void
{
    $pdo = db();
    $stmt = $pdo->prepare('INSERT INTO login_attempts (ip, ts) VALUES (?, ?)');
    $stmt->execute([$ip, time()]);
    $pdo->prepare('DELETE FROM login_attempts WHERE ts < ?')->execute([time() - 86400]);
}

function login_attempts_clear(string $ip): void
{
    db()->prepare('DELETE FROM login_attempts WHERE ip = ?')->execute([$ip]);
}
