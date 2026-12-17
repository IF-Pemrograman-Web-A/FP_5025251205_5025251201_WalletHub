<?php
declare(strict_types=1);

/**
 * Automated End-to-End API Test Suite for FinTracker API (Kriteria Tambahan A3: >= 10 automated tests).
 * Zero external dependencies — run directly with PHP CLI:
 *
 *   php tests/ApiTest.php http://localhost:8000
 */

$baseUrl = rtrim($argv[1] ?? getenv('API_BASE_URL') ?: 'http://localhost:8000', '/');
$passed = 0;
$failed = 0;

function apiRequest(
    string $method,
    string $url,
    ?array $jsonBody = null,
    ?string $token = null,
    ?array $multipartBody = null
): array {
    $ch = curl_init($url);
    $headers = [];

    if ($token !== null) {
        $headers[] = "Authorization: Bearer {$token}";
    }

    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, strtoupper($method));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);

    if ($multipartBody !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $multipartBody);
    } elseif ($jsonBody !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($jsonBody));
    }

    if (!empty($headers)) {
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    }

    $raw = curl_exec($ch);
    $errno = curl_errno($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0) {
        throw new RuntimeException("cURL error ({$errno}): {$error}");
    }

    $decoded = json_decode((string) $raw, true);
    return [
        'status' => $status,
        'body'   => is_array($decoded) ? $decoded : ['raw' => $raw],
    ];
}

function runTest(string $name, callable $fn): void
{
    global $passed, $failed;
    try {
        $fn();
        $passed++;
        echo "[PASS] {$name}\n";
    } catch (Throwable $e) {
        $failed++;
        echo "[FAIL] {$name}\n";
        echo "       -> {$e->getMessage()}\n";
    }
}

function assertEqual(mixed $expected, mixed $actual, string $msg = ''): void
{
    if ($expected !== $actual) {
        $expStr = var_export($expected, true);
        $actStr = var_export($actual, true);
        throw new RuntimeException(($msg ? "{$msg}: " : '') . "Expected {$expStr}, got {$actStr}");
    }
}

function assertTrue(bool $cond, string $msg = 'Assertion failed'): void
{
    if (!$cond) {
        throw new RuntimeException($msg);
    }
}

echo "=================================================\n";
echo " FinTracker API Automated Test Suite\n";
echo " Target: {$baseUrl}\n";
echo "=================================================\n\n";

$uniqueSuffix = bin2hex(random_bytes(4));
$testEmailA = "user_a_{$uniqueSuffix}@fintracker.test";
$testEmailB = "user_b_{$uniqueSuffix}@fintracker.test";
$tokenA = '';
$tokenB = '';
$walletId = 0;
$incomeCatId = 0;
$expenseCatId = 0;
$txId = 0;

// 1. Health check
runTest('01. GET /api/health returns 200 healthy', static function () use ($baseUrl): void {
    $res = apiRequest('GET', "{$baseUrl}/api/health");
    assertEqual(200, $res['status']);
    assertEqual(true, $res['body']['success'] ?? null);
    assertEqual('healthy', $res['body']['data']['status'] ?? null);
});

// 2. Protected route without token returns 401
runTest('02. GET /api/wallets without token returns 401', static function () use ($baseUrl): void {
    $res = apiRequest('GET', "{$baseUrl}/api/wallets");
    assertEqual(401, $res['status']);
    assertEqual(false, $res['body']['success'] ?? null);
});

// 3. Register User A
runTest('03. POST /api/auth/register creates new user and returns token', static function () use ($baseUrl, $testEmailA, &$tokenA): void {
    $res = apiRequest('POST', "{$baseUrl}/api/auth/register", [
        'name'     => 'Test User A',
        'email'    => $testEmailA,
        'password' => 'secret123',
    ]);
    assertEqual(201, $res['status']);
    assertEqual(true, $res['body']['success'] ?? null);
    assertTrue(!empty($res['body']['data']['token']), 'Token should not be empty');
    $tokenA = (string) $res['body']['data']['token'];
});

