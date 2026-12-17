<?php
declare(strict_types=1);

class TransactionController
{
    public static function index(Request $request): void
    {
        $userId = (int) $request->user['id'];

        $filters = [
            'wallet_id'   => $request->query('wallet_id'),
            'category_id' => $request->query('category_id'),
            'type'        => $request->query('type'),
            'start_date'  => $request->query('start_date'),
            'end_date'    => $request->query('end_date'),
            'search'      => $request->query('search'),
            'page'        => $request->query('page', 1),
            'limit'       => $request->query('limit', 20),
        ];

        $result = Transaction::listByUser($userId, $filters);
        Response::success($result['items'], 'Daftar transaksi berhasil diambil.', 200, $result['meta']);
    }

    public static function show(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $transaction = Transaction::findByIdForUser($id, $userId);
        if (!$transaction) {
            Response::error('Transaksi tidak ditemukan.', 404);
        }

        Response::success($transaction, 'Detail transaksi berhasil diambil.');
    }

    public static function store(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $validated = self::validatePayload($userId, $request->body, true);

        // Idempotency check for offline sync client_id
        if (!empty($validated['client_id'])) {
            $existing = Transaction::findByClientIdForUser($validated['client_id'], $userId);
            if ($existing) {
                Response::success($existing, 'Transaksi sudah tersinkronisasi sebelumnya.', 200);
            }
        }

        // Optional receipt upload on create (multipart/form-data)
        $receiptPath = null;
        $receiptFile = $request->file('receipt');
        if ($receiptFile !== null) {
            $upload = Upload::saveReceipt($receiptFile);
            if (!$upload['ok']) {
                Response::error($upload['error'] ?? 'Gagal unggah struk.', 422, ['receipt' => $upload['error']]);
            }
            $receiptPath = $upload['path'];
        }

        $validated['receipt_image'] = $receiptPath;
        $transaction = Transaction::create($userId, $validated);

        Response::success($transaction, 'Transaksi berhasil dicatat.', 201);
    }

    public static function update(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Transaction::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Transaksi tidak ditemukan.', 404);
        }

        $merged = array_merge([
            'wallet_id'        => $existing['wallet_id'],
            'category_id'      => $existing['category_id'],
            'type'             => $existing['type'],
            'amount'           => $existing['amount'],
            'transaction_date' => $existing['transaction_date'],
            'note'             => $existing['note'],
        ], $request->body);

        $validated = self::validatePayload($userId, $merged, false);

        // Optional receipt replacement if uploaded via POST + _method=PUT
        $receiptFile = $request->file('receipt');
        if ($receiptFile !== null) {
            $upload = Upload::saveReceipt($receiptFile);
            if (!$upload['ok']) {
                Response::error($upload['error'] ?? 'Gagal unggah struk.', 422, ['receipt' => $upload['error']]);
            }
            Upload::deleteReceipt($existing['receipt_image']);
            $validated['receipt_image'] = $upload['path'];
        }

