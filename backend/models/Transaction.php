<?php
declare(strict_types=1);

class Transaction
{
    public const ALLOWED_TYPES = ['income', 'expense'];

    public static function listByUser(int $userId, array $filters = []): array
    {
        $pdo = Database::getConnection();
        $conditions = ['t.user_id = ?'];
        $params = [$userId];

        if (!empty($filters['wallet_id'])) {
            $conditions[] = 't.wallet_id = ?';
            $params[] = (int) $filters['wallet_id'];
        }

        if (!empty($filters['category_id'])) {
            $conditions[] = 't.category_id = ?';
            $params[] = (int) $filters['category_id'];
        }

        if (!empty($filters['type']) && in_array($filters['type'], self::ALLOWED_TYPES, true)) {
            $conditions[] = 't.type = ?';
            $params[] = $filters['type'];
        }

        if (!empty($filters['start_date'])) {
            $conditions[] = 't.transaction_date >= ?';
            $params[] = $filters['start_date'];
        }

        if (!empty($filters['end_date'])) {
            $conditions[] = 't.transaction_date <= ?';
            $params[] = $filters['end_date'];
        }

        if (!empty($filters['search'])) {
            $conditions[] = '(t.note LIKE ? OR c.name LIKE ? OR w.name LIKE ?)';
            $like = '%' . trim((string) $filters['search']) . '%';
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }

        $whereSql = implode(' AND ', $conditions);

        $page = max(1, (int) ($filters['page'] ?? 1));
        $limit = min(100, max(1, (int) ($filters['limit'] ?? 20)));
        $offset = ($page - 1) * $limit;

        // Total count for pagination meta
        $countSql = "SELECT COUNT(*)
                     FROM transactions t
                     INNER JOIN wallets w ON w.id = t.wallet_id
                     INNER JOIN categories c ON c.id = t.category_id
                     WHERE {$whereSql}";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $sql = "SELECT
                    t.id, t.user_id, t.wallet_id, t.category_id,
                    t.type, t.amount, t.transaction_date, t.note,
                    t.receipt_image, t.client_id, t.created_at, t.updated_at,
                    w.name AS wallet_name, w.type AS wallet_type,
                    c.name AS category_name, c.icon AS category_icon, c.color AS category_color
                FROM transactions t
                INNER JOIN wallets w ON w.id = t.wallet_id
                INNER JOIN categories c ON c.id = t.category_id
                WHERE {$whereSql}
                ORDER BY t.transaction_date DESC, t.id DESC
                LIMIT {$limit} OFFSET {$offset}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $items = array_map([self::class, 'format'], $stmt->fetchAll());

        return [
            'items' => $items,
            'meta'  => [
                'page'        => $page,
                'limit'       => $limit,
                'total'       => $total,
                'total_pages' => (int) ceil($total / $limit),
            ],
        ];
    }

    public static function findByIdForUser(int $id, int $userId): ?array
    {
        $pdo = Database::getConnection();
        $sql = 'SELECT
                    t.id, t.user_id, t.wallet_id, t.category_id,
                    t.type, t.amount, t.transaction_date, t.note,
                    t.receipt_image, t.client_id, t.created_at, t.updated_at,
                    w.name AS wallet_name, w.type AS wallet_type,
                    c.name AS category_name, c.icon AS category_icon, c.color AS category_color
                FROM transactions t
                INNER JOIN wallets w ON w.id = t.wallet_id
                INNER JOIN categories c ON c.id = t.category_id
                WHERE t.id = ? AND t.user_id = ?
                LIMIT 1';

        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();

        return $row ? self::format($row) : null;
    }