// 4. Duplicate email rejected with 409
runTest('04. POST /api/auth/register rejects duplicate email with 409', static function () use ($baseUrl, $testEmailA): void {
    $res = apiRequest('POST', "{$baseUrl}/api/auth/register", [
        'name'     => 'Duplicate User',
        'email'    => $testEmailA,
        'password' => 'secret123',
    ]);
    assertEqual(409, $res['status']);
});

// 5. Login User A & GET /api/auth/me
runTest('05. POST /api/auth/login and GET /api/auth/me succeed', static function () use ($baseUrl, $testEmailA, &$tokenA): void {
    $login = apiRequest('POST', "{$baseUrl}/api/auth/login", [
        'email'    => $testEmailA,
        'password' => 'secret123',
    ]);
    assertEqual(200, $login['status']);
    $tokenA = (string) $login['body']['data']['token'];

    $me = apiRequest('GET', "{$baseUrl}/api/auth/me", null, $tokenA);
    assertEqual(200, $me['status']);
    assertEqual($testEmailA, $me['body']['data']['email'] ?? null);
});

// 6. Create & Read & Update Wallet
runTest('06. CRUD Wallet (POST, GET, PUT /api/wallets)', static function () use ($baseUrl, &$tokenA, &$walletId): void {
    $create = apiRequest('POST', "{$baseUrl}/api/wallets", [
        'name'     => 'Bank BCA',
        'type'     => 'bank',
        'balance'  => 1000000,
        'currency' => 'IDR',
    ], $tokenA);
    assertEqual(201, $create['status']);
    $walletId = (int) $create['body']['data']['id'];
    assertEqual(1000000.0, (float) $create['body']['data']['balance']);

    $update = apiRequest('PUT', "{$baseUrl}/api/wallets/{$walletId}", [
        'name' => 'Bank BCA Utama',
    ], $tokenA);
    assertEqual(200, $update['status']);
    assertEqual('Bank BCA Utama', $update['body']['data']['name'] ?? null);
});

// 7. Create Categories (income & expense)
runTest('07. CRUD Category (POST, GET /api/categories)', static function () use ($baseUrl, &$tokenA, &$incomeCatId, &$expenseCatId): void {
    $inc = apiRequest('POST', "{$baseUrl}/api/categories", [
        'name'  => 'Gaji',
        'type'  => 'income',
        'icon'  => 'briefcase',
        'color' => '#10b981',
    ], $tokenA);
    assertEqual(201, $inc['status']);
    $incomeCatId = (int) $inc['body']['data']['id'];

    $exp = apiRequest('POST', "{$baseUrl}/api/categories", [
        'name'  => 'Makan',
        'type'  => 'expense',
        'icon'  => 'utensils',
        'color' => '#ef4444',
    ], $tokenA);
    assertEqual(201, $exp['status']);
    $expenseCatId = (int) $exp['body']['data']['id'];

    $list = apiRequest('GET', "{$baseUrl}/api/categories?type=expense", null, $tokenA);
    assertEqual(200, $list['status']);
    assertEqual(1, count($list['body']['data'] ?? []));
});

// 8. Create Income & Expense Transactions and verify automatic wallet balance update
runTest('08. POST /api/transactions updates wallet balance automatically', static function () use ($baseUrl, &$tokenA, &$walletId, &$incomeCatId, &$expenseCatId, &$txId): void {
    $incTx = apiRequest('POST', "{$baseUrl}/api/transactions", [
        'wallet_id'        => $walletId,
        'category_id'      => $incomeCatId,
        'type'             => 'income',
        'amount'           => 500000,
        'transaction_date' => '2026-12-01',
        'note'             => 'Bonus proyek',
    ], $tokenA);
    assertEqual(201, $incTx['status']);

    $expTx = apiRequest('POST', "{$baseUrl}/api/transactions", [
        'wallet_id'        => $walletId,
        'category_id'      => $expenseCatId,
        'type'             => 'expense',
        'amount'           => 150000,
        'transaction_date' => '2026-12-05',
        'note'             => 'Makan tim',
    ], $tokenA);
    assertEqual(201, $expTx['status']);
    $txId = (int) $expTx['body']['data']['id'];

    // Balance should be 1,000,000 + 500,000 - 150,000 = 1,350,000
    $wallet = apiRequest('GET', "{$baseUrl}/api/wallets/{$walletId}", null, $tokenA);
    assertEqual(200, $wallet['status']);
    assertEqual(1350000.0, (float) $wallet['body']['data']['balance']);
});

