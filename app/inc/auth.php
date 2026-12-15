<?php
/* ============================================================
   LOGIN ADMIN
   ------------------------------------------------------------
   Sesi PHP biasa dengan cookie HttpOnly, plus pembatas
   percobaan password salah.
   ============================================================ */

const LOGIN_MAX_ATTEMPTS = 8;
const LOGIN_WINDOW_SECONDS = 900; // 15 menit

function auth_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $secure = cfg('cookie_secure');
    $https = $secure === 'auto' ? request_is_https() : (bool) $secure;

    session_name('undangan_admin');
    session_set_cookie_params([
        'lifetime' => cfg('session_hours') * 3600,
        'path' => base_path() === '' ? '/' : base_path() . '/',
        'httponly' => true,
        'secure' => $https,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function auth_is_configured(): bool
{
    return trim((string) cfg('admin_password', '')) !== '';
}

function auth_password_matches(string $password): bool
{
    $expected = (string) cfg('admin_password', '');
    if ($expected === '') {
        return false;
    }
    // Hash dari password_hash() juga diterima.
    if (preg_match('/^\$2[aby]\$|^\$argon2/', $expected)) {
        return password_verify($password, $expected);
    }
    return hash_equals($expected, $password);
}

function auth_is_logged_in(): bool
{
    if (empty($_SESSION['admin']) || $_SESSION['admin'] !== true) {
        return false;
    }
    $until = (int) ($_SESSION['admin_until'] ?? 0);
    if ($until > 0 && time() > $until) {
        auth_logout();
        return false;
    }
    return true;
}

function auth_login(): void
{
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    $_SESSION['admin_until'] = time() + cfg('session_hours') * 3600;
}

function auth_logout(): void
{
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }
}

function auth_client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 64);
}

function auth_is_throttled(): bool
{
    return login_attempts_count(auth_client_ip(), LOGIN_WINDOW_SECONDS) >= LOGIN_MAX_ATTEMPTS;
}

function auth_note_failure(): void
{
    login_attempts_add(auth_client_ip());
}

function auth_note_success(): void
{
    login_attempts_clear(auth_client_ip());
}
