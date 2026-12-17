<?php
declare(strict_types=1);

class Wallet
{
    public const ALLOWED_TYPES = ['cash', 'bank', 'e-wallet'];

    public static function allByUser(int $userId): array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, name, type, balance, currency, created_at, updated_at
             FROM wallets
             WHERE user_id = ?
             ORDER BY id ASC'
        );
        $stmt->execute([$userId]);
        return array_map([self::class, 'format'], $stmt->fetchAll());
    }

    public static function findByIdForUser(int $id, int $userId): ?array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, name, type, balance, currency, created_at, updated_at
             FROM wallets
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
            'INSERT INTO wallets (user_id, name, type, balance, currency)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $userId,
            trim((string) $data['name']),
            $data['type'],
            (float) ($data['balance'] ?? 0),
            strtoupper(trim((string) ($data['currency'] ?? 'IDR'))),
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
            'UPDATE wallets
             SET name = ?, type = ?, balance = ?, currency = ?
             WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([
            array_key_exists('name', $data) ? trim((string) $data['name']) : $existing['name'],
            array_key_exists('type', $data) ? $data['type'] : $existing['type'],
            array_key_exists('balance', $data) ? (float) $data['balance'] : (float) $existing['balance'],
            array_key_exists('currency', $data) ? strtoupper(trim((string) $data['currency'])) : $existing['currency'],
            $id,
            $userId,
        ]);

        return self::findByIdForUser($id, $userId);
    }

    public static function delete(int $id, int $userId): bool
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('DELETE FROM wallets WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->rowCount() > 0;
    }

    public static function adjustBalance(PDO $pdo, int $walletId, int $userId, float $delta): void
    {
        $stmt = $pdo->prepare('UPDATE wallets SET balance = balance + ? WHERE id = ? AND user_id = ?');
        $stmt->execute([$delta, $walletId, $userId]);
    }

    private static function format(array $row): array
    {
        $row['id'] = (int) $row['id'];
        $row['user_id'] = (int) $row['user_id'];
        $row['balance'] = (float) $row['balance'];
        return $row;
    }
}
