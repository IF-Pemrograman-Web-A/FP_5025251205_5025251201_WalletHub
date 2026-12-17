# Laporan Hasil Pengujian — WalletHub (T3 · Financial Tracker)

**Mata Kuliah:** EF234301 Pemrograman Web A — Departemen Teknik Informatika ITS  
**Kelompok:**
- **Fadlie Akbar Indrianto** (`5025251201`)
- **I Made Saskara Bawa** (`5025251205`)

Dokumen ini merangkum hasil pengujian **fungsional**, **performa**, **keamanan & isolasi data**, **validasi media**, **offline-capability (PWA + IndexedDB)**, serta **aksesibilitas** pada aplikasi **WalletHub**.

---

## 1. Ringkasan Eksekusi Automated Tests (Kriteria A3)

Aplikasi dilengkapi **26 automated tests** (melampaui syarat minimal ≥ 10 automated tests) yang terbagi pada sisi Backend REST API dan Frontend React PWA:

| Suite Pengujian | Lokasi File | Jumlah Test | Hasil | Durasi Eksekusi |
|---|---|---:|---|---:|
| **Backend End-to-End API Tests** | `backend/tests/ApiTest.php` | 15 | **15 PASS / 0 FAIL** | `1.117 ms` |
| **Frontend Component & IndexedDB Tests** | `frontend/src/tests/wallethub.test.jsx` | 11 | **11 PASS / 0 FAIL** | `167 ms` (runner `2,75 s`) |
| **Total** | — | **26** | **26 PASS (100%)** | **`< 4 detik`** |

---

## 2. Pengujian Fungsional Backend REST API (15 Test Cases)

Dijalankan menggunakan PHP 8.2.12 CLI + cURL terhadap server REST API dan database MariaDB/MySQL 10.4.32:

| ID | Skenario Uji | Endpoint & Method | Ekspektasi | Hasil Aktual | Status |
|---|---|---|---|---|---|
| **API-01** | Health check sistem | `GET /api/health` | HTTP `200`, `status: "healthy"` | HTTP `200`, JSON valid | PASS |
| **API-02** | Proteksi endpoint tanpa token | `GET /api/wallets` | HTTP `401 Unauthorized` | HTTP `401`, akses ditolak | PASS |
| **API-03** | Registrasi pengguna baru | `POST /api/auth/register` | HTTP `201`, akun dibuat + Bearer token dikembalikan | HTTP `201`, token SHA-256 tersimpan | PASS |
| **API-04** | Tolak registrasi email duplikat | `POST /api/auth/register` | HTTP `409 Conflict` | HTTP `409`, pesan error jelas | PASS |
| **API-05** | Login & verifikasi profil aktif | `POST /api/auth/login`, `GET /api/auth/me` | HTTP `200`, profil sesuai email user | HTTP `200`, profil terverifikasi | PASS |
| **API-06** | CRUD Dompet (buat, baca, ubah) | `POST`, `GET`, `PUT /api/wallets` | HTTP `201`/`200`, saldo awal & perubahan nama tersimpan | Saldo `Rp 1.000.000` & update nama akurat | PASS |
| **API-07** | CRUD Kategori & filter tipe | `POST`, `GET /api/categories?type=expense` | HTTP `201`/`200`, filter tipe mengembalikan kategori sesuai | Kategori `income` & `expense` terfilter akurat | PASS |
| **API-08** | Catat transaksi & update saldo otomatis | `POST /api/transactions` | Saldo awal `1.000.000 + 500.000 - 150.000 = 1.350.000` | Saldo dompet otomatis menjadi `1.350.000` | PASS |
| **API-09** | Ubah nominal transaksi & rekalkulasi saldo | `PUT /api/transactions/:id` | Pengeluaran `150.000 -> 200.000`, saldo jadi `1.300.000` | Saldo dompet terkoreksi atomik ke `1.300.000` | PASS |
| **API-10** | Filter transaksi per dompet & tanggal | `GET /api/transactions?wallet_id=&start_date=&end_date=` | Hanya transaksi dalam rentang tanggal yang muncul | Mengembalikan tepat 1 transaksi sesuai rentang | PASS |
| **API-11** | Kartu ringkasan & grafik kategori/bulan | `GET /api/summary`, `/by-category`, `/by-month` | Total saldo, pemasukan, pengeluaran, & agregasi grafik akurat | Seluruh angka `SUM` & `GROUP BY` presisi | PASS |
| **API-12** | Validasi & unggah foto struk (Media R4) | `POST /api/transactions/:id/receipt` | Tolak `.txt` (`422`), terima `.png` valid (`200`) | `.txt` ditolak `422`, `.png` tersimpan & URL aktif | PASS |
| **API-13** | Isolasi data antar akun pengguna | `GET /api/wallets/:id`, `/api/transactions/:id` | User B tidak bisa melihat data User A (`404`) | HTTP `404` pada seluruh resource milik User A | PASS |
| **API-14** | Sinkronisasi batch offline idempoten | `POST /api/sync/transactions` | Request ke-1 `synced: 1`, request ke-2 `skipped: 1` | Tidak terjadi duplikasi transaksi/pemotongan saldo ganda | PASS |
| **API-15** | Hapus transaksi (rollback saldo) & Logout | `DELETE /api/transactions/:id`, `POST /api/auth/logout` | Saldo kembali ke `1.450.000`, token lama dicabut (`401`) | Saldo pulih akurat & token pasca-logout ditolak `401` | PASS |

