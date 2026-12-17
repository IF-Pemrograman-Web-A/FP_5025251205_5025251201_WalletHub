<?php
declare(strict_types=1);

class AuthController
{
    public static function register(Request $request): void
    {
        $name = trim((string) $request->input('name', ''));
        $email = strtolower(trim((string) $request->input('email', '')));
        $password = (string) $request->input('password', '');

        $errors = [];
        if ($name === '' || mb_strlen($name) < 2) {
            $errors['name'] = 'Nama wajib diisi minimal 2 karakter.';
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Format email tidak valid.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'Password minimal 6 karakter.';
        }

        if (!empty($errors)) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        if (User::findByEmail($email)) {
            Response::error('Email sudah terdaftar.', 409, ['email' => 'Email sudah digunakan.']);
        }

        $user = User::create($name, $email, $password);
        $tokenData = AuthToken::createForUser((int) $user['id']);

        Response::success([
            'user'       => $user,
            'token'      => $tokenData['token'],
            'token_type' => $tokenData['token_type'],
            'expires_at' => $tokenData['expires_at'],
        ], 'Registrasi berhasil.', 201);
    }

    public static function login(Request $request): void
    {
        $email = strtolower(trim((string) $request->input('email', '')));
        $password = (string) $request->input('password', '');

        if ($email === '' || $password === '') {
            Response::error('Email dan password wajib diisi.', 422);
        }

        $user = User::findByEmail($email);
        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::error('Email atau password salah.', 401);
        }

        $tokenData = AuthToken::createForUser((int) $user['id']);
        unset($user['password_hash']);

        Response::success([
            'user'       => $user,
            'token'      => $tokenData['token'],
            'token_type' => $tokenData['token_type'],
            'expires_at' => $tokenData['expires_at'],
        ], 'Login berhasil.');
    }

    public static function me(Request $request): void
    {
        Response::success($request->user, 'Profil pengguna.');
    }

    public static function logout(Request $request): void
    {
        if ($request->token) {
            AuthToken::revoke($request->token);
        }

        Response::success(null, 'Logout berhasil.');
    }
}