// 9. Update Transaction adjusts wallet balance correctly
runTest('09. PUT /api/transactions/:id recalculates wallet balance', static function () use ($baseUrl, &$tokenA, &$walletId, &$txId): void {
    // Change expense from 150,000 to 200,000 => wallet balance should drop by 50,000 to 1,300,000
    $upd = apiRequest('PUT', "{$baseUrl}/api/transactions/{$txId}", [
        'amount' => 200000,
        'note'   => 'Makan tim (update)',
    ], $tokenA);
    assertEqual(200, $upd['status']);

    $wallet = apiRequest('GET', "{$baseUrl}/api/wallets/{$walletId}", null, $tokenA);
    assertEqual(1300000.0, (float) $wallet['body']['data']['balance']);
});

// 10. Filter transactions by wallet and date range
runTest('10. GET /api/transactions filters by wallet_id and date range', static function () use ($baseUrl, &$tokenA, &$walletId): void {
    $res = apiRequest('GET', "{$baseUrl}/api/transactions?wallet_id={$walletId}&start_date=2026-12-04&end_date=2026-12-10", null, $tokenA);
    assertEqual(200, $res['status']);
    assertEqual(1, count($res['body']['data'] ?? []));
    assertEqual('2026-12-05', $res['body']['data'][0]['transaction_date'] ?? null);
});

// 11. Summary cards & chart endpoints (by-category & by-month)
runTest('11. GET /api/summary, /by-category, /by-month return accurate totals', static function () use ($baseUrl, &$tokenA): void {
    $sum = apiRequest('GET', "{$baseUrl}/api/summary", null, $tokenA);
    assertEqual(200, $sum['status']);
    assertEqual(1300000.0, (float) $sum['body']['data']['total_balance']);
    assertEqual(500000.0, (float) $sum['body']['data']['total_income']);
    assertEqual(200000.0, (float) $sum['body']['data']['total_expense']);

    $byCat = apiRequest('GET', "{$baseUrl}/api/summary/by-category?type=expense", null, $tokenA);
    assertEqual(200, $byCat['status']);
    assertEqual(200000.0, (float) ($byCat['body']['data'][0]['total_amount'] ?? 0));

    $byMonth = apiRequest('GET', "{$baseUrl}/api/summary/by-month?year=2026", null, $tokenA);
    assertEqual(200, $byMonth['status']);
    assertEqual('2026-12', $byMonth['body']['data'][0]['month'] ?? null);
});

// 12. Upload receipt image (valid PNG) and reject invalid file type
runTest('12. POST /api/transactions/:id/receipt validates and stores PNG image', static function () use ($baseUrl, &$tokenA, &$txId): void {
    // 1x1 valid PNG binary
    $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
    $tmpPng = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'test_receipt_' . uniqid() . '.png';
    file_put_contents($tmpPng, $pngBytes);

    $tmpTxt = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'test_invalid_' . uniqid() . '.txt';
    file_put_contents($tmpTxt, 'not an image');

    try {
        // Invalid file should return 422
        $badRes = apiRequest('POST', "{$baseUrl}/api/transactions/{$txId}/receipt", null, $tokenA, [
            'receipt' => new CURLFile($tmpTxt, 'text/plain', 'hack.txt'),
        ]);
        assertEqual(422, $badRes['status'], 'Invalid MIME should be rejected');

        // Valid PNG should return 200 with receipt_image path
        $goodRes = apiRequest('POST', "{$baseUrl}/api/transactions/{$txId}/receipt", null, $tokenA, [
            'receipt' => new CURLFile($tmpPng, 'image/png', 'struk.png'),
        ]);
        assertEqual(200, $goodRes['status'], 'Valid PNG should be accepted');
        assertTrue(!empty($goodRes['body']['data']['receipt_image']), 'receipt_image should be populated');
    } finally {
        @unlink($tmpPng);
        @unlink($tmpTxt);
    }
});

