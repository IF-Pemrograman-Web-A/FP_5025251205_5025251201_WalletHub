<?php
declare(strict_types=1);

class WalletController
{
    public static function index(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $wallets = Wallet::allByUser($userId);

        Response::success($wallets, 'Daftar dompet berhasil diambil.');
    }

    public static function show(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $wallet = Wallet::findByIdForUser($id, $userId);
        if (!$wallet) {
            Response::error('Dompet tidak ditemukan.', 404);
        }

        Response::success($wallet, 'Detail dompet berhasil diambil.');
    }

    public static function store(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $name = trim((string) $request->input('name', ''));
        $type = (string) $request->input('type', 'cash');
        $balance = $request->input('balance', 0);
        $currency = strtoupper(trim((string) $request->input('currency', 'IDR')));

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Nama dompet wajib diisi.';
        }
        if (!in_array($type, Wallet::ALLOWED_TYPES, true)) {
            $errors['type'] = 'Tipe dompet harus salah satu dari: cash, bank, e-wallet.';
        }
        if (!is_numeric($balance)) {
            $errors['balance'] = 'Saldo harus berupa angka.';
        }
        if ($currency === '' || strlen($currency) > 10) {
            $errors['currency'] = 'Mata uang tidak valid (maksimal 10 karakter).';
        }

        if (!empty($errors)) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        $wallet = Wallet::create($userId, [
            'name'     => $name,
            'type'     => $type,
            'balance'  => (float) $balance,
            'currency' => $currency,
        ]);

        Response::success($wallet, 'Dompet berhasil dibuat.', 201);
    }

    public static function update(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Wallet::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Dompet tidak ditemukan.', 404);
        }

        $data = [];
        $errors = [];

        if (array_key_exists('name', $request->body)) {
            $name = trim((string) $request->body['name']);
            if ($name === '') {
                $errors['name'] = 'Nama dompet tidak boleh kosong.';
            } else {
                $data['name'] = $name;
            }
        }

        if (array_key_exists('type', $request->body)) {
            $type = (string) $request->body['type'];
            if (!in_array($type, Wallet::ALLOWED_TYPES, true)) {
                $errors['type'] = 'Tipe dompet harus salah satu dari: cash, bank, e-wallet.';
            } else {
                $data['type'] = $type;
            }
        }

        if (array_key_exists('balance', $request->body)) {
            if (!is_numeric($request->body['balance'])) {
                $errors['balance'] = 'Saldo harus berupa angka.';
            } else {
                $data['balance'] = (float) $request->body['balance'];
            }
        }

        if (array_key_exists('currency', $request->body)) {
            $currency = strtoupper(trim((string) $request->body['currency']));
            if ($currency === '' || strlen($currency) > 10) {
                $errors['currency'] = 'Mata uang tidak valid.';
            } else {
                $data['currency'] = $currency;
            }
        }

        if (!empty($errors)) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        $updated = Wallet::update($id, $userId, $data);
        Response::success($updated, 'Dompet berhasil diperbarui.');
    }

    public static function destroy(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        if (!Wallet::delete($id, $userId)) {
            Response::error('Dompet tidak ditemukan.', 404);
        }

        Response::success(null, 'Dompet berhasil dihapus.');
    }
}
