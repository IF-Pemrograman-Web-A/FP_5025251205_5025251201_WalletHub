<?php
declare(strict_types=1);

class AuthToken
{
    public static function createForUser(int $userId): array
    {
        $pdo = Database::getConnection();
        $plainToken = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $plainToken);

        $expiryDays = max(1, (int) env('TOKEN_EXPIRY_DAYS', 30));
        $expiresAt = (new DateTimeImmutable("+{$expiryDays} days"))->format('Y-m-d H:i:s');

        $stmt = $pdo->prepare('INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)');
        $stmt->execute([$userId, $tokenHash, $expiresAt]);

        return [
            'token'      => $plainToken,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt,
        ];
    }

    public static function findValidUserByToken(string $plainToken): ?array
    {
        $pdo = Database::getConnection();
        $tokenHash = hash('sha256', $plainToken);

        $sql = 'SELECT u.id, u.name, u.email, u.created_at, u.updated_at
                FROM auth_tokens t
                INNER JOIN users u ON u.id = t.user_id
                WHERE t.token_hash = ? AND t.expires_at > NOW()
                LIMIT 1';

        $stmt = $pdo->prepare($sql);
        $stmt->execute([$tokenHash]);
        $row = $stmt->fetch();

        return $row ?: null;
    }

    public static function revoke(string $plainToken): void
    {
        $pdo = Database::getConnection();
        $tokenHash = hash('sha256', $plainToken);

        $stmt = $pdo->prepare('DELETE FROM auth_tokens WHERE token_hash = ?');
        $stmt->execute([$tokenHash]);
    }
}