// 13. Data isolation: User B cannot view User A's wallet or transaction
runTest('13. Data isolation: User B cannot access User A resources (404)', static function () use ($baseUrl, $testEmailB, &$tokenB, &$walletId, &$txId): void {
    $regB = apiRequest('POST', "{$baseUrl}/api/auth/register", [
        'name'     => 'Test User B',
        'email'    => $testEmailB,
        'password' => 'secret123',
    ]);
    assertEqual(201, $regB['status']);
    $tokenB = (string) $regB['body']['data']['token'];

    $walletRes = apiRequest('GET', "{$baseUrl}/api/wallets/{$walletId}", null, $tokenB);
    assertEqual(404, $walletRes['status'], 'User B must not see User A wallet');

    $txRes = apiRequest('GET', "{$baseUrl}/api/transactions/{$txId}", null, $tokenB);
    assertEqual(404, $txRes['status'], 'User B must not see User A transaction');
});

// 14. Offline sync batch endpoint with idempotency (client_id)
runTest('14. POST /api/sync/transactions syncs once and skips duplicate client_id', static function () use ($baseUrl, &$tokenA, &$walletId, &$expenseCatId): void {
    $clientId = 'offline-' . bin2hex(random_bytes(4));
    $payload = [
        'transactions' => [
            [
                'client_id'        => $clientId,
                'wallet_id'        => $walletId,
                'category_id'      => $expenseCatId,
                'type'             => 'expense',
                'amount'           => 50000,
                'transaction_date' => '2026-12-07',
                'note'             => 'Transaksi offline',
            ],
        ],
    ];

    $first = apiRequest('POST', "{$baseUrl}/api/sync/transactions", $payload, $tokenA);
    assertEqual(200, $first['status']);
    assertEqual(1, count($first['body']['data']['synced'] ?? []));

    $second = apiRequest('POST', "{$baseUrl}/api/sync/transactions", $payload, $tokenA);
    assertEqual(200, $second['status']);
    assertEqual(0, count($second['body']['data']['synced'] ?? []));
    assertEqual(1, count($second['body']['data']['skipped'] ?? []));
});

// 15. Delete transaction reverses balance & Logout revokes token
runTest('15. DELETE /api/transactions/:id reverses balance and POST /api/auth/logout revokes token', static function () use ($baseUrl, &$tokenA, &$walletId, &$txId): void {
    // Current balance: 1,300,000 - 50,000 (from sync) = 1,250,000
    // Deleting expense of 200,000 should restore balance to 1,450,000
    $del = apiRequest('DELETE', "{$baseUrl}/api/transactions/{$txId}", null, $tokenA);
    assertEqual(200, $del['status']);

    $wallet = apiRequest('GET', "{$baseUrl}/api/wallets/{$walletId}", null, $tokenA);
    assertEqual(1450000.0, (float) $wallet['body']['data']['balance']);

    $logout = apiRequest('POST', "{$baseUrl}/api/auth/logout", null, $tokenA);
    assertEqual(200, $logout['status']);

    $afterLogout = apiRequest('GET', "{$baseUrl}/api/auth/me", null, $tokenA);
    assertEqual(401, $afterLogout['status'], 'Revoked token must return 401');
});

echo "\n=================================================\n";
echo " Result: {$passed} passed, {$failed} failed\n";
echo "=================================================\n";

exit($failed > 0 ? 1 : 0);
