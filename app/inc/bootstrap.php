<?php
/* ============================================================
   PENGATURAN DASAR
   ------------------------------------------------------------
   Membaca config.php (kalau ada) dan menyiapkan helper kecil
   yang dipakai halaman undangan maupun halaman admin.
   ============================================================ */

define('APP_ROOT', dirname(__DIR__));

/**
 * Seluruh pengaturan aplikasi, sudah digabung dengan nilai default.
 */
function app_config(): array
{
    static $config = null;
    if (is_array($config)) {
        return $config;
    }

    $envPassword = getenv('ADMIN_PASSWORD');
    $defaults = [
        'admin_password' => $envPassword === false ? '' : $envPassword,
        'data_dir' => APP_ROOT . '/data',
        'upload_dir' => APP_ROOT . '/uploads',
        'site_dir' => dirname(APP_ROOT),
        'session_hours' => 12,
        'cookie_secure' => 'auto',
        'max_upload_bytes' => 8 * 1024 * 1024,
        'max_image_side' => 1600,
    ];

    $fromFile = [];
    $file = APP_ROOT . '/config.php';
    if (is_file($file)) {
        $loaded = require $file;
        if (is_array($loaded)) {
            $fromFile = $loaded;
        }
    }

    $config = array_merge($defaults, $fromFile);

    foreach (['data_dir', 'upload_dir', 'site_dir'] as $key) {
        $path = str_replace('\\', '/', (string) $config[$key]);
        $config[$key] = rtrim($path, '/');
    }
    $config['session_hours'] = max(1, (int) $config['session_hours']);
    $config['max_upload_bytes'] = max(1024, (int) $config['max_upload_bytes']);
    $config['max_image_side'] = max(400, (int) $config['max_image_side']);

    return $config;
}

function cfg(string $key, $default = null)
{
    $config = app_config();
    return array_key_exists($key, $config) ? $config[$key] : $default;
}

/** Escape untuk HTML. */
function h($value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Path aplikasi di server, tanpa garis miring di akhir.
 * Contoh: '' kalau aplikasi di akar domain, '/undangan' kalau di subfolder.
 */
function base_path(): string
{
    static $base = null;
    if ($base !== null) {
        return $base;
    }

    $script = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
    $dir = dirname($script);
    if ($dir === '/' || $dir === '.') {
        $dir = '';
    }
    if (substr($dir, -6) === '/admin') {
        $dir = substr($dir, 0, -6);
    }
    $base = rtrim($dir, '/');
    return $base;
}

/** URL ke sebuah file di dalam folder aplikasi. */
function app_url(string $path = ''): string
{
    $clean = ltrim($path, '/');
    return base_path() . '/' . $clean;
}

/** URL absolut (dipakai untuk og:image supaya preview link benar). */
function absolute_url(string $path): string
{
    $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
    if ($host === '') {
        return app_url($path);
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    return ($https ? 'https' : 'http') . '://' . $host . app_url($path);
}

function request_is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function redirect(string $url): void
{
    header('Location: ' . $url);
    exit;
}

/* ---------------- Pesan sekali tampil ---------------- */

function flash(string $message, string $kind = 'ok'): void
{
    if (!isset($_SESSION['flash']) || !is_array($_SESSION['flash'])) {
        $_SESSION['flash'] = [];
    }
    $_SESSION['flash'][] = ['message' => $message, 'kind' => $kind];
}

function take_flashes(): array
{
    $items = isset($_SESSION['flash']) && is_array($_SESSION['flash']) ? $_SESSION['flash'] : [];
    unset($_SESSION['flash']);
    return $items;
}

/* ---------------- Token form ---------------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf']) || !is_string($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function csrf_valid($token): bool
{
    return is_string($token) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $token);
}

/* ---------------- Pembacaan input ---------------- */

/** Ambil nilai teks dari array POST lewat path, misal post_str($post, ['cover', 'photo']). */
function post_str(array $source, array $path, string $default = ''): string
{
    $value = $source;
    foreach ($path as $key) {
        if (!is_array($value) || !array_key_exists($key, $value)) {
            return $default;
        }
        $value = $value[$key];
    }
    return is_string($value) ? $value : $default;
}

function post_array(array $source, string $key): array
{
    return isset($source[$key]) && is_array($source[$key]) ? $source[$key] : [];
}

/* ---------------- Halaman galat sederhana ---------------- */

function fail(string $title, string $detail, int $status = 500): void
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: text/html; charset=utf-8');
    }
    echo '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">';
    echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>' . h($title) . '</title><style>';
    echo 'body{margin:0;padding:32px 20px;background:#f6f1e7;color:#3b3227;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}';
    echo 'main{max-width:640px;margin:0 auto;background:#fffdf8;border:1px solid #e2d8c6;border-radius:14px;padding:24px 22px}';
    echo 'h1{font-size:20px;margin:0 0 10px}code{background:#f1e9db;padding:2px 6px;border-radius:5px;font-size:14px}';
    echo 'p{margin:0 0 12px}</style></head><body><main>';
    echo '<h1>' . h($title) . '</h1>';
    echo '<p>' . $detail . '</p>';
    echo '</main></body></html>';
    exit;
}
