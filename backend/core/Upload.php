<?php
declare(strict_types=1);

class Upload
{
    private const ALLOWED_MIMES = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    /**
     * Validate and store an uploaded receipt image.
     *
     * @return array{ok: bool, path?: string, error?: string}
     */
    public static function saveReceipt(array $file): array
    {
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            return ['ok' => false, 'error' => 'Gagal mengunggah file gambar.'];
        }

        $maxSize = (int) env('MAX_UPLOAD_SIZE_BYTES', 2097152); // 2 MB default
        if (($file['size'] ?? 0) <= 0 || ($file['size'] ?? 0) > $maxSize) {
            $maxMb = round($maxSize / 1048576, 1);
            return ['ok' => false, 'error' => "Ukuran gambar harus antara 1 byte hingga {$maxMb} MB."];
        }

        $tmpPath = (string) ($file['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_file($tmpPath)) {
            return ['ok' => false, 'error' => 'File sementara tidak valid.'];
        }

        // Verify real MIME type from file contents
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($tmpPath);

        if (!is_string($mimeType) || !array_key_exists($mimeType, self::ALLOWED_MIMES)) {
            return ['ok' => false, 'error' => 'Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.'];
        }

        // Double-check image dimensions via getimagesize
        if (@getimagesize($tmpPath) === false) {
            return ['ok' => false, 'error' => 'File bukan gambar yang valid.'];
        }

        $ext = self::ALLOWED_MIMES[$mimeType];
        $filename = 'receipt_' . date('Ymd_His') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
        $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'receipts';

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $destPath = $uploadDir . DIRECTORY_SEPARATOR . $filename;

        // move_uploaded_file for real HTTP uploads; fallback copy for CLI tests if needed
        $moved = is_uploaded_file($tmpPath)
            ? move_uploaded_file($tmpPath, $destPath)
            : rename($tmpPath, $destPath);

        if (!$moved) {
            return ['ok' => false, 'error' => 'Tidak dapat menyimpan file gambar ke server.'];
        }

        return [
            'ok'   => true,
            'path' => '/uploads/receipts/' . $filename,
        ];
    }

    public static function deleteReceipt(?string $relativePath): void
    {
        if (!$relativePath) {
            return;
        }

        $basename = basename($relativePath);
        $fullPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'receipts' . DIRECTORY_SEPARATOR . $basename;

        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
    }

    public static function publicUrl(?string $relativePath): ?string
    {
        if (!$relativePath) {
            return null;
        }

        $baseUrl = rtrim((string) env('APP_URL', 'http://localhost:8000'), '/');
        return $baseUrl . '/' . ltrim($relativePath, '/');
    }
}
