-- WalletHub / FinTracker (T3 - Financial Tracker) Seed Data
-- Demo accounts (all use password: password123):
--   1. demo@fintracker.test       / password123 (Saskara - Akun Demo Utama)
--   2. saskara@student.its.ac.id  / password123 (Saskara - Akun Mahasiswa ITS)
--   3. siti@fintracker.test       / password123 (Siti Rahma - Uji Isolasi Data)

USE `fin_tracker`;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `transactions`;
TRUNCATE TABLE `categories`;
TRUNCATE TABLE `wallets`;
TRUNCATE TABLE `auth_tokens`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- Users (password: "password123" hashed with PHP password_hash PASSWORD_BCRYPT)
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`) VALUES
(1, 'Saskara', 'demo@fintracker.test', '$2y$10$nY9FUSUKOFkfJkRue7l3fufqu1dteYOcoFh26AwpIwBlzVtJ06PHm'),
(2, 'Siti Rahma', 'siti@fintracker.test', '$2y$10$nY9FUSUKOFkfJkRue7l3fufqu1dteYOcoFh26AwpIwBlzVtJ06PHm'),
(3, 'Saskara ITS', 'saskara@student.its.ac.id', '$2y$10$nY9FUSUKOFkfJkRue7l3fufqu1dteYOcoFh26AwpIwBlzVtJ06PHm');

-- Wallets for User 1 (demo@fintracker.test) - Total: Rp 12.450.000
INSERT INTO `wallets` (`id`, `user_id`, `name`, `type`, `balance`, `currency`) VALUES
(1, 1, 'Dompet Harian', 'cash', 1250000.00, 'IDR'),
(2, 1, 'BCA Tabungan', 'bank', 9400000.00, 'IDR'),
(3, 1, 'GoPay / QRIS', 'e-wallet', 1800000.00, 'IDR');

-- Wallets for Siti (user_id = 2) - to verify data isolation
INSERT INTO `wallets` (`id`, `user_id`, `name`, `type`, `balance`, `currency`) VALUES
(4, 2, 'Mandiri', 'bank', 4500000.00, 'IDR');

-- Wallets for User 3 (saskara@student.its.ac.id)
INSERT INTO `wallets` (`id`, `user_id`, `name`, `type`, `balance`, `currency`) VALUES
(5, 3, 'Dompet Harian', 'cash', 1250000.00, 'IDR'),
(6, 3, 'BCA Tabungan', 'bank', 9400000.00, 'IDR'),
(7, 3, 'GoPay / QRIS', 'e-wallet', 1800000.00, 'IDR');

-- Categories for User 1
INSERT INTO `categories` (`id`, `user_id`, `name`, `type`, `icon`, `color`) VALUES
(1, 1, 'Gaji & Beasiswa', 'income', 'briefcase', '#10b981'),
(2, 1, 'Honor & Freelance', 'income', 'laptop', '#34d399'),
(3, 1, 'Makan & Minum', 'expense', 'utensils', '#2563eb'),
(4, 1, 'Transportasi', 'expense', 'car', '#06b6d4'),
(5, 1, 'Belanja Kebutuhan', 'expense', 'shopping-bag', '#f59e0b'),
(6, 1, 'Tagihan & Internet', 'expense', 'receipt', '#8b5cf6');

-- Categories for Siti (user_id = 2)
INSERT INTO `categories` (`id`, `user_id`, `name`, `type`, `icon`, `color`) VALUES
(7, 2, 'Gaji', 'income', 'briefcase', '#10b981'),
(8, 2, 'Makan', 'expense', 'utensils', '#ef4444');

-- Categories for User 3
INSERT INTO `categories` (`id`, `user_id`, `name`, `type`, `icon`, `color`) VALUES
(9, 3, 'Gaji & Beasiswa', 'income', 'briefcase', '#10b981'),
(10, 3, 'Honor & Freelance', 'income', 'laptop', '#34d399'),
(11, 3, 'Makan & Minum', 'expense', 'utensils', '#2563eb'),
(12, 3, 'Transportasi', 'expense', 'car', '#06b6d4'),
(13, 3, 'Belanja Kebutuhan', 'expense', 'shopping-bag', '#f59e0b'),
(14, 3, 'Tagihan & Internet', 'expense', 'receipt', '#8b5cf6');

-- Transactions for User 1 across Oct, Nov, Dec 2026 for rich monthly & category charts
INSERT INTO `transactions` (`id`, `user_id`, `wallet_id`, `category_id`, `type`, `amount`, `transaction_date`, `note`, `receipt_image`) VALUES
(1, 1, 2, 1, 'income', 6000000.00, '2026-10-02', 'Kiriman bulanan & beasiswa Oktober', NULL),
(2, 1, 1, 3, 'expense', 820000.00, '2026-10-10', 'Makan harian minggu pertama-kedua', NULL),
(3, 1, 3, 4, 'expense', 410000.00, '2026-10-18', 'Transportasi ojol & BBM Oktober', NULL),
(4, 1, 2, 6, 'expense', 450000.00, '2026-10-25', 'Tagihan WiFi & listrik kos', NULL),
(5, 1, 2, 1, 'income', 6500000.00, '2026-11-01', 'Kiriman bulanan & beasiswa November', NULL),
(6, 1, 2, 2, 'income', 1200000.00, '2026-11-15', 'Freelance pembuatan landing page', NULL),
(7, 1, 1, 3, 'expense', 980000.00, '2026-11-12', 'Konsumsi & kopi kerja kelompok', NULL),
(8, 1, 3, 4, 'expense', 520000.00, '2026-11-20', 'Transportasi kampus & kereta', NULL),
(9, 1, 2, 5, 'expense', 610000.00, '2026-11-24', 'Buku referensi & perlengkapan kuliah', NULL),
(10, 1, 2, 6, 'expense', 454200.00, '2026-11-28', 'Paket data & internet kos', NULL),
(11, 1, 2, 1, 'income', 7000000.00, '2026-12-01', 'Beasiswa & kiriman Desember', NULL),
(12, 1, 2, 6, 'expense', 454200.00, '2026-12-02', 'Tagihan WiFi & listrik kos Desember', '/uploads/receipts/sample_struk_kantin.png'),
(13, 1, 3, 3, 'expense', 1328000.00, '2026-12-03', 'Katering & konsumsi bulanan', NULL),
(14, 1, 3, 4, 'expense', 728800.00, '2026-12-04', 'Langganan transport & tiket kereta', NULL),
(15, 1, 2, 5, 'expense', 649000.00, '2026-12-05', 'Belanja Bulanan Minimarket', '/uploads/receipts/sample_struk_kantin.png'),
(16, 1, 1, 4, 'expense', 50000.00, '2026-12-06', 'Isi BBM Pertamax SPBU Keputih', '/uploads/receipts/sample_struk_kantin.png'),
(17, 1, 2, 2, 'income', 1500000.00, '2026-12-07', 'Honor Asisten Praktikum PWEB', NULL),
(18, 1, 3, 3, 'expense', 35000.00, '2026-12-08', 'Makan Siang Kantin Pusat ITS', '/uploads/receipts/sample_struk_kantin.png');

-- Transaction for Siti (user_id = 2)
INSERT INTO `transactions` (`id`, `user_id`, `wallet_id`, `category_id`, `type`, `amount`, `transaction_date`, `note`, `receipt_image`) VALUES
(19, 2, 4, 7, 'income', 5000000.00, '2026-12-01', 'Gaji Siti', NULL);

-- Transactions for User 3 (saskara@student.its.ac.id)
INSERT INTO `transactions` (`id`, `user_id`, `wallet_id`, `category_id`, `type`, `amount`, `transaction_date`, `note`, `receipt_image`) VALUES
(20, 3, 6, 9, 'income', 7000000.00, '2026-12-01', 'Beasiswa & kiriman Desember', NULL),
(21, 3, 6, 14, 'expense', 454200.00, '2026-12-02', 'Tagihan WiFi & listrik kos Desember', '/uploads/receipts/sample_struk_kantin.png'),
(22, 3, 7, 11, 'expense', 1328000.00, '2026-12-03', 'Katering & konsumsi bulanan', NULL),
(23, 3, 7, 12, 'expense', 728800.00, '2026-12-04', 'Langganan transport & tiket kereta', NULL),
(24, 3, 6, 13, 'expense', 649000.00, '2026-12-05', 'Belanja Bulanan Minimarket', '/uploads/receipts/sample_struk_kantin.png'),
(25, 3, 5, 12, 'expense', 50000.00, '2026-12-06', 'Isi BBM Pertamax SPBU Keputih', '/uploads/receipts/sample_struk_kantin.png'),
(26, 3, 6, 10, 'income', 1500000.00, '2026-12-07', 'Honor Asisten Praktikum PWEB', NULL),
(27, 3, 7, 11, 'expense', 35000.00, '2026-12-08', 'Makan Siang Kantin Pusat ITS', '/uploads/receipts/sample_struk_kantin.png');
