<?php
/* ============================================================
   HALAMAN EDITOR UNDANGAN
   ------------------------------------------------------------
   Semua isian dikirim sekaligus lewat satu form. Setelah
   "Simpan perubahan" ditekan, isi database diganti dan halaman
   undangan langsung memakai isi baru.
   ============================================================ */

if (!isset($doc) || !is_array($doc)) {
    http_response_code(404);
    exit;
}

/** Tanggal ISO jadi tulisan yang enak dibaca (WIB). */
function pretty_time(?string $iso): string
{
    if ($iso === null || $iso === '') {
        return 'belum pernah';
    }
    try {
        $date = new DateTimeImmutable($iso);
    } catch (Throwable $error) {
        return (string) $iso;
    }
    $bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    $local = $date->setTimezone(new DateTimeZone('+07:00'));
    return $local->format('j') . ' ' . $bulan[(int) $local->format('n') - 1] . ' ' . $local->format('Y, H:i') . ' WIB';
}

/* ---------------- Pembangun isian ---------------- */

function vf_text(string $name, string $label, string $value, int $max = 200, string $hint = '', string $type = 'text', string $placeholder = ''): void
{
    ?>
    <label class="field">
      <span class="field__label"><?= h($label) ?></span>
      <input type="<?= h($type) ?>" name="<?= h($name) ?>" value="<?= h($value) ?>" maxlength="<?= (int) $max ?>" placeholder="<?= h($placeholder) ?>" autocomplete="off" />
      <?php if ($hint !== ''): ?><p class="field__hint"><?= h($hint) ?></p><?php endif; ?>
    </label>
    <?php
}

function vf_textarea(string $name, string $label, string $value, int $max = 800, int $rows = 3, string $hint = ''): void
{
    ?>
    <label class="field">
      <span class="field__label"><?= h($label) ?></span>
      <textarea name="<?= h($name) ?>" rows="<?= (int) $rows ?>" maxlength="<?= (int) $max ?>"><?= h($value) ?></textarea>
      <?php if ($hint !== ''): ?><p class="field__hint"><?= h($hint) ?></p><?php endif; ?>
    </label>
    <?php
}

function vf_photo(string $label, string $pathName, string $value, string $fileField, string $hint = ''): void
{
    $url = '';
    if ($value !== '') {
        $url = preg_match('#^https?://#i', $value) ? $value : app_url($value);
    }
    ?>
    <div class="photo">
      <div class="photo__preview"<?= $url !== '' ? ' style="background-image:url(&quot;' . h($url) . '&quot;)"' : '' ?>>
        <?php if ($url === ''): ?><span>Belum ada foto</span><?php endif; ?>
      </div>
      <div class="photo__body">
        <label class="field">
          <span class="field__label"><?= h($label) ?></span>
          <input type="text" name="<?= h($pathName) ?>" value="<?= h($value) ?>" maxlength="300" placeholder="uploads/foto.jpg" autocomplete="off" />
        </label>
        <label class="field">
          <span class="field__label">Ganti dengan file baru</span>
          <input type="file" name="<?= h($fileField) ?>" accept="image/jpeg,image/png,image/webp,image/gif" />
          <?php if ($hint !== ''): ?><p class="field__hint"><?= h($hint) ?></p><?php endif; ?>
        </label>
      </div>
    </div>
    <?php
}

function vf_zone_select(string $name, string $current): void
{
    ?>
    <select name="<?= h($name) ?>">
      <?php foreach (ZONE_OPTIONS as $value => $text): ?>
        <option value="<?= h($value) ?>"<?= $value === $current ? ' selected' : '' ?>><?= h($text) ?></option>
      <?php endforeach; ?>
    </select>
    <?php
}

function vf_datetime(string $label, string $localName, string $zoneName, string $iso, string $hint = ''): void
{
    [$local, $zone] = split_local_zone($iso);
    ?>
    <div class="field">
      <span class="field__label"><?= h($label) ?></span>
      <div class="row row--dt">
        <input type="datetime-local" name="<?= h($localName) ?>" value="<?= h($local) ?>" />
        <?php vf_zone_select($zoneName, $zone); ?>
      </div>
      <?php if ($hint !== ''): ?><p class="field__hint"><?= h($hint) ?></p><?php endif; ?>
      <p class="field__hint">Tersimpan sebagai <code><?= h($iso !== '' ? $iso : 'kosong') ?></code></p>
    </div>
    <?php
}

/* ---------------- Baris berulang ---------------- */

