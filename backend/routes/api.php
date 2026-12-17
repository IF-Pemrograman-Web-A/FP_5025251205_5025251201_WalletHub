<?php
declare(strict_types=1);

$auth = [[AuthMiddleware::class, 'requireAuth']];

// Health check
$router->get('/api/health', static function (): void {
    Response::success([
        'app'       => env('APP_NAME', 'FinTracker API'),
        'status'    => 'healthy',
        'timestamp' => date('c'),
    ], 'API berjalan normal.');
});

// Auth endpoints
$router->post('/api/auth/register', [AuthController::class, 'register']);
$router->post('/api/auth/login', [AuthController::class, 'login']);
$router->get('/api/auth/me', [AuthController::class, 'me'], $auth);
$router->post('/api/auth/logout', [AuthController::class, 'logout'], $auth);

// Wallet CRUD
$router->get('/api/wallets', [WalletController::class, 'index'], $auth);
$router->post('/api/wallets', [WalletController::class, 'store'], $auth);
$router->get('/api/wallets/:id', [WalletController::class, 'show'], $auth);
$router->put('/api/wallets/:id', [WalletController::class, 'update'], $auth);
$router->patch('/api/wallets/:id', [WalletController::class, 'update'], $auth);
$router->delete('/api/wallets/:id', [WalletController::class, 'destroy'], $auth);

// Category CRUD
$router->get('/api/categories', [CategoryController::class, 'index'], $auth);
$router->post('/api/categories', [CategoryController::class, 'store'], $auth);
$router->get('/api/categories/:id', [CategoryController::class, 'show'], $auth);
$router->put('/api/categories/:id', [CategoryController::class, 'update'], $auth);
$router->patch('/api/categories/:id', [CategoryController::class, 'update'], $auth);
$router->delete('/api/categories/:id', [CategoryController::class, 'destroy'], $auth);

// Transaction CRUD + Receipt Media + Offline Sync
$router->get('/api/transactions', [TransactionController::class, 'index'], $auth);
$router->post('/api/transactions', [TransactionController::class, 'store'], $auth);
$router->get('/api/transactions/:id', [TransactionController::class, 'show'], $auth);
$router->put('/api/transactions/:id', [TransactionController::class, 'update'], $auth);
$router->patch('/api/transactions/:id', [TransactionController::class, 'update'], $auth);
$router->delete('/api/transactions/:id', [TransactionController::class, 'destroy'], $auth);
$router->post('/api/transactions/:id/receipt', [TransactionController::class, 'uploadReceipt'], $auth);
$router->delete('/api/transactions/:id/receipt', [TransactionController::class, 'deleteReceipt'], $auth);
$router->post('/api/sync/transactions', [TransactionController::class, 'sync'], $auth);

// Summary Cards & Chart Endpoints
$router->get('/api/summary', [SummaryController::class, 'overview'], $auth);
$router->get('/api/summary/by-category', [SummaryController::class, 'byCategory'], $auth);
$router->get('/api/summary/by-month', [SummaryController::class, 'byMonth'], $auth);
