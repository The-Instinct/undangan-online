<?php
/* ============================================================
   UNGGAH FOTO
   ------------------------------------------------------------
   Foto dikecilkan di server (butuh ekstensi GD), lalu disimpan
   sebagai JPG di folder uploads/. Nama file dibuat sendiri,
   jadi nama asli dari perangkat tidak pernah dipakai.
   ============================================================ */

/** Ambil satu file dari $_FILES, termasuk yang berbentuk array (file_gallery[0]). */
function upload_from_request(string $field, ?int $index = null): ?array
{
    if (!isset($_FILES[$field])) {
        return null;
    }
    $entry = $_FILES[$field];
    if (!is_array($entry) || !isset($entry['tmp_name'])) {
        return null;
    }

    if ($index === null) {
        $tmp = $entry['tmp_name'];
        $error = $entry['error'];
        $size = $entry['size'];
        $name = $entry['name'];
    } else {
        if (!isset($entry['tmp_name'][$index])) {
            return null;
        }
        $tmp = $entry['tmp_name'][$index];
        $error = $entry['error'][$index];
        $size = $entry['size'][$index];
        $name = $entry['name'][$index];
    }

    if (is_array($tmp)) {
        return null;
    }
    if ((int) $error === UPLOAD_ERR_NO_FILE) {
        return null;
    }

    return [
        'tmp_name' => (string) $tmp,
        'error' => (int) $error,
        'size' => (int) $size,
        'name' => (string) $name,
    ];
}

/**
 * Simpan foto yang diunggah, kembalikan path relatif ('uploads/xxx.jpg')
 * atau null kalau tidak ada file. Melempar RuntimeException kalau file ditolak.
 */
function upload_store_image(?array $file): ?string
{
    if ($file === null) {
        return null;
    }
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Foto gagal diunggah (kode ' . $file['error'] . '). Coba file lain atau perkecil dulu.');
    }
    if ($file['size'] <= 0) {
        throw new RuntimeException('File foto kosong.');
    }
    if ($file['size'] > cfg('max_upload_bytes')) {
        throw new RuntimeException('Ukuran foto lebih dari ' . round(cfg('max_upload_bytes') / 1048576, 1) . ' MB.');
    }

    $info = @getimagesize($file['tmp_name']);
    if (!$info || empty($info['mime'])) {
        throw new RuntimeException('File itu bukan gambar.');
    }
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    if (!isset($allowed[$info['mime']])) {
        throw new RuntimeException('Format foto harus JPG, PNG, WEBP, atau GIF.');
    }
    if (!function_exists('imagecreatetruecolor')) {
        throw new RuntimeException('Ekstensi GD di PHP belum aktif, jadi foto tidak bisa dikecilkan. Minta hosting mengaktifkan <code>gd</code>, atau unggah foto lewat FTP ke folder uploads/ lalu isi kolom path-nya.');
    }

    $uploadDir = cfg('upload_dir');
    if (!is_dir($uploadDir)) {
        @mkdir($uploadDir, 0775, true);
    }
    if (!is_dir($uploadDir) || !is_writable($uploadDir)) {
        throw new RuntimeException('Folder foto tidak bisa ditulis: ' . $uploadDir);
    }

    $source = upload_load_image($file['tmp_name'], $info['mime']);
    if (!$source) {
        throw new RuntimeException('Gambar tidak bisa dibaca. Coba simpan ulang sebagai JPG lalu unggah lagi.');
    }

    $width = imagesx($source);
    $height = imagesy($source);
    $limit = (int) cfg('max_image_side');
    $scale = min(1, $limit / max($width, $height));
    $newWidth = max(1, (int) round($width * $scale));
    $newHeight = max(1, (int) round($height * $scale));

    $target = imagecreatetruecolor($newWidth, $newHeight);
    // Latar putih supaya PNG transparan tidak jadi hitam saat disimpan sebagai JPG.
    $white = imagecolorallocate($target, 255, 255, 255);
    imagefilledrectangle($target, 0, 0, $newWidth, $newHeight, $white);
    imagecopyresampled($target, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

    $name = 'img-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.jpg';
    $path = $uploadDir . '/' . $name;
    $saved = imagejpeg($target, $path, 84);

    imagedestroy($target);
    imagedestroy($source);

    if (!$saved || !is_file($path)) {
        throw new RuntimeException('Foto gagal disimpan ke folder uploads/.');
    }
    @chmod($path, 0644);

    return 'uploads/' . $name;
}

/** Buka gambar sesuai jenisnya. */
function upload_load_image(string $file, string $mime)
{
    switch ($mime) {
        case 'image/jpeg':
            return @imagecreatefromjpeg($file);
        case 'image/png':
            return @imagecreatefrompng($file);
        case 'image/webp':
            return function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($file) : false;
        case 'image/gif':
            return @imagecreatefromgif($file);
    }
    return false;
}