function render_event_row($index, array $event): void
{
    [$startLocal, $zone] = split_local_zone($event['calendarStart'] ?? '');
    [$endLocal] = split_local_zone($event['calendarEnd'] ?? '');
    $prefix = 'events[' . $index . ']';
    ?>
    <div class="item" data-group="events">
      <div class="item__head">
        <span class="item__no">Acara</span>
        <button type="button" class="item__remove" data-remove>Hapus</button>
      </div>
      <div class="row row--2">
        <?php
        vf_text($prefix . '[name]', 'Nama acara', (string) ($event['name'] ?? ''), 80, '', 'text', 'Akad Nikah');
        vf_text($prefix . '[dateText]', 'Tanggal (tulisan)', (string) ($event['dateText'] ?? ''), 120, '', 'text', 'Sabtu, 20 Maret 2027');
        ?>
      </div>
      <div class="row row--2">
        <?php
        vf_text($prefix . '[timeText]', 'Jam (tulisan)', (string) ($event['timeText'] ?? ''), 80, '', 'text', '08.00 - 10.00 WIB');
        vf_text($prefix . '[place]', 'Tempat', (string) ($event['place'] ?? ''), 160, '', 'text', 'Masjid Al-Ikhlas');
        ?>
      </div>
      <?php
      vf_textarea($prefix . '[address]', 'Alamat', (string) ($event['address'] ?? ''), 400, 2);
      vf_text($prefix . '[mapsUrl]', 'Link Google Maps', (string) ($event['mapsUrl'] ?? ''), 600, 'Kosongkan saja kalau mau dibuat otomatis dari tempat + alamat.', 'text', 'https://maps.app.goo.gl/...');
      ?>
      <div class="actions">
        <button type="button" class="btn btn--small" data-maps>Bikin link dari tempat &amp; alamat</button>
      </div>
      <div class="field">
        <span class="field__label">Zona waktu</span>
        <?php vf_zone_select($prefix . '[calendarZone]', $zone); ?>
      </div>
      <div class="row row--2">
        <label class="field">
          <span class="field__label">Mulai (tombol Simpan Tanggal)</span>
          <input type="datetime-local" name="<?= h($prefix . '[calendarStart_local]') ?>" value="<?= h($startLocal) ?>" />
        </label>
        <label class="field">
          <span class="field__label">Selesai</span>
          <input type="datetime-local" name="<?= h($prefix . '[calendarEnd_local]') ?>" value="<?= h($endLocal) ?>" />
        </label>
      </div>
    </div>
    <?php
}

function render_story_row($index, array $item): void
{
    $prefix = 'story[' . $index . ']';
    ?>
    <div class="item" data-group="story">
      <div class="item__head">
        <span class="item__no">Cerita</span>
        <button type="button" class="item__remove" data-remove>Hapus</button>
      </div>
      <div class="row row--2">
        <?php
        vf_text($prefix . '[date]', 'Tahun / tanggal', (string) ($item['date'] ?? ''), 40, '', 'text', '2019');
        vf_text($prefix . '[title]', 'Judul', (string) ($item['title'] ?? ''), 120, '', 'text', 'Pertama Bertemu');
        ?>
      </div>
      <?php vf_textarea($prefix . '[text]', 'Isi cerita', (string) ($item['text'] ?? ''), 1200, 3); ?>
    </div>
    <?php
}

function render_gallery_row($index, array $item): void
{
    $prefix = 'gallery[' . $index . ']';
    $fileField = is_int($index) || ctype_digit((string) $index)
        ? 'file_gallery[' . $index . ']'
        : 'file_gallery[__i__]';
    ?>
    <div class="item" data-group="gallery">
      <div class="item__head">
        <span class="item__no">Foto</span>
        <button type="button" class="item__remove" data-remove>Hapus</button>
      </div>
      <?php vf_photo('Foto', $prefix . '[src]', (string) ($item['src'] ?? ''), $fileField); ?>
      <?php vf_text($prefix . '[caption]', 'Keterangan foto', (string) ($item['caption'] ?? ''), 160, '', 'text', 'Momen pertama'); ?>
    </div>
    <?php
}

