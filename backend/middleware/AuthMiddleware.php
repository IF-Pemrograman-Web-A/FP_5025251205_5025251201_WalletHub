<?php
declare(strict_types=1);

class AuthMiddleware
{
    public static function requireAuth(Request $request): void
    {
        $token = $request->bearerToken();
        if (!$token) {
            Response::error('Autentikasi diperlukan. Sertakan header Authorization: Bearer <token>.', 401);
        }

        $user = AuthToken::findValidUserByToken($token);
        if (!$user) {
            Response::error('Token tidak valid atau sudah kedaluwarsa.', 401);
        }

        $request->user = $user;
        $request->token = $token;
    }
}
