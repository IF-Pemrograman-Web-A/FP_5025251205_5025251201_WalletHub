# WalletHub — T3 Financial Tracker (Frontend React + PWA + Tailwind)

Aplikasi web frontend untuk **Final Project EF234301 Pemrograman Web A (ITS)** topik **T3 · Financial Tracker**, terhubung dengan backend PHP Native Modular + MySQL (`../fin-tracker-api`).

---

## Pemenuhan Kriteria Final Project

### Kriteria Wajib (R1–R7)
- **R1 · Implement CRUD**: CRUD penuh untuk **Dompet** (`cash`, `bank`, `e-wallet`), **Kategori** (`income`, `expense`), dan **Transaksi** (pemasukan/pengeluaran + penyesuaian saldo otomatis) melalui REST API + MySQL.
- **R2 · Modular**: Kode dipisah rapi ke dalam `src/api/` (`client.js`, `auth.js`, `wallets.js`, `categories.js`, `transactions.js`, `summary.js`), `src/context/`, `src/components/`, `src/pages/`, dan `src/utils/`. File `.env` diabaikan pada `.gitignore`.
- **R3 · Responsive**: Sidebar gelap (`#0b1120`) pada desktop berubah otomatis menjadi **Top App Bar + Bottom Navigation + Floating Action Button (`+`)** pada layar HP/tablet.
- **R4 · Media Support**: Unggah, pratinjau, ganti, dan hapus **Foto Struk** transaksi dengan validasi format (`JPG`, `PNG`, `WEBP`) serta ukuran maksimal `2 MB` di sisi klien maupun server.
- **R5 · Framework-based**: **React 18 + Vite + Tailwind CSS**, dipasangkan dengan backend **PHP 8 + MySQL**.
- **R6 · Interactivity**: Single-Page Application tanpa reload halaman, indikator loading, toast notifikasi status, dialog konfirmasi sebelum hapus, serta kalkulasi proyeksi saldo dompet secara langsung pada form transaksi.
- **R7 · Deployability**: Siap di-build (`npm run build`) dan di-deploy ke **Vercel / Netlify / Cloudflare Pages** (HTTPS) dengan `VITE_API_BASE_URL` mengarah ke URL HTTPS backend PHP.

### Kriteria Tambahan (A1–A3)
- **A1 · Offline-capability (Nilai Penuh)**:
  - Dilengkapi `public/manifest.webmanifest` (installable PWA) dan `public/sw.js` (Service Worker caching aset statis & respons GET API).
  - **Sinkronisasi IndexedDB (`src/utils/offlineDb.js`)**: Saat offline, catatan transaksi baru disimpan di IndexedDB (`pending_transactions`) dengan `client_id` unik dan label *"Antrean Offline"*, lalu otomatis disinkronkan ke `POST /api/sync/transactions` begitu koneksi kembali online.
- **A2 · Accessibility-friendly**:
  - Skip-to-content link, landmark semantik (`aside`, `nav`, `main`, `header`), navigasi penuh via keyboard (`Tab`, `Enter`, `Escape` pada dialog), `<label htmlFor>` eksplisit pada semua input, `aria-label` pada tombol ikon, atribut `alt` pada foto struk, `aria-live="polite"` pada notifikasi, dan kontras warna tinggi.
- **A3 · Testability**:
  - **11 automated frontend tests** (`npm test` dengan Vitest + React Testing Library + `fake-indexeddb`) melengkapi **15 automated backend API tests** (`tests/ApiTest.php`) dan koleksi Postman.

---

## Cara Menjalankan Lokal

### 1. Jalankan Backend API (`fin-tracker-api`)
Pastikan MySQL XAMPP menyala dan `schema.sql` + `seed.sql` sudah di-import:
```powershell
cd "c:\PWEB A\fin-tracker-api"
C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
C:\xampp\php\php.exe -S 127.0.0.1:8000 index.php
```

### 2. Jalankan Frontend React (`fin-tracker-web`)
```powershell
cd "c:\PWEB A\fin-tracker-web"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install
npm run dev
```
Buka `http://127.0.0.1:5173` dan login menggunakan akun contoh:
- **Email**: `demo@fintracker.test` *(atau `saskara@student.its.ac.id`)*
- **Password**: `password123`

*(Atau jalankan keduanya sekaligus dari root `c:\PWEB A` dengan `.\start-wallethub.ps1`).*

---

## Cara Menjalankan Automated Tests & Build Production

```powershell
# Jalankan 11 automated tests frontend (Vitest)
cd "c:\PWEB A\fin-tracker-web"
npm test

# Build bundle production siap deploy
npm run build
```

---

## Rencana & Panduan Deployment HTTPS (Kriteria R7)

1. **Backend PHP + MySQL (`fin-tracker-api`)**:
   - Deploy ke layanan hosting PHP ber-HTTPS (misal **Railway**, **cPanel Shared Hosting**, atau **VPS + Nginx/Apache + Let's Encrypt**).
   - Import `database/schema.sql` dan `database/seed.sql` ke database MySQL production.
   - Buat file `.env` di server berdasarkan `.env.example` dan isi `CORS_ALLOWED_ORIGINS=https://<domain-frontend-kamu>.vercel.app`.
2. **Frontend React PWA (`fin-tracker-web`)**:
   - Deploy folder `fin-tracker-web` ke **Vercel** atau **Netlify** (otomatis HTTPS).
   - Set environment variable `VITE_API_BASE_URL=https://<domain-api-kamu>` pada dashboard Vercel/Netlify.