function render_account_row($index, array $item): void
{
    $prefix = 'accounts[' . $index . ']';
    ?>
    <div class="item" data-group="accounts">
      <div class="item__head">
        <span class="item__no">Rekening</span>
        <button type="button" class="item__remove" data-remove>Hapus</button>
      </div>
      <div class="row row--3">
        <?php
        vf_text($prefix . '[bank]', 'Bank / e-wallet', (string) ($item['bank'] ?? ''), 80, '', 'text', 'BCA');
        vf_text($prefix . '[number]', 'Nomor', (string) ($item['number'] ?? ''), 60, '', 'text', '1234567890');
        vf_text($prefix . '[holder]', 'Atas nama', (string) ($item['holder'] ?? ''), 120);
        ?>
      </div>
    </div>
    <?php
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Admin Undangan</title>
  <link rel="stylesheet" href="<?= h(app_url('admin/admin.css')) ?>" />
</head>
<body>

<header class="topbar">
  <div class="topbar__inner">
    <h1 class="topbar__title">
      Admin Undangan
      <small><?= h($doc['cover']['brideNick']) ?> &amp; <?= h($doc['cover']['groomNick']) ?> &middot; <?= h($doc['cover']['dateText']) ?></small>
    </h1>
    <div class="topbar__links">
      <a class="btn btn--small" href="<?= h(app_url('')) ?>" target="_blank" rel="noopener">Lihat undangan</a>
      <form method="post" action="<?= h(app_url('admin/')) ?>">
        <input type="hidden" name="action" value="logout" />
        <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />
        <button class="btn btn--small" type="submit">Keluar</button>
      </form>
    </div>
  </div>
</header>

<div class="wrap">
  <?php foreach ($flashes as $item): ?>
    <div class="flash flash--<?= h($item['kind'] === 'error' ? 'error' : 'ok') ?>"><?= h($item['message']) ?></div>
  <?php endforeach; ?>

  <form id="editor-form" method="post" action="<?= h(app_url('admin/')) ?>" enctype="multipart/form-data">
    <input type="hidden" name="action" value="save" />
    <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />

    <div class="card">
      <div class="card__head"><h2 class="card__title">Info halaman</h2></div>
      <p class="card__hint">Judul tab browser dan tulisan yang muncul saat link undangan dibagikan.</p>
      <?php
      vf_text('meta[title]', 'Judul halaman', $doc['meta']['title'], 160, '', 'text', 'Alya & Raka - Undangan Pernikahan');
      vf_textarea('meta[description]', 'Deskripsi', $doc['meta']['description'], 400, 2);
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Layar pembuka</h2></div>
      <p class="card__hint">Halaman pertama sebelum tamu menekan tombol buka.</p>
      <div class="row row--2">
        <?php
        vf_text('cover[eyebrow]', 'Tulisan kecil di atas nama', $doc['cover']['eyebrow'], 80, '', 'text', 'The Wedding Of');
        vf_text('cover[dateText]', 'Tanggal', $doc['cover']['dateText'], 120, '', 'text', 'Sabtu, 20 Maret 2027');
        ?>
      </div>
      <div class="row row--2">
        <?php
        vf_text('cover[brideNick]', 'Nama panggilan mempelai wanita', $doc['cover']['brideNick'], 60);
        vf_text('cover[groomNick]', 'Nama panggilan mempelai pria', $doc['cover']['groomNick'], 60);
        ?>
      </div>
      <?php
      vf_text('cover[openLabel]', 'Tulisan di tombol', $doc['cover']['openLabel'], 60, '', 'text', 'Buka Undangan');
      vf_photo('Foto latar', 'cover[photo]', $doc['cover']['photo'], 'file_cover', 'Foto tegak paling bagus. Otomatis dikecilkan ke sisi terpanjang ' . (int) cfg('max_image_side') . ' px.');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Kutipan pembuka</h2></div>
      <p class="card__hint">Kosongkan isinya kalau bagian ini tidak ingin ditampilkan.</p>
      <?php
      vf_textarea('quote[text]', 'Isi kutipan', $doc['quote']['text'], 800, 4);
      vf_text('quote[source]', 'Sumber', $doc['quote']['source'], 120, '', 'text', 'Q.S. Ar-Rum: 21');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Mempelai wanita</h2></div>
      <div class="row row--2">
        <?php
        vf_text('bride[nick]', 'Nama panggilan', $doc['couple']['bride']['nick'], 80);
        vf_text('bride[full]', 'Nama lengkap', $doc['couple']['bride']['full'], 160);
        ?>
      </div>
      <?php
      vf_textarea('bride[parents]', 'Orang tua', $doc['couple']['bride']['parents'], 400, 2, 'Contoh: Putri dari Bapak ... & Ibu ...');
      vf_text('bride[instagram]', 'Instagram', $doc['couple']['bride']['instagram'], 80, 'Tanpa tanda @. Kosongkan kalau tidak perlu.', 'text', 'alyaa.rmd');
      vf_photo('Foto', 'bride[photo]', $doc['couple']['bride']['photo'], 'file_bride');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Mempelai pria</h2></div>
      <div class="row row--2">
        <?php
        vf_text('groom[nick]', 'Nama panggilan', $doc['couple']['groom']['nick'], 80);
        vf_text('groom[full]', 'Nama lengkap', $doc['couple']['groom']['full'], 160);
        ?>
      </div>
      <?php
      vf_textarea('groom[parents]', 'Orang tua', $doc['couple']['groom']['parents'], 400, 2, 'Contoh: Putra dari Bapak ... & Ibu ...');
      vf_text('groom[instagram]', 'Instagram', $doc['couple']['groom']['instagram'], 80, 'Tanpa tanda @.', 'text', 'rakaprtma');
      vf_photo('Foto', 'groom[photo]', $doc['couple']['groom']['photo'], 'file_groom');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Hitung mundur</h2></div>
      <p class="card__hint">Waktu yang dihitung mundur di halaman undangan.</p>
      <?php
      vf_datetime('Menuju', 'countdown_local', 'countdown_zone', $doc['countdown']['target'], 'Biasanya jam mulai akad atau resepsi.');
      vf_text('countdown[label]', 'Tulisan di atas angka', $doc['countdown']['label'], 120, '', 'text', 'Menuju hari bahagia');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Acara</h2></div>
      <p class="card__hint">Bisa lebih dari satu acara. Urutannya mengikuti urutan di halaman ini.</p>
      <div id="rows-events" data-group="events">
        <?php
        $events = $doc['events'];
        if (!$events) {
            $events = [['name' => '', 'dateText' => '', 'timeText' => '', 'place' => '', 'address' => '', 'mapsUrl' => '', 'calendarStart' => '', 'calendarEnd' => '']];
        }
        foreach ($events as $index => $event) {
            render_event_row($index, $event);
        }
        ?>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--small" data-add="events">+ Tambah acara</button>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Cerita kita</h2></div>
      <p class="card__hint">Bagian perjalanan hubungan. Kosongkan semua baris kalau tidak ingin bagian ini tampil.</p>
      <div id="rows-story" data-group="story">
        <?php
        $story = $doc['story'];
        if (!$story) {
            $story = [['date' => '', 'title' => '', 'text' => '']];
        }
        foreach ($story as $index => $item) {
            render_story_row($index, $item);
        }
        ?>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--small" data-add="story">+ Tambah cerita</button>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Galeri foto</h2></div>
      <p class="card__hint">Sampai 40 foto. Foto otomatis dikecilkan dan disimpan di folder <code>uploads/</code>.</p>
      <div id="rows-gallery" data-group="gallery">
        <?php
        $gallery = $doc['gallery'];
        if (!$gallery) {
            $gallery = [['src' => '', 'caption' => ''], ['src' => '', 'caption' => '']];
        }
        foreach ($gallery as $index => $item) {
            render_gallery_row($index, $item);
        }
        ?>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--small" data-add="gallery">+ Tambah foto</button>
      </div>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Hadiah</h2></div>
      <p class="card__hint">Bagian amplop digital: kalimat pembuka, rekening, dan alamat kirim hadiah.</p>
      <?php vf_textarea('gift[note]', 'Kalimat pembuka', $doc['gift']['note'], 800, 3); ?>
      <div id="rows-accounts" data-group="accounts">
        <?php
        $accounts = $doc['gift']['accounts'];
        if (!$accounts) {
            $accounts = [['bank' => '', 'number' => '', 'holder' => '']];
        }
        foreach ($accounts as $index => $item) {
            render_account_row($index, $item);
        }
        ?>
      </div>
      <div class="actions">
        <button type="button" class="btn btn--small" data-add="accounts">+ Tambah rekening</button>
      </div>
      <?php
      vf_text('gift[address][label]', 'Judul alamat kirim hadiah', $doc['gift']['address']['label'], 120, '', 'text', 'Kirim hadiah ke alamat');
      vf_textarea('gift[address][text]', 'Alamat kirim hadiah', $doc['gift']['address']['text'], 400, 2);
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">RSVP</h2></div>
      <p class="card__hint">Tombol konfirmasi kehadiran mengirim pesan WhatsApp ke nomor ini.</p>
      <?php
      vf_text('rsvp[whatsapp]', 'Nomor WhatsApp', $doc['rsvp']['whatsapp'], 30, 'Format 62 di depan, tanpa angka 0 dan tanpa tanda plus. Contoh: 6281234567890.', 'tel', '6281234567890');
      vf_textarea('rsvp[note]', 'Kalimat pengantar', $doc['rsvp']['note'], 800, 2);
      vf_textarea('rsvp[messageTemplate]', 'Isi pesan WhatsApp', $doc['rsvp']['messageTemplate'], 600, 3, '{nama} diganti nama tamu (kalau link dibuka dengan ?to=Nama), {status} diganti pilihan tamu.');
      ?>
    </div>

    <div class="card">
      <div class="card__head"><h2 class="card__title">Penutup</h2></div>
      <?php
      vf_textarea('closing[text]', 'Kalimat penutup', $doc['closing']['text'], 800, 3);
      vf_text('closing[thanks]', 'Ucapan terima kasih', $doc['closing']['thanks'], 120);
      vf_text('closing[signature]', 'Tanda tangan', $doc['closing']['signature'], 120);
      ?>
    </div>
  </form>

  <div class="card">
    <div class="card__head"><h2 class="card__title">Terbitkan</h2></div>
    <p class="card__hint">Undangan di aplikasi ini selalu memakai isi database, jadi tidak perlu langkah tambahan. Tombol di bawah hanya untuk situs statis GitHub Pages yang membaca <code>content.js</code>.</p>
    <div class="actions">
      <form method="post" action="<?= h(app_url('admin/')) ?>">
        <input type="hidden" name="action" value="download" />
        <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />
        <button class="btn btn--small" type="submit">Unduh content.js</button>
      </form>
      <form method="post" action="<?= h(app_url('admin/')) ?>">
        <input type="hidden" name="action" value="export-write" />
        <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />
        <button class="btn btn--small" type="submit">Tulis content.js ke folder situs</button>
      </form>
    </div>
    <table class="meta-table">
      <tr><th>Database</th><td><code><?= h($dbFile) ?></code></td></tr>
      <tr><th>Folder foto</th><td><code><?= h($uploadDir) ?></code></td></tr>
      <tr><th>Target content.js</th><td><code><?= h($siteContent) ?></code></td></tr>
      <tr><th>Jumlah foto</th><td><?= (int) $stats['gallery'] ?> di galeri</td></tr>
      <tr><th>Terakhir disimpan</th><td><?= h(pretty_time($stats['updatedAt'])) ?></td></tr>
      <tr><th>Diisi dari</th><td><?= h($stats['seededAt'] !== null ? 'seed.json (salinan content.js)' : '-') ?></td></tr>
    </table>
    <div class="note">
      <strong>Mau nama tamu muncul di layar pembuka?</strong><br />
      Tambahkan <code>?to=Nama%20Tamu</code> di belakang link undangan. Nama itu juga dipakai di pesan WhatsApp RSVP.
    </div>
    <details>
      <summary class="field__hint">Kembalikan isi ke contoh awal</summary>
      <p class="field__hint">Semua perubahan akan hilang dan database diisi ulang dari <code>seed.json</code>.</p>
      <form method="post" action="<?= h(app_url('admin/')) ?>" onsubmit="return confirm('Yakin? Semua perubahan akan hilang.');">
        <input type="hidden" name="action" value="reseed" />
        <input type="hidden" name="csrf" value="<?= h(csrf_token()) ?>" />
        <button class="btn btn--small btn--danger" type="submit">Isi ulang dari seed.json</button>
      </form>
    </details>
  </div>

  <p class="footer">Aplikasi undangan PHP + SQLite &middot; <?= h(date('Y')) ?></p>
</div>

<div class="savebar">
  <div class="savebar__inner">
    <span class="savebar__status" id="save-status">Semua perubahan tersimpan</span>
    <button class="btn btn--primary" type="submit" form="editor-form">Simpan perubahan</button>
  </div>
</div>

<template id="tpl-events"><?php render_event_row('__i__', []); ?></template>
<template id="tpl-story"><?php render_story_row('__i__', []); ?></template>
<template id="tpl-gallery"><?php render_gallery_row('__i__', []); ?></template>
<template id="tpl-accounts"><?php render_account_row('__i__', []); ?></template>

<script src="<?= h(app_url('admin/admin.js')) ?>"></script>
</body>
</html>
