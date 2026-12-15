<?php
/* Halaman masuk admin. */
if (!isset($flashes)) {
    http_response_code(404);
    exit;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Masuk Admin Undangan</title>
  <link rel="stylesheet" href="<?= h(app_url('admin/admin.css')) ?>" />
</head>
<body>
  <main class="login">
    <?php foreach ($flashes as $item): ?>
      <div class="flash flash--<?= h($item['kind'] === 'error' ? 'error' : 'ok') ?>"><?= h($item['message']) ?></div>
    <?php endforeach; ?>

    <div class="card">
      <h1 class="login__title">Admin Undangan</h1>
      <?php if (!empty($loginConfigured)): ?>
        <p class="login__hint">Masukkan password untuk mengubah isi undangan.</p>
        <?php if ($loginError !== ''): ?>
          <div class="flash flash--error"><?= h($loginError) ?></div>
        <?php endif; ?>
        <form method="post" action="<?= h(app_url('admin/')) ?>" autocomplete="off">
          <input type="hidden" name="action" value="login" />
          <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />
          <label class="field">
            <span class="field__label">Password</span>
            <input type="password" name="password" required autofocus autocomplete="current-password" />
          </label>
          <button class="btn btn--primary btn--block" type="submit">Masuk</button>
        </form>
      <?php else: ?>
        <p class="login__hint">Password admin belum diisi, jadi halaman ini belum bisa dipakai.</p>
        <div class="note">
          <strong>Yang perlu dilakukan:</strong><br />
          1. Di folder <code>app/</code>, salin <code>config.example.php</code> menjadi <code>config.php</code>.<br />
          2. Buka <code>config.php</code>, isi <code>admin_password</code> dengan password panjang pilihanmu.<br />
          3. Muat ulang halaman ini.<br /><br />
          Lewat terminal:<br />
          <code>cd app &amp;&amp; cp config.example.php config.php &amp;&amp; nano config.php</code>
        </div>
        <p class="field__hint">File <code>config.php</code> tidak ikut masuk git, jadi password-nya aman.</p>
      <?php endif; ?>
    </div>

    <p class="footer"><a href="<?= h(app_url('')) ?>">Lihat undangan</a></p>
  </main>
</body>
</html>
