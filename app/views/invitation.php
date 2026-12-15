<?php
/* Kerangka halaman undangan. Isinya sama dengan index.html di root repo,
   hanya saja judul, deskripsi, dan window.UNDANGAN diisi dari database. */
if (!isset($doc)) {
    http_response_code(404);
    exit;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title><?= h($pageTitle) ?></title>
  <meta name="description" id="page-description" content="<?= h($description) ?>" />
  <meta name="theme-color" content="#f6f1e7" />
  <meta property="og:type" content="website" />
  <meta property="og:title" id="og-title" content="<?= h($pageTitle) ?>" />
  <meta property="og:description" id="og-description" content="<?= h($description) ?>" />
<?php if ($coverPhoto !== ''): ?>
  <meta property="og:image" content="<?= h(absolute_url($coverPhoto)) ?>" />
<?php endif; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Jost:wght@300;400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="<?= h(app_url('assets/styles.css')) ?>" />
</head>
<body class="is-locked">

  <!-- ============ LAYAR PEMBUKA ============ -->
  <div class="gate" id="gate">
    <div class="gate__inner">
      <div class="gate__arch">
        <p class="gate__eyebrow" id="gate-eyebrow"><?= h($doc['cover']['eyebrow'] !== '' ? $doc['cover']['eyebrow'] : 'The Wedding Of') ?></p>
        <h1 class="gate__names" id="gate-names"><?= h($brideNick) ?> &amp; <?= h($groomNick) ?></h1>
        <span class="rule rule--light" aria-hidden="true"></span>
        <p class="gate__date" id="gate-date"><?= h($doc['cover']['dateText']) ?></p>
        <button class="btn btn--ghost" id="open-button" type="button">
          <span id="open-label"><?= h($doc['cover']['openLabel'] !== '' ? $doc['cover']['openLabel'] : 'Buka Undangan') ?></span>
        </button>
      </div>
    </div>
  </div>

  <!-- ============ ISI UNDANGAN ============ -->
  <main id="app"></main>

  <!-- ============ NAVIGASI BAWAH ============ -->
  <nav class="dock" id="dock" aria-label="Navigasi undangan" hidden></nav>

  <!-- ============ LIGHTBOX GALERI ============ -->
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Galeri foto" hidden>
    <button class="lightbox__close" id="lightbox-close" type="button" aria-label="Tutup">&times;</button>
    <button class="lightbox__nav lightbox__nav--prev" id="lightbox-prev" type="button" aria-label="Sebelumnya">&#8249;</button>
    <figure class="lightbox__figure">
      <img id="lightbox-img" alt="" />
      <figcaption id="lightbox-caption"></figcaption>
    </figure>
    <button class="lightbox__nav lightbox__nav--next" id="lightbox-next" type="button" aria-label="Berikutnya">&#8250;</button>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script>
    window.UNDANGAN = <?= $contentJson ?>;
  </script>
  <script src="<?= h(app_url('assets/app.js')) ?>"></script>
</body>
</html>
