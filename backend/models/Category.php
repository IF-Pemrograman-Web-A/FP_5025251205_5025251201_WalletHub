<?php
declare(strict_types=1);

class Category
{
    public const ALLOWED_TYPES = ['income', 'expense'];

    public static function allByUser(int $userId, ?string $type = null): array
    {
        $pdo = Database::getConnection();

        if ($type !== null && in_array($type, self::ALLOWED_TYPES, true)) {
            $stmt = $pdo->prepare(
                'SELECT id, user_id, name, type, icon, color, created_at, updated_at
                 FROM categories
                 WHERE user_id = ? AND type = ?
                 ORDER BY name ASC'
            );
            $stmt->execute([$userId, $type]);
        } else {
            $stmt = $pdo->prepare(
                'SELECT id, user_id, name, type, icon, color, created_at, updated_at
                 FROM categories
                 WHERE user_id = ?
                 ORDER BY type ASC, name ASC'
            );
            $stmt->execute([$userId]);
        }

        return array_map([self::class, 'format'], $stmt->fetchAll());
    }

    public static function findByIdForUser(int $id, int $userId): ?array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, name, type, icon, color, created_at, updated_at
             FROM categories
             WHERE id = ? AND user_id = ?
             LIMIT 1'
        );
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        return $row ? self::format($row) : null;
    }

    public static function create(int $userId, array $data): array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'INSERT INTO categories (user_id, name, type, icon, color)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $userId,
            trim((string) $data['name']),
            $data['type'],
            isset($data['icon']) && $data['icon'] !== '' ? trim((string) $data['icon']) : null,
            isset($data['color']) && $data['color'] !== '' ? trim((string) $data['color']) : null,
        ]);

        return self::findByIdForUser((int) $pdo->lastInsertId(), $userId);
    }

    public static function update(int $id, int $userId, array $data): ?array
    {
        $existing = self::findByIdForUser($id, $userId);
        if (!$existing) {
            return null;
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'UPDATE categories
             SET name = ?, type = ?, icon = ?, color = ?
             WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([
            array_key_exists('name', $data) ? trim((string) $data['name']) : $existing['name'],
            array_key_exists('type', $data) ? $data['type'] : $existing['type'],
            array_key_exists('icon', $data) ? ($data['icon'] !== '' ? trim((string) $data['icon']) : null) : $existing['icon'],
            array_key_exists('color', $data) ? ($data['color'] !== '' ? trim((string) $data['color']) : null) : $existing['color'],
            $id,
            $userId,
        ]);

        return self::findByIdForUser($id, $userId);
    }

    public static function isUsedInTransactions(int $id, int $userId): bool
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT 1 FROM transactions WHERE category_id = ? AND user_id = ? LIMIT 1');
        $stmt->execute([$id, $userId]);
        return (bool) $stmt->fetchColumn();
    }

    public static function delete(int $id, int $userId): bool
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->rowCount() > 0;
    }

    private static function format(array $row): array
    {
        $row['id'] = (int) $row['id'];
        $row['user_id'] = (int) $row['user_id'];
        return $row;
    }
}
