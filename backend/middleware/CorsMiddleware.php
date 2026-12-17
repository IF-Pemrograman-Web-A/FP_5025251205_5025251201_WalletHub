<?php
declare(strict_types=1);

class CorsMiddleware
{
    public static function handle(): void
    {
        $allowedConfig = trim((string) env('CORS_ALLOWED_ORIGINS', '*'));
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

        if ($allowedConfig === '*') {
            header('Access-Control-Allow-Origin: *');
        } else {
            $allowedOrigins = array_map('trim', explode(',', $allowedConfig));
            if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
                header("Access-Control-Allow-Origin: {$origin}");
                header('Vary: Origin');
            }
        }

        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Max-Age: 86400');

        if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