---

## 3. Pengujian Fungsional Frontend React & IndexedDB (11 Test Cases)

Dijalankan menggunakan **Vitest 1.6 + React Testing Library + JSDOM + Fake-IndexedDB**:

| ID | Komponen / Modul | Skenario Uji | Hasil Aktual | Status |
|---|---|---|---|---|
| **FE-01** | `utils/format.js` | Format Rupiah standar (`Rp 12.450.000`) & ringkas (`Rp 3,24 jt`, `Rp 35rb`) | Output sesuai format `id-ID` | PASS |
| **FE-02** | `utils/format.js` | Format tanggal (`08 Des 2026`) & bulan Indonesia (`Desember 2026`) | Output sesuai kalender Indonesia | PASS |
| **FE-03** | `utils/format.js` | Ekstraksi inisial avatar pengguna (`Saskara` -> `SA`, `Budi Santoso` -> `BS`) | Inisial 2 huruf akurat | PASS |
| **FE-04** | `utils/format.js` | Validasi file struk gambar valid (`JPG` 184 KB <= 2 MB) | `valid: true`, metadata ukuran & format terbaca | PASS |
| **FE-05** | `utils/format.js` | Penolakan file berbahaya (`.exe`) & file gambar `> 2 MB` (`3 MB`) | `valid: false` dengan pesan error deskriptif | PASS |
| **FE-06** | `utils/offlineDb.js` | Antrean transaksi offline IndexedDB: simpan, isolasi per `user_id`, & hapus setelah sync | `pending_transactions` tersimpan & bersih pasca-sync | PASS |
| **FE-07** | `utils/offlineDb.js` | Penyimpanan & pemulihan snapshot cache dashboard offline di IndexedDB | Snapshot dompet pulih utuh saat offline | PASS |
| **FE-08** | `DonutChart.jsx` | Render persentase kategori (`75%`, `25%`), total tengah, & `aria-label` SVG | Grafik SVG & label aksesibilitas ter-render akurat | PASS |
| **FE-09** | `TransactionRow.jsx` | Tampilan tombol `Foto Struk` serta event klik pratinjau & edit transaksi | Callback `onViewReceipt` & `onEdit` terpanggil tepat | PASS |
| **FE-10** | `TransactionForm.jsx` | Filter kategori sesuai tipe, pratinjau proyeksi saldo otomatis (`Rp 1.765.000`), & submit payload | Proyeksi saldo live akurat & payload terkirim lengkap | PASS |
| **FE-11** | `TransactionForm.jsx` | Validasi penolakan submit saat nominal kosong / `<= 0` | Pesan validasi muncul & submit dibatalkan | PASS |

---

## 4. Pengujian Performa (API Latency & Frontend Build Metrics)

### A. Latensi Endpoint REST API
Pengukuran dilakukan sebanyak **10 request berurutan per endpoint** menggunakan koneksi MySQL terindeks (`idx_transactions_user_date`, `idx_wallets_user_id`, `idx_categories_user_id`):

