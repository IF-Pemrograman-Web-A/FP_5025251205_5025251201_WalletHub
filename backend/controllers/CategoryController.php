<?php
declare(strict_types=1);

class CategoryController
{
    public static function index(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $type = $request->query('type');
        $typeStr = is_string($type) && $type !== '' ? $type : null;

        if ($typeStr !== null && !in_array($typeStr, Category::ALLOWED_TYPES, true)) {
            Response::error('Parameter type harus income atau expense.', 422);
        }

        $categories = Category::allByUser($userId, $typeStr);
        Response::success($categories, 'Daftar kategori berhasil diambil.');
    }

    public static function show(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $category = Category::findByIdForUser($id, $userId);
        if (!$category) {
            Response::error('Kategori tidak ditemukan.', 404);
        }

        Response::success($category, 'Detail kategori berhasil diambil.');
    }

    public static function store(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $name = trim((string) $request->input('name', ''));
        $type = (string) $request->input('type', '');

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Nama kategori wajib diisi.';
        }
        if (!in_array($type, Category::ALLOWED_TYPES, true)) {
            $errors['type'] = 'Tipe kategori harus income atau expense.';
        }

        if (!empty($errors)) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        $category = Category::create($userId, [
            'name'  => $name,
            'type'  => $type,
            'icon'  => $request->input('icon'),
            'color' => $request->input('color'),
        ]);

        Response::success($category, 'Kategori berhasil dibuat.', 201);
    }

    public static function update(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Category::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Kategori tidak ditemukan.', 404);
        }

        $data = [];
        $errors = [];

        if (array_key_exists('name', $request->body)) {
            $name = trim((string) $request->body['name']);
            if ($name === '') {
                $errors['name'] = 'Nama kategori tidak boleh kosong.';
            } else {
                $data['name'] = $name;
            }
        }

        if (array_key_exists('type', $request->body)) {
            $type = (string) $request->body['type'];
            if (!in_array($type, Category::ALLOWED_TYPES, true)) {
                $errors['type'] = 'Tipe kategori harus income atau expense.';
            } else {
                $data['type'] = $type;
            }
        }

        if (array_key_exists('icon', $request->body)) {
            $data['icon'] = $request->body['icon'];
        }

        if (array_key_exists('color', $request->body)) {
            $data['color'] = $request->body['color'];
        }

        if (!empty($errors)) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        $updated = Category::update($id, $userId, $data);
        Response::success($updated, 'Kategori berhasil diperbarui.');
    }

    public static function destroy(Request $request): void
    {
        $id = (int) $request->param('id');
        $userId = (int) $request->user['id'];

        $existing = Category::findByIdForUser($id, $userId);
        if (!$existing) {
            Response::error('Kategori tidak ditemukan.', 404);
        }

        if (Category::isUsedInTransactions($id, $userId)) {
            Response::error('Kategori tidak dapat dihapus karena masih digunakan pada transaksi.', 409);
        }

        Category::delete($id, $userId);
        Response::success(null, 'Kategori berhasil dihapus.');
    }
}