        $updated = Transaction::update($id, $userId, $validated);
        Response::success($updated, 'Transaksi berhasil diperbarui.');
    }

    public static function uploadReceipt(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Transaction::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Transaksi tidak ditemukan.', 404);
        }

        $receiptFile = $request->file('receipt');
        if ($receiptFile === null) {
            Response::error('File gambar struk wajib diunggah pada field "receipt".', 422, [
                'receipt' => 'Field receipt wajib diisi.',
            ]);
        }

        $upload = Upload::saveReceipt($receiptFile);
        if (!$upload['ok']) {
            Response::error($upload['error'] ?? 'Gagal unggah struk.', 422, ['receipt' => $upload['error']]);
        }

        Upload::deleteReceipt($existing['receipt_image']);
        $updated = Transaction::updateReceipt($id, $userId, $upload['path']);

        Response::success($updated, 'Foto struk berhasil diunggah.');
    }

    public static function deleteReceipt(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Transaction::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Transaksi tidak ditemukan.', 404);
        }

        Upload::deleteReceipt($existing['receipt_image']);
        $updated = Transaction::updateReceipt($id, $userId, null);

        Response::success($updated, 'Foto struk berhasil dihapus.');
    }

    public static function destroy(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $deleted = Transaction::delete($id, $userId);
        if (!$deleted) {
            Response::error('Transaksi tidak ditemukan.', 404);
        }

        Upload::deleteReceipt($deleted['receipt_image']);
        Response::success(null, 'Transaksi berhasil dihapus dan saldo dompet telah disesuaikan.');
    }

    /**
     * Batch sync endpoint for Offline-capable PWA (Kriteria Tambahan A1).
     */
    public static function sync(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $items = $request->input('transactions');

        if (!is_array($items)) {
            Response::error('Field "transactions" harus berupa array.', 422);
        }

        $synced = [];
        $skipped = [];
        $failed = [];

        foreach ($items as $index => $item) {
            if (!is_array($item)) {
                $failed[] = ['index' => $index, 'error' => 'Item transaksi tidak valid.'];
                continue;
            }

            $clientId = isset($item['client_id']) ? trim((string) $item['client_id']) : '';
            if ($clientId !== '') {
                $existing = Transaction::findByClientIdForUser($clientId, $userId);
                if ($existing) {
                    $skipped[] = $existing;
                    continue;
                }
            }

            $validation = self::checkPayload($userId, $item);
            if (!empty($validation['errors'])) {
                $failed[] = [
                    'index'     => $index,
                    'client_id' => $clientId ?: null,
                    'errors'    => $validation['errors'],
                ];
                continue;
            }

            $created = Transaction::create($userId, $validation['data']);
            $synced[] = $created;
        }

        Response::success([
            'synced'  => $synced,
            'skipped' => $skipped,
            'failed'  => $failed,
        ], 'Sinkronisasi transaksi selesai.');
    }

    private static function validatePayload(int $userId, array $input, bool $allowClientId): array
    {
        $result = self::checkPayload($userId, $input);
        if (!empty($result['errors'])) {
            Response::error('Validasi gagal.', 422, $result['errors']);
        }

        $data = $result['data'];
        if (!$allowClientId) {
            unset($data['client_id']);
        }

        return $data;
    }

    /**
     * @return array{data: array, errors: array}
     */
    private static function checkPayload(int $userId, array $input): array
    {
        $errors = [];

        $walletId = isset($input['wallet_id']) ? (int) $input['wallet_id'] : 0;
        $categoryId = isset($input['category_id']) ? (int) $input['category_id'] : 0;
        $type = (string) ($input['type'] ?? '');
        $amount = $input['amount'] ?? null;
        $date = trim((string) ($input['transaction_date'] ?? ''));

        if ($walletId <= 0 || !Wallet::findByIdForUser($walletId, $userId)) {
            $errors['wallet_id'] = 'Dompet tidak valid atau tidak ditemukan.';
        }

        $category = $categoryId > 0 ? Category::findByIdForUser($categoryId, $userId) : null;
        if (!$category) {
            $errors['category_id'] = 'Kategori tidak valid atau tidak ditemukan.';
        }

        if (!in_array($type, Transaction::ALLOWED_TYPES, true)) {
            $errors['type'] = 'Tipe transaksi harus income atau expense.';
        } elseif ($category && $category['type'] !== $type) {
            $errors['category_id'] = "Kategori '{$category['name']}' bertipe {$category['type']}, tidak cocok dengan transaksi bertipe {$type}.";
        }

        if (!is_numeric($amount) || (float) $amount <= 0) {
            $errors['amount'] = 'Nominal transaksi harus angka lebih dari 0.';
        }

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $errors['transaction_date'] = 'Tanggal transaksi wajib berformat YYYY-MM-DD.';
        } else {
            [$y, $m, $d] = array_map('intval', explode('-', $date));
            if (!checkdate($m, $d, $y)) {
                $errors['transaction_date'] = 'Tanggal transaksi tidak valid.';
            }
        }

        return [
            'errors' => $errors,
            'data'   => [
                'wallet_id'        => $walletId,
                'category_id'      => $categoryId,
                'type'             => $type,
                'amount'           => is_numeric($amount) ? (float) $amount : 0.0,
                'transaction_date' => $date,
                'note'             => isset($input['note']) ? (string) $input['note'] : null,
                'client_id'        => isset($input['client_id']) ? trim((string) $input['client_id']) : null,
            ],
        ];
    }
}