| Endpoint | Min Latency | Avg Latency | Max Latency | Evaluasi |
|---|---:|---:|---:|---|
| `GET /api/health` | `4,55 ms` | `6,23 ms` | `13,62 ms` | Sangat Cepat (`< 15 ms`) |
| `GET /api/wallets` | `6,02 ms` | `16,67 ms` | `32,11 ms` | Sangat Cepat (`< 50 ms`) |
| `GET /api/categories` | `6,14 ms` | `26,94 ms` | `32,10 ms` | Sangat Cepat (`< 50 ms`) |
| `GET /api/transactions` *(filter tanggal)* | `7,70 ms` | `15,39 ms` | `31,96 ms` | Sangat Cepat (`< 50 ms`) |
| `GET /api/summary` *(agregasi kartu angka)* | `6,14 ms` | `20,51 ms` | `32,20 ms` | Sangat Cepat (`< 50 ms`) |
| `GET /api/summary/by-category` *(JOIN + GROUP BY)* | `6,62 ms` | `22,80 ms` | `31,69 ms` | Sangat Cepat (`< 50 ms`) |
| `GET /api/summary/by-month` *(agregasi bulanan)* | `6,37 ms` | `21,92 ms` | `32,89 ms` | Sangat Cepat (`< 50 ms`) |

### B. Ukuran Bundle Production Frontend (Vite 5.4.21)
Hasil kompilasi `npm run build` (`✓ built in 3.52s`, 1.602 modul):

| Berkas Output | Ukuran Mentah | Ukuran Gzip | Catatan Optimasi |
|---|---:|---:|---|
| `dist/index.html` | `0,94 kB` | `0,52 kB` | Entry HTML ringan + manifest PWA |
| `dist/assets/index.css` | `36,07 kB` | `6,58 kB` | Tailwind CSS purged otomatis |
| `dist/assets/index.js` | `259,30 kB` | `72,34 kB` | Grafik SVG native tanpa library chart berat |
| **Total Payload Awal** | **`296,31 kB`** | **`79,44 kB`** | **Sangat ringan (`< 80 kB` gzipped)** |

---

## 5. Pengujian Aspek Keamanan, Media, Offline PWA, & Aksesibilitas

1. **Keamanan & Isolasi Data**:
   - Seluruh query menggunakan **PDO Prepared Statements** (`ATTR_EMULATE_PREPARES => false`) sehingga aman dari SQL Injection.
   - Password di-hash menggunakan `PASSWORD_BCRYPT`, sedangkan Bearer token disimpan di database dalam bentuk hash `SHA-256` dengan masa berlaku (`expires_at`) dan dapat dicabut seketika saat `logout`.
   - Setiap operasi baca/ubah/hapus memverifikasi kepemilikan `WHERE id = ? AND user_id = ?`.
   - File `.env` dikecualikan melalui `.gitignore` pada root, `backend/`, dan `frontend/`.
2. **Validasi Media Upload (Kriteria R4)**:
   - Validasi berlapis di frontend (`File.type` & `File.size <= 2 MB`) dan di backend menggunakan inspeksi konten biner `finfo(FILEINFO_MIME_TYPE)` + `getimagesize()` + penamaan file acak kriptografis (`random_bytes`).
3. **Offline-Capability & Sinkronisasi IndexedDB (Kriteria A1)**:
   - Service Worker (`public/sw.js`) menyimpan cache shell aplikasi dan respons GET terakhir sehingga dashboard tetap terbuka saat offline.
   - Transaksi yang dibuat saat offline disimpan di object store `pending_transactions` pada **IndexedDB** dengan `client_id` unik, diberi penanda *"Antrean Offline"*, dan tersinkronisasi otomatis tanpa duplikasi saat kembali online.
4. **Responsivitas & Aksesibilitas (Kriteria R3 & A2)**:
   - Tata letak beradaptasi penuh pada viewport Mobile (`360px–640px`, Bottom Navigation + tombol cepat `+`), Tablet (`768px`), dan Desktop (`1280px+`, Sidebar tetap).
   - Dilengkapi *Skip to Main Content*, landmark semantik, label eksplisit pada setiap kontrol form, penutupan dialog dengan tombol `Escape`, atribut `alt` deskriptif pada gambar struk, serta `aria-live="polite"` pada notifikasi status.