    public static function findByClientIdForUser(string $clientId, int $userId): ?array
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM transactions WHERE client_id = ? AND user_id = ? LIMIT 1');
        $stmt->execute([$clientId, $userId]);
        $id = $stmt->fetchColumn();
        return $id ? self::findByIdForUser((int) $id, $userId) : null;
    }

    public static function create(int $userId, array $data): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();

        try {
            $amount = (float) $data['amount'];
            $type = (string) $data['type'];
            $walletId = (int) $data['wallet_id'];

            $stmt = $pdo->prepare(
                'INSERT INTO transactions
                 (user_id, wallet_id, category_id, type, amount, transaction_date, note, receipt_image, client_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $userId,
                $walletId,
                (int) $data['category_id'],
                $type,
                $amount,
                $data['transaction_date'],
                isset($data['note']) && $data['note'] !== '' ? trim((string) $data['note']) : null,
                $data['receipt_image'] ?? null,
                isset($data['client_id']) && $data['client_id'] !== '' ? trim((string) $data['client_id']) : null,
            ]);

            $id = (int) $pdo->lastInsertId();

            // Automatically adjust wallet balance
            $delta = $type === 'income' ? $amount : -$amount;
            Wallet::adjustBalance($pdo, $walletId, $userId, $delta);

            $pdo->commit();
            return self::findByIdForUser($id, $userId);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function update(int $id, int $userId, array $data): ?array
    {
        $existing = self::findByIdForUser($id, $userId);
        if (!$existing) {
            return null;
        }

        $pdo = Database::getConnection();
        $pdo->beginTransaction();

        try {
            $newWalletId = array_key_exists('wallet_id', $data) ? (int) $data['wallet_id'] : $existing['wallet_id'];
            $newCategoryId = array_key_exists('category_id', $data) ? (int) $data['category_id'] : $existing['category_id'];
            $newType = array_key_exists('type', $data) ? (string) $data['type'] : $existing['type'];
            $newAmount = array_key_exists('amount', $data) ? (float) $data['amount'] : (float) $existing['amount'];
            $newDate = array_key_exists('transaction_date', $data) ? (string) $data['transaction_date'] : $existing['transaction_date'];
            $newNote = array_key_exists('note', $data)
                ? ($data['note'] !== '' ? trim((string) $data['note']) : null)
                : $existing['note'];
            $newReceipt = array_key_exists('receipt_image', $data) ? $data['receipt_image'] : $existing['receipt_image'];

            // 1. Reverse old balance effect on old wallet
            $oldDelta = $existing['type'] === 'income' ? -(float) $existing['amount'] : (float) $existing['amount'];
            Wallet::adjustBalance($pdo, $existing['wallet_id'], $userId, $oldDelta);

            // 2. Apply new balance effect on new wallet
            $newDelta = $newType === 'income' ? $newAmount : -$newAmount;
            Wallet::adjustBalance($pdo, $newWalletId, $userId, $newDelta);

            // 3. Update transaction row
            $stmt = $pdo->prepare(
                'UPDATE transactions
                 SET wallet_id = ?, category_id = ?, type = ?, amount = ?, transaction_date = ?, note = ?, receipt_image = ?
                 WHERE id = ? AND user_id = ?'
            );
            $stmt->execute([
                $newWalletId,
                $newCategoryId,
                $newType,
                $newAmount,
                $newDate,
                $newNote,
                $newReceipt,
                $id,
                $userId,
            ]);

            $pdo->commit();
            return self::findByIdForUser($id, $userId);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function updateReceipt(int $id, int $userId, ?string $receiptPath): ?array
    {
        $existing = self::findByIdForUser($id, $userId);
        if (!$existing) {
            return null;
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('UPDATE transactions SET receipt_image = ? WHERE id = ? AND user_id = ?');
        $stmt->execute([$receiptPath, $id, $userId]);

        return self::findByIdForUser($id, $userId);
    }

    public static function delete(int $id, int $userId): ?array
    {
        $existing = self::findByIdForUser($id, $userId);
        if (!$existing) {
            return null;
        }

        $pdo = Database::getConnection();
        $pdo->beginTransaction();

        try {
            // Reverse balance effect on wallet
            $reverseDelta = $existing['type'] === 'income' ? -(float) $existing['amount'] : (float) $existing['amount'];
            Wallet::adjustBalance($pdo, $existing['wallet_id'], $userId, $reverseDelta);

            $stmt = $pdo->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?');
            $stmt->execute([$id, $userId]);

            $pdo->commit();
            return $existing;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function getSummaryCards(int $userId, array $filters = []): array
    {
        $pdo = Database::getConnection();

        // Total balance & wallet count across all wallets (or filtered single wallet)
        if (!empty($filters['wallet_id'])) {
            $wStmt = $pdo->prepare('SELECT COALESCE(SUM(balance), 0) AS total_balance, COUNT(*) AS wallet_count FROM wallets WHERE user_id = ? AND id = ?');
            $wStmt->execute([$userId, (int) $filters['wallet_id']]);
        } else {
            $wStmt = $pdo->prepare('SELECT COALESCE(SUM(balance), 0) AS total_balance, COUNT(*) AS wallet_count FROM wallets WHERE user_id = ?');
            $wStmt->execute([$userId]);
        }
        $walletRow = $wStmt->fetch();
        $totalBalance = (float) ($walletRow['total_balance'] ?? 0);
        $walletCount = (int) ($walletRow['wallet_count'] ?? 0);

        // Total income & expense within optional filters
        $conditions = ['user_id = ?'];
        $params = [$userId];

        if (!empty($filters['wallet_id'])) {
            $conditions[] = 'wallet_id = ?';
            $params[] = (int) $filters['wallet_id'];
        }
        if (!empty($filters['start_date'])) {
            $conditions[] = 'transaction_date >= ?';
            $params[] = $filters['start_date'];
        }
        if (!empty($filters['end_date'])) {
            $conditions[] = 'transaction_date <= ?';
            $params[] = $filters['end_date'];
        }

        $whereSql = implode(' AND ', $conditions);
        $tStmt = $pdo->prepare(
            "SELECT
                COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
                COALESCE(SUM(CASE WHEN type = 'income' THEN 1 ELSE 0 END), 0) AS income_count,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN 1 ELSE 0 END), 0) AS expense_count,
                COUNT(*) AS transaction_count
             FROM transactions
             WHERE {$whereSql}"
        );
        $tStmt->execute($params);
        $totals = $tStmt->fetch();

        $totalIncome = (float) $totals['total_income'];
        $totalExpense = (float) $totals['total_expense'];

        return [
            'total_balance'     => $totalBalance,
            'wallet_count'      => $walletCount,
            'total_income'      => $totalIncome,
            'total_expense'     => $totalExpense,
            'net_cashflow'      => $totalIncome - $totalExpense,
            'income_count'      => (int) $totals['income_count'],
            'expense_count'     => (int) $totals['expense_count'],
            'transaction_count' => (int) $totals['transaction_count'],
        ];
    }

    public static function getSummaryByCategory(int $userId, array $filters = []): array
    {
        $pdo = Database::getConnection();
        $conditions = ['t.user_id = ?'];
        $params = [$userId];

        if (!empty($filters['type']) && in_array($filters['type'], self::ALLOWED_TYPES, true)) {
            $conditions[] = 't.type = ?';
            $params[] = $filters['type'];
        }
        if (!empty($filters['wallet_id'])) {
            $conditions[] = 't.wallet_id = ?';
            $params[] = (int) $filters['wallet_id'];
        }
        if (!empty($filters['start_date'])) {
            $conditions[] = 't.transaction_date >= ?';
            $params[] = $filters['start_date'];
        }
        if (!empty($filters['end_date'])) {
            $conditions[] = 't.transaction_date <= ?';
            $params[] = $filters['end_date'];
        }

        $whereSql = implode(' AND ', $conditions);
        $stmt = $pdo->prepare(
            "SELECT
                c.id AS category_id,
                c.name AS category_name,
                c.type,
                c.icon,
                c.color,
                COALESCE(SUM(t.amount), 0) AS total_amount,
                COUNT(t.id) AS transaction_count
             FROM transactions t
             INNER JOIN categories c ON c.id = t.category_id
             WHERE {$whereSql}
             GROUP BY c.id, c.name, c.type, c.icon, c.color
             ORDER BY total_amount DESC"
        );
        $stmt->execute($params);

        return array_map(static function (array $row): array {
            return [
                'category_id'       => (int) $row['category_id'],
                'category_name'     => $row['category_name'],
                'type'              => $row['type'],
                'icon'              => $row['icon'],
                'color'             => $row['color'],
                'total_amount'      => (float) $row['total_amount'],
                'transaction_count' => (int) $row['transaction_count'],
            ];
        }, $stmt->fetchAll());
    }

    public static function getSummaryByMonth(int $userId, array $filters = []): array
    {
        $pdo = Database::getConnection();
        $conditions = ['user_id = ?'];
        $params = [$userId];

        if (!empty($filters['wallet_id'])) {
            $conditions[] = 'wallet_id = ?';
            $params[] = (int) $filters['wallet_id'];
        }
        if (!empty($filters['year'])) {
            $conditions[] = 'YEAR(transaction_date) = ?';
            $params[] = (int) $filters['year'];
        }
        if (!empty($filters['start_date'])) {
            $conditions[] = 'transaction_date >= ?';
            $params[] = $filters['start_date'];
        }
        if (!empty($filters['end_date'])) {
            $conditions[] = 'transaction_date <= ?';
            $params[] = $filters['end_date'];
        }

        $whereSql = implode(' AND ', $conditions);
        $stmt = $pdo->prepare(
            "SELECT
                DATE_FORMAT(transaction_date, '%Y-%m') AS month,
                COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
                COUNT(*) AS transaction_count
             FROM transactions
             WHERE {$whereSql}
             GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
             ORDER BY month ASC"
        );
        $stmt->execute($params);

        return array_map(static function (array $row): array {
            $income = (float) $row['total_income'];
            $expense = (float) $row['total_expense'];
            return [
                'month'             => $row['month'],
                'total_income'      => $income,
                'total_expense'     => $expense,
                'net_cashflow'      => $income - $expense,
                'transaction_count' => (int) $row['transaction_count'],
            ];
        }, $stmt->fetchAll());
    }

    private static function format(array $row): array
    {
        return [
            'id'               => (int) $row['id'],
            'user_id'          => (int) $row['user_id'],
            'wallet_id'        => (int) $row['wallet_id'],
            'wallet_name'      => $row['wallet_name'],
            'wallet_type'      => $row['wallet_type'],
            'category_id'      => (int) $row['category_id'],
            'category_name'    => $row['category_name'],
            'category_icon'    => $row['category_icon'],
            'category_color'   => $row['category_color'],
            'type'             => $row['type'],
            'amount'           => (float) $row['amount'],
            'transaction_date' => $row['transaction_date'],
            'note'             => $row['note'],
            'receipt_image'    => $row['receipt_image'],
            'receipt_url'      => Upload::publicUrl($row['receipt_image']),
            'client_id'        => $row['client_id'],
            'created_at'       => $row['created_at'],
            'updated_at'       => $row['updated_at'],
        ];
    }
}
