<?php
declare(strict_types=1);

// Allow PHP built-in server (`php -S localhost:8000 index.php`) to serve static files (e.g. uploaded receipts)
if (PHP_SAPI === 'cli-server') {
    $urlPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $staticFile = __DIR__ . str_replace('/', DIRECTORY_SEPARATOR, $urlPath);
    if ($urlPath !== '/' && is_file($staticFile)) {
        return false;
    }
}

require_once __DIR__ . '/config/env.php';
loadEnv(__DIR__ . '/.env');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/core/Response.php';
require_once __DIR__ . '/core/Request.php';
require_once __DIR__ . '/core/Router.php';
require_once __DIR__ . '/core/Upload.php';
require_once __DIR__ . '/middleware/CorsMiddleware.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';

require_once __DIR__ . '/models/User.php';
require_once __DIR__ . '/models/AuthToken.php';
require_once __DIR__ . '/models/Wallet.php';
require_once __DIR__ . '/models/Category.php';
require_once __DIR__ . '/models/Transaction.php';

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/WalletController.php';
require_once __DIR__ . '/controllers/CategoryController.php';
require_once __DIR__ . '/controllers/TransactionController.php';
require_once __DIR__ . '/controllers/SummaryController.php';

CorsMiddleware::handle();

set_exception_handler(static function (Throwable $e): void {
    $isDev = env('APP_ENV', 'production') === 'development';
    $errors = $isDev ? ['exception' => $e->getMessage()] : [];
    Response::error('Terjadi kesalahan pada server.', 500, $errors);
});

$request = new Request();
$router = new Router();

require __DIR__ . '/routes/api.php';

$router->dispatch($request);
