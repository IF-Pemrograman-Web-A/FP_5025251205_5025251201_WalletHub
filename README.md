# WalletHub — Multi-Dompet Financial Tracker (T3)

Final Project **EF234301 Pemrograman Web A** — Departemen Teknik Informatika, Institut Teknologi Sepuluh Nopember (ITS).

## Anggota Kelompok

| Nama Mahasiswa | NRP | Peran Utama |
|---|---|---|
| **I Made Saskara Bawa** | `5025251205` | Frontend React + Tailwind CSS Responsif (Desktop & Mobile), Grafik Ringkasan Kategori & Bulanan, Progressive Web App (Service Worker + Antrean Offline IndexedDB), Aksesibilitas, Automated UI Testing |
| **Fadlie Akbar Indrianto** | `5025251201` | Backend REST API (PHP Modular + PDO MySQL), Skema & Seed Database, Autentikasi Bearer Token, Validasi Media Struk, Endpoint Agregasi & Offline Sync, Automated API Testing |

## Tautan Proyek

- **Production URL (HTTPS)**: *(Isi URL production setelah deploy)*
- **Backend Base API URL (HTTPS)**: *(Isi URL API setelah deploy)*
- **Video Demo (≤ 5 Menit)**: [Google Drive — Video Demo WalletHub](https://drive.google.com/file/d/1xcYIKL7L6P-Za9MKTaZZDPnwT6d5ushD/view?usp=sharing)
- **Link Sketsa Awal**: [Google Drive — Sketsa WalletHub](https://drive.google.com/file/d/1TvmJXofxs7-B_a6wqklGOADVBmgpB7zf/view?usp=sharing)
- **PDF Laporan Akhir Proyek**: [`Laporan_Akhir_FP_5025251205_5025251201_WalletHub.pdf`](./Laporan_Akhir_FP_5025251205_5025251201_WalletHub.pdf)
- **Laporan Hasil Pengujian Lengkap**: [`docs/HASIL_PENGUJIAN.md`](./docs/HASIL_PENGUJIAN.md)
- **Koleksi Postman API**: [`postman/WalletHub_API.postman_collection.json`](./postman/WalletHub_API.postman_collection.json)

---

## Deskripsi Aplikasi

**WalletHub** adalah aplikasi web pencatat keuangan pribadi multi-dompet (**Topik T3 · Financial Tracker**) yang memungkinkan pengguna mengelola berbagai sumber dana sekaligus—mulai dari **uang tunai (`cash`)**, **rekening bank (`bank`)**, hingga **dompet digital (`e-wallet`)**—dalam satu akun terisolasi yang aman.

Setiap pencatatan pemasukan maupun pengeluaran secara otomatis menyesuaikan saldo dompet secara atomik di database MySQL, dapat dilengkapi **unggah foto struk belanja**, difilter berdasarkan dompet dan rentang tanggal, divisualisasikan melalui **grafik donat per kategori** serta **grafik batang arus kas per bulan**, dan tetap berfungsi saat **offline** menggunakan **Service Worker + IndexedDB** dengan sinkronisasi otomatis ke server ketika koneksi kembali tersedia.

### Pratinjau Antarmuka & Arsitektur

![Tampilan Desktop WalletHub](./docs/images/mockup-desktop.png)

![Tampilan Mobile Responsif & PWA WalletHub](./docs/images/mockup-mobile.png)

![Arsitektur Alur Tambah Transaksi & Media](./docs/images/arsitektur-transaksi.png)

---

## Pemenuhan Kriteria Final Project

### Kriteria Wajib (Required: R1–R7)
- **R1 · Implement CRUD**: Operasi Create, Read, Update, Delete penuh lewat REST API + MySQL untuk **Dompet**, **Kategori**, dan **Transaksi** beserta kalkulasi saldo otomatis.
- **R2 · Modular**: Backend dipisah ke dalam `config/`, `core/`, `middleware/`, `models/`, `controllers/`, `routes/`; Frontend dipisah ke dalam `api/`, `context/`, `components/`, `pages/`, `utils/`. Seluruh file `.env` dikecualikan melalui `.gitignore` (hanya `.env.example` yang disertakan).
- **R3 · Responsive**: Navigasi beradaptasi penuh dari *Dark Navy Sidebar* di desktop menjadi *Top App Bar + Bottom Navigation + Floating Action Button (`+`)* di perangkat mobile/tablet.
- **R4 · Media Support**: Unggah, tampilkan, ganti, dan hapus foto struk transaksi dengan validasi format (`JPG`, `PNG`, `WEBP`), pemeriksaan MIME biner (`finfo` + `getimagesize`), dan batas ukuran maksimal `2 MB`.
- **R5 · Framework-based**: Frontend berbasis **React 18 + Vite + Tailwind CSS**, Backend berbasis **PHP 8 + MySQL (PDO)**.
- **R6 · Interactivity**: Single-Page Application tanpa reload halaman, dilengkapi indikator loading, notifikasi toast (`aria-live`), pratinjau proyeksi saldo langsung pada form, serta dialog konfirmasi sebelum penghapusan data.
- **R7 · Deployability**: Siap di-deploy pada URL publik HTTPS dilengkapi skema struktur [`database/schema.sql`](./database/schema.sql) dan data contoh realistis [`database/seed.sql`](./database/seed.sql).

### Kriteria Tambahan (Additional: A1–A3)
- **A1 · Offline-capability (Nilai Penuh)**:
  - Dilengkapi `manifest.webmanifest` (installable PWA) dan Service Worker (`public/sw.js`) untuk caching shell aplikasi serta respons GET API.
  - Catatan transaksi yang dibuat saat offline disimpan di **IndexedDB** (`pending_transactions`) lengkap dengan `client_id` unik, lalu disinkronkan otomatis secara idempoten ke `POST /api/sync/transactions` saat kembali online.
- **A2 · Accessibility-friendly**:
  - Mendukung pengoperasian penuh via keyboard (`Tab`, `Enter`, `Escape`), *Skip-to-content link*, landmark semantik, `<label htmlFor>` eksplisit, atribut `alt` pada foto struk, serta kontras warna tinggi.
- **A3 · Testability**:
  - Menyertakan koleksi Postman ([`postman/WalletHub_API.postman_collection.json`](./postman/WalletHub_API.postman_collection.json)) dan **26 automated tests** (`15` backend end-to-end API tests + `11` frontend component & IndexedDB tests). Detail hasil pengujian tersedia di [`docs/HASIL_PENGUJIAN.md`](./docs/HASIL_PENGUJIAN.md).

---

## Struktur Direktori Repository

```text
FP_5025251205_5025251201_WalletHub/
├── README.md                     # Dokumentasi utama, ERD, dan daftar endpoint
├── Laporan_Akhir_FP_5025251205_5025251201_WalletHub.pdf # PDF Laporan Akhir lengkap
├── .gitignore                    # Mengabaikan .env, node_modules, dist, uploads
├── start-dev.ps1                 # Launcher 1-perintah untuk menjalankan lokal
├── database/
│   ├── schema.sql                # Definisi tabel & relasi MySQL
│   └── seed.sql                  # Data contoh (akun demo, 3 dompet, kategori, transaksi)
├── backend/                      # REST API Backend (PHP 8 Native Modular + PDO)
│   ├── .env.example
│   ├── .htaccess
│   ├── index.php
│   ├── config/                   # Loader env & koneksi PDO MySQL
│   ├── core/                     # Request, Response, Router, Upload validator
│   ├── middleware/               # CorsMiddleware & AuthMiddleware (Bearer Token)
│   ├── models/                   # User, AuthToken, Wallet, Category, Transaction
│   ├── controllers/              # Auth, Wallet, Category, Transaction, Summary
│   ├── routes/api.php            # Definisi seluruh endpoint REST API
│   ├── uploads/receipts/         # Penyimpanan gambar struk transaksi
│   └── tests/ApiTest.php         # 15 automated end-to-end API tests
├── frontend/                     # Frontend SPA & PWA (React 18 + Vite + Tailwind CSS)
│   ├── .env.example
│   ├── vercel.json
│   ├── public/                   # manifest.webmanifest, sw.js, icons PWA
│   └── src/
│       ├── api/                  # Client HTTP modular (auth, wallets, categories, transactions, summary)
│       ├── components/           # TransactionForm, Modal, DonutChart, MonthlyBarChart, dll.
│       ├── context/              # AuthContext & ToastContext
│       ├── pages/                # Auth, Dashboard, Wallets, Transactions, Categories, Reports
│       ├── utils/                # Format Rupiah/tanggal & engine IndexedDB offlineDb.js
│       └── tests/                # 11 automated frontend tests (Vitest)
├── postman/
│   └── WalletHub_API.postman_collection.json
└── docs/
    ├── Laporan_Akhir_WalletHub.pdf # PDF Laporan Akhir lengkap
    ├── HASIL_PENGUJIAN.md        # Laporan pengujian fungsional, performa, & keamanan
    └── images/                   # Dokumentasi visual antarmuka & arsitektur
```

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ auth_tokens : "memiliki"
    users ||--o{ wallets : "memiliki"
    users ||--o{ categories : "memiliki"
    users ||--o{ transactions : "mencatat"
    wallets ||--o{ transactions : "memuat"
    categories ||--o{ transactions : "mengelompokkan"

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

## Dokumentasi Endpoint REST API

Format seluruh response JSON bersifat konsisten:
```json
{
  "success": true,
  "message": "Pesan status",
  "data": {}
}
```
Seluruh endpoint terproteksi wajib menyertakan header: `Authorization: Bearer <token>`.

### 1. System & Authentication
| Method | Endpoint | Auth | Body / Query | Deskripsi |
|---|---|:---:|---|---|
| `GET` | `/api/health` | Publik | — | Cek status operasional API |
| `POST` | `/api/auth/register` | Publik | `{ "name", "email", "password" }` | Registrasi pengguna baru & buat token |
| `POST` | `/api/auth/login` | Publik | `{ "email", "password" }` | Login pengguna & dapatkan Bearer token |
| `GET` | `/api/auth/me` | Bearer | — | Ambil profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Bearer | — | Cabut (revoke) Bearer token aktif |

### 2. Wallets (Dompet)
| Method | Endpoint | Auth | Body / Query | Deskripsi |
|---|---|:---:|---|---|
| `GET` | `/api/wallets` | Bearer | — | Ambil seluruh dompet milik pengguna |
| `POST` | `/api/wallets` | Bearer | `{ "name", "type", "balance", "currency" }` | Buat dompet baru (`cash`, `bank`, `e-wallet`) |
| `GET` | `/api/wallets/:id` | Bearer | — | Detail satu dompet milik pengguna |
| `PUT` / `PATCH` | `/api/wallets/:id` | Bearer | `{ "name"?, "type"?, "balance"?, "currency"? }` | Perbarui informasi / saldo dompet |
| `DELETE` | `/api/wallets/:id` | Bearer | — | Hapus dompet beserta transaksinya |

### 3. Categories (Kategori)
| Method | Endpoint | Auth | Body / Query | Deskripsi |
|---|---|:---:|---|---|
| `GET` | `/api/categories` | Bearer | `?type=income\|expense` *(opsional)* | Ambil daftar kategori milik pengguna |
| `POST` | `/api/categories` | Bearer | `{ "name", "type", "icon"?, "color"? }` | Tambah kategori pemasukan / pengeluaran |
| `GET` | `/api/categories/:id` | Bearer | — | Detail satu kategori |
| `PUT` / `PATCH` | `/api/categories/:id` | Bearer | `{ "name"?, "type"?, "icon"?, "color"? }` | Perbarui kategori |
| `DELETE` | `/api/categories/:id` | Bearer | — | Hapus kategori (`409` bila masih dipakai transaksi) |

### 4. Transactions, Media Struk, & Offline Sync
| Method | Endpoint | Auth | Body / Query | Deskripsi |
|---|---|:---:|---|---|
| `GET` | `/api/transactions` | Bearer | `?wallet_id=&category_id=&type=&start_date=&end_date=&search=&page=&limit=` | Daftar transaksi terpaginasi dengan filter lengkap |
| `POST` | `/api/transactions` | Bearer | JSON atau `multipart/form-data` (`wallet_id`, `category_id`, `type`, `amount`, `transaction_date`, `note`?, `receipt`?, `client_id`?) | Catat transaksi baru + update saldo dompet otomatis |
| `GET` | `/api/transactions/:id` | Bearer | — | Detail satu transaksi |
| `PUT` / `PATCH` | `/api/transactions/:id` | Bearer | JSON atau `POST` + `_method=PUT` (`multipart/form-data`) | Ubah transaksi + rekalkulasi saldo dompet atomik |
| `DELETE` | `/api/transactions/:id` | Bearer | — | Hapus transaksi + kembalikan saldo dompet & hapus file struk |
| `POST` | `/api/transactions/:id/receipt` | Bearer | `multipart/form-data` (field `receipt`) | Unggah atau ganti foto struk pada transaksi |
| `DELETE` | `/api/transactions/:id/receipt` | Bearer | — | Hapus lampiran foto struk dari transaksi |
| `POST` | `/api/sync/transactions` | Bearer | `{ "transactions": [ ... ] }` | Sinkronisasi batch transaksi offline dari IndexedDB (`client_id` idempoten) |

### 5. Summary Cards & Grafik
| Method | Endpoint | Auth | Query | Deskripsi |
|---|---|:---:|---|---|
| `GET` | `/api/summary` | Bearer | `?wallet_id=&start_date=&end_date=` | Kartu angka: `total_balance`, `wallet_count`, `total_income`, `total_expense`, `net_cashflow`, `income_count`, `expense_count` |
| `GET` | `/api/summary/by-category` | Bearer | `?type=expense\|income&wallet_id=&start_date=&end_date=` | Agregasi nominal & jumlah transaksi per kategori untuk grafik donat |
| `GET` | `/api/summary/by-month` | Bearer | `?year=&wallet_id=&start_date=&end_date=` | Agregasi pemasukan, pengeluaran, dan net cashflow per bulan (`YYYY-MM`) |

---

## Cara Instalasi & Menjalankan di Lokal

### Opsi Cepat (1 Perintah di Windows PowerShell + XAMPP)
```powershell
.\start-dev.ps1
```

### Opsi Manual
1. **Database MySQL**:
   ```powershell
   mysql -u root < database/schema.sql
   mysql -u root < database/seed.sql
   ```
2. **Backend PHP (`http://127.0.0.1:8000`)**:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   php -S 127.0.0.1:8000 index.php
   ```
3. **Frontend React (`http://127.0.0.1:5173`)**:
   ```powershell
   cd frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

### Akun Contoh (`seed.sql`)
- **Email**: `demo@fintracker.test` *(atau `saskara@student.its.ac.id`)*
- **Password**: `password123`

---

## Cara Menjalankan Automated Tests (Kriteria A3)

### 1. Backend End-to-End API Tests (15 Test Cases)
Pastikan server backend PHP dan MySQL aktif, lalu jalankan:
```powershell
php backend/tests/ApiTest.php http://127.0.0.1:8000
```

### 2. Frontend Component & IndexedDB Tests (11 Test Cases)
```powershell
cd frontend
npm test
```

Rincian lengkap skenario uji, metrik latensi endpoint, dan hasil evaluasi tersedia pada [`docs/HASIL_PENGUJIAN.md`](./docs/HASIL_PENGUJIAN.md).

---

## Panduan Deployment Production (HTTPS)

1. **Database & Backend PHP (`backend/`)**:
   - Deploy direktori `backend/` ke hosting PHP ber-HTTPS (Railway / cPanel / VPS Apache-Nginx).
   - Import `database/schema.sql` dan `database/seed.sql` pada database MySQL production.
   - Konfigurasikan variabel environment (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `APP_URL`, dan `CORS_ALLOWED_ORIGINS=https://<domain-frontend>`).
2. **Frontend React PWA (`frontend/`)**:
   - Hubungkan direktori `frontend/` ke **Vercel** atau **Netlify**.
   - Atur environment variable `VITE_API_BASE_URL=https://<domain-backend-api>` lalu jalankan build command `npm run build` (output: `dist`).
