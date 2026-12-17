# FinTracker API — T3 Financial Tracker (REST API Backend)

Backend REST API untuk Final Project **EF234301 Pemrograman Web A (ITS)** dengan topik **T3 · Financial Tracker**.
Dibangun menggunakan **PHP Native Modular + MySQL (PDO)** tanpa ketergantungan framework berat, siap dipasangkan dengan frontend React + Tailwind/Bootstrap.

## Fitur Utama

- **Autentikasi Bearer Token**: Register, Login, Profile (`/me`), dan Logout (revoke token di database).
- **Isolasi Data per Pengguna**: Setiap query difilter berdasarkan `user_id` sehingga data akun lain tidak dapat dilihat/diubah.
- **CRUD Dompet (`wallets`)**: Mendukung tipe `cash`, `bank`, dan `e-wallet` dengan saldo otomatis menyesuaikan setiap transaksi.
- **CRUD Kategori (`categories`)**: Kategori pemasukan (`income`) & pengeluaran (`expense`) beserta `icon` dan `color`.
- **CRUD Transaksi (`transactions`)**:
  - Otomatis memperbarui saldo dompet secara atomik (`PDO::beginTransaction`).
  - Filter berdasarkan `wallet_id`, `category_id`, `type`, `start_date`, `end_date`, `search`, dan paginasi (`page`, `limit`).
  - **Upload Foto Struk (Media Support)**: Validasi MIME type (`image/jpeg`, `image/png`, `image/webp`), `getimagesize()`, dan batas ukuran (default 2 MB).
- **Ringkasan & Grafik (`summary`)**:
  - Kartu angka: total saldo, total pemasukan, total pengeluaran, net cashflow.
  - Grafik per kategori (`/api/summary/by-category`).
  - Grafik per bulan (`/api/summary/by-month`).
- **Dukungan Offline Sync (A1)**: Endpoint `POST /api/sync/transactions` dengan `client_id` idempotency untuk sinkronisasi data dari IndexedDB.

---

## Struktur Folder (Modular — Kriteria R2)

