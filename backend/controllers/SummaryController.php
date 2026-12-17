<?php
declare(strict_types=1);

class SummaryController
{
    public static function overview(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $filters = [
            'wallet_id'  => $request->query('wallet_id'),
            'start_date' => $request->query('start_date'),
            'end_date'   => $request->query('end_date'),
        ];

        $cards = Transaction::getSummaryCards($userId, $filters);
        Response::success($cards, 'Ringkasan keuangan berhasil diambil.');
    }

    public static function byCategory(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $type = $request->query('type');

        if ($type !== null && $type !== '' && !in_array($type, Transaction::ALLOWED_TYPES, true)) {
            Response::error('Parameter type harus income atau expense.', 422);
        }

        $filters = [
            'type'       => $type,
            'wallet_id'  => $request->query('wallet_id'),
            'start_date' => $request->query('start_date'),
            'end_date'   => $request->query('end_date'),
        ];

        $data = Transaction::getSummaryByCategory($userId, $filters);
        Response::success($data, 'Ringkasan per kategori berhasil diambil.');
    }

    public static function byMonth(Request $request): void
    {
        $userId = (int) $request->user['id'];
        $filters = [
            'wallet_id'  => $request->query('wallet_id'),
            'year'       => $request->query('year'),
            'start_date' => $request->query('start_date'),
            'end_date'   => $request->query('end_date'),
        ];

        $data = Transaction::getSummaryByMonth($userId, $filters);
        Response::success($data, 'Ringkasan per bulan berhasil diambil.');
    }
}