```text
fin-tracker-api/
├── .env.example              # Template environment variables (.env tidak di-commit)
├── .gitignore
├── .htaccess                 # URL rewrite untuk Apache / XAMPP / cPanel
├── index.php                 # Front controller
├── config/
│   ├── env.php               # Loader .env
│   └── database.php          # Koneksi PDO MySQL
├── core/
│   ├── Request.php           # Parsing JSON, form-data, query, Bearer token
│   ├── Response.php          # Format response JSON seragam
│   ├── Router.php            # REST router dengan parameter :id & middleware
│   └── Upload.php            # Validasi & penyimpanan foto struk
├── middleware/
│   ├── CorsMiddleware.php    # Konfigurasi CORS
│   └── AuthMiddleware.php    # Verifikasi Bearer token
├── models/
│   ├── User.php
│   ├── AuthToken.php
│   ├── Wallet.php
│   ├── Category.php
│   └── Transaction.php
├── controllers/
│   ├── AuthController.php
│   ├── WalletController.php
│   ├── CategoryController.php
│   ├── TransactionController.php
│   └── SummaryController.php
├── routes/
│   └── api.php               # Definisi semua route REST API
├── database/
│   ├── schema.sql            # Struktur tabel MySQL
│   └── seed.sql              # Data contoh (akun demo + transaksi)
├── uploads/receipts/         # Penyimpanan gambar struk
├── postman/
│   └── fin-tracker-api.postman_collection.json
└── tests/
    └── ApiTest.php           # 15 automated end-to-end tests
```

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ auth_tokens : "has"
    users ||--o{ wallets : "owns"
    users ||--o{ categories : "owns"
    users ||--o{ transactions : "records"
    wallets ||--o{ transactions : "contains"
    categories ||--o{ transactions : "classifies"

    users {
        int id PK
        varchar name
        varchar email UK
        varchar password_hash
        timestamp created_at
        timestamp updated_at
    }

    auth_tokens {
        int id PK
        int user_id FK
        char token_hash UK
        datetime expires_at
        timestamp created_at
    }

    wallets {
        int id PK
        int user_id FK
        varchar name
        enum type "cash | bank | e-wallet"
        decimal balance
        varchar currency
        timestamp created_at
        timestamp updated_at
    }

    categories {
        int id PK
        int user_id FK
        varchar name
        enum type "income | expense"
        varchar icon
        varchar color
        timestamp created_at
        timestamp updated_at
    }

    transactions {
        int id PK
        int user_id FK
        int wallet_id FK
        int category_id FK
        enum type "income | expense"
        decimal amount
        date transaction_date
        text note
        varchar receipt_image
        varchar client_id UK
        timestamp created_at
        timestamp updated_at
    }
```

---

## Daftar Endpoint REST API

Semua endpoint selain `/api/health`, `/api/auth/register`, dan `/api/auth/login` membutuhkan header:
`Authorization: Bearer <token>`

### System & Auth
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Cek status API |
| `POST` | `/api/auth/register` | Registrasi akun baru (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Login dan dapatkan Bearer token |
| `GET` | `/api/auth/me` | Data user yang sedang login |
| `POST` | `/api/auth/logout` | Logout (menghapus token aktif) |

### Wallets (Dompet)
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/wallets` | Daftar dompet milik user |
| `POST` | `/api/wallets` | Tambah dompet (`name`, `type`, `balance`, `currency`) |
| `GET` | `/api/wallets/:id` | Detail dompet |
| `PUT` / `PATCH` | `/api/wallets/:id` | Ubah dompet |
| `DELETE` | `/api/wallets/:id` | Hapus dompet (beserta transaksinya) |

### Categories (Kategori)
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/categories` | Daftar kategori (opsional `?type=income\|expense`) |
| `POST` | `/api/categories` | Tambah kategori (`name`, `type`, `icon`, `color`) |
| `GET` | `/api/categories/:id` | Detail kategori |
| `PUT` / `PATCH` | `/api/categories/:id` | Ubah kategori |
| `DELETE` | `/api/categories/:id` | Hapus kategori (ditolak jika masih dipakai transaksi) |

### Transactions & Receipt Media
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/transactions` | Daftar transaksi (filter: `wallet_id`, `category_id`, `type`, `start_date`, `end_date`, `search`, `page`, `limit`) |
| `POST` | `/api/transactions` | Catat transaksi (JSON atau `multipart/form-data` + opsional file `receipt`) |
| `GET` | `/api/transactions/:id` | Detail transaksi |
| `PUT` / `PATCH` | `/api/transactions/:id` | Ubah transaksi (saldo dompet otomatis disesuaikan) |
| `DELETE` | `/api/transactions/:id` | Hapus transaksi (saldo dompet otomatis dikembalikan) |
| `POST` | `/api/transactions/:id/receipt` | Unggah / ganti foto struk (`multipart/form-data`, field `receipt`) |
| `DELETE` | `/api/transactions/:id/receipt` | Hapus foto struk |
| `POST` | `/api/sync/transactions` | Sinkronisasi batch transaksi offline (`client_id` idempotent) |

### Summary & Grafik
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/summary` | Kartu ringkasan: `total_balance`, `total_income`, `total_expense`, `net_cashflow` |
| `GET` | `/api/summary/by-category` | Total per kategori untuk grafik (`?type=expense&wallet_id=&start_date=&end_date=`) |
| `GET` | `/api/summary/by-month` | Total pemasukan & pengeluaran per bulan (`?year=2026&wallet_id=`) |

---

## Cara Menjalankan Lokal (XAMPP / PHP 8.1+)

1. **Nyalakan MySQL** (via XAMPP Control Panel).
2. **Import database & data contoh**:
   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
   C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
   ```
   Akun demo dari `seed.sql`:
   - Email: `demo@fintracker.test` (atau `saskara@student.its.ac.id`)
   - Password: `password123`

---

## Checklist Kesiapan & Pembagian Tugas Kelompok

- **Topik**: T3 · Financial Tracker (**WalletHub**)
- **Repository Target**: `IF-Pemrograman-Web/FP_<NRP1>_<NRP2>_WalletHub`
- **Stack**: React 18 + Vite + Tailwind CSS (Frontend PWA) & PHP 8 Native Modular + MySQL (REST API)
- **Pembagian Tugas**:
  - **Anggota 1 (NRP 1)**: Desain database MySQL (`schema.sql` & `seed.sql`), REST API PHP modular, autentikasi Bearer token, validasi unggah media struk, endpoint summary & offline sync, Postman Collection, dan automated API testing (`15 test`).
  - **Anggota 2 (NRP 2)**: UI/UX React + Tailwind responsif (desktop & mobile bottom-nav), grafik ringkasan kategori & bulanan, PWA (`manifest.webmanifest` + Service Worker + antrean IndexedDB), aksesibilitas keyboard/ARIA, dan automated frontend testing (`11 test`).
- **Rencana Deploy HTTPS**:
  - Frontend React PWA: **Vercel / Netlify (HTTPS)**
  - Backend PHP + MySQL: **Railway / cPanel Hosting / VPS (HTTPS)**
3. **Salin file environment**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Sesuaikan kredensial `DB_*` dan `CORS_ALLOWED_ORIGINS` di `.env`.
4. **Jalankan server lokal**:
   ```powershell
   C:\xampp\php\php.exe -S localhost:8000 index.php
   ```
   *(Atau letakkan folder ini di `C:\xampp\htdocs\fin-tracker-api` dan akses via Apache XAMPP).*

---

## Cara Menjalankan Automated Test (Kriteria A3)

Pastikan server API berjalan di `http://localhost:8000`, lalu jalankan 15 automated test:

```powershell
C:\xampp\php\php.exe tests\ApiTest.php http://localhost:8000
```

Koleksi Postman juga tersedia di `../postman/WalletHub_API.postman_collection.json`.
