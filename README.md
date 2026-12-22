<div align="center">

<img src="src/app/icon.svg" alt="MoneyMind Logo" width="72" height="72" />

# MoneyMind

Pencatat keuangan pribadi dengan multi-dompet bebas, analitik arus kas, anggaran bulanan, target tabungan, serta hutang & piutang yang tersinkronisasi antara HP Android dan browser desktop.

[![CI](https://github.com/GregoriusStvn/moneymind/actions/workflows/ci.yml/badge.svg)](https://github.com/GregoriusStvn/moneymind/actions/workflows/ci.yml)
[![Web App](https://img.shields.io/badge/Web_App-Live_on_Vercel-0F3D32?style=flat-square&logo=vercel&logoColor=white)](https://moneymind-ten-topaz.vercel.app)
[![Download APK](https://img.shields.io/badge/Android_APK-v1.0.0-0D6E55?style=flat-square&logo=android&logoColor=white)](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk)
[![Next.js](https://img.shields.io/badge/Next.js_16-App_Router-111827?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-15803D?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-57605B?style=flat-square)](LICENSE)

<br />

[**Download Android APK (v1.0.0)**](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) · [**Buka Web App**](https://moneymind-ten-topaz.vercel.app) · [**Semua Rilis**](https://github.com/GregoriusStvn/moneymind/releases/latest)

<br />

<img src="docs/assets/dashboard-preview.png" alt="Pratinjau Dashboard Desktop MoneyMind 1440x900" width="100%" />

<sub>Pratinjau dashboard desktop MoneyMind bergaya Nordic Pocket (1440x900) dengan data contoh.</sub>

</div>

---

## Download & Akses Cepat

| Platform | Tautan | Keterangan |
| :--- | :--- | :--- |
| **Android (APK)** | [**Unduh MoneyMind.apk (v1.0.0)**](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) | Trusted Web Activity (TWA) fullscreen tanpa address bar, sinkron otomatis dengan versi web |
| **Web / Desktop / iOS** | [**moneymind-ten-topaz.vercel.app**](https://moneymind-ten-topaz.vercel.app) | Bisa langsung diakses lewat browser atau di-install sebagai PWA |

> **Sinkronisasi Multi-Perangkat:** Login dengan email dan password yang sama di HP maupun laptop. Seluruh dompet, saldo, dan riwayat transaksi tersimpan aman di PostgreSQL (Supabase) dan tetap sinkron walau berganti perangkat.

### Cara Pasang APK di HP Android
1. Unduh [`MoneyMind.apk`](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) langsung di HP Android kamu.
2. Buka file `.apk` tersebut dan izinkan *Install from unknown sources / Sumber tidak dikenal* jika diminta Android.
3. Buka aplikasi **MoneyMind**, lalu masuk atau daftar akun baru.

---

## Fitur Utama

- **Multi-Dompet Bebas & Bagi Saldo:** Mulai dari kosong lalu buat dompet sesuai cara kamu membagi uang (misalnya *Cash*, *QRIS*, *GoPay*, *BCA*, *Dana Darurat*), lengkap dengan fitur bagi saldo sekaligus dan transfer antar dompet secara atomik.
- **Dashboard Analitik Modular:** Ringkasan total saldo, surplus arus kas 6 bulan terakhir, posisi hutang & piutang, porsi pengeluaran per kategori, progres anggaran & tabungan, serta filter mutasi cepat.
- **Transaksi & Kategori:** Catat pemasukan, pengeluaran, dan transfer, kelola kategori custom, serta pencarian & filter periode, dompet, maupun kategori.
- **Anggaran Bulanan (Budgeting):** Batasi pengeluaran per kategori setiap bulan dengan indikator progress bar dan status peringatan.
- **Target Tabungan (Savings Goals):** Pantau target tabungan beserta setoran yang bisa langsung memotong saldo dompet.
- **Hutang & Piutang:** Catat pinjaman, tagihan, jatuh tempo, dan cicilan pelunasan.
- **Laporan & Export:** Pratinjau dan unduh laporan ke **CSV** (anti formula-injection), **Excel (`.xlsx`)**, dan **PDF**.
- **Light Mode & Dark Mode:** Pengaturan tema 3 mode (*Sistem*, *Terang*, *Gelap*) berstandar aksesibilitas WCAG AA.

---

## Arsitektur, Keamanan & Kualitas Kode

- **Integritas Nominal (`BIGINT`):** Seluruh nominal Rupiah disimpan sebagai bilangan bulat `BIGINT` di PostgreSQL untuk menghindari bug pembulatan floating-point.
- **Isolasi Data Per Akun (Row Level Security):** Setiap tabel (`wallets`, `categories`, `transactions`, `budgets`, `savings_goals`, `debts`) menerapkan policy `auth.uid() = user_id` sehingga data pengguna terisolasi ketat di level database.
- **Atomic RPC Saldo:** Penambahan, pengeditan, penghapusan transaksi, setoran tabungan, dan pembayaran hutang/piutang dijalankan lewat PostgreSQL RPC dalam satu transaksi atomik agar saldo dompet tidak pernah selisih.
- **Observability & Error Resilience:** Server-side structured logging berbasis **Pino** dengan redaksi otomatis field sensitif, endpoint health check (`GET /api/health`), validasi ketat **Zod** pada seluruh Server Actions, serta React Error Boundaries.
- **Automated Testing & CI/CD:** Suite pengujian **Vitest + React Testing Library** dijalankan otomatis di GitHub Actions bersama `tsc --noEmit`, `eslint`, `next build`, dan `npm audit --omit=dev --audit-level=high`.
- **PWA + Android TWA:** Menggunakan Web App Manifest, Service Worker, dan Digital Asset Links (`public/.well-known/assetlinks.json`) agar aplikasi Android berjalan fullscreen dan otomatis mendapat pembaruan dari Vercel.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans (Nordic Pocket Design System)
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Email/Password Auth, Atomic RPCs)
- **Validation & Observability:** Zod, Pino, Next.js Error Boundaries, `/api/health`
- **Charts & Export:** Recharts, `write-excel-file`, `jspdf`, `jspdf-autotable`
- **Testing & CI/CD:** Vitest, React Testing Library, GitHub Actions, Dependabot, Docker
- **Mobile APK & Hosting:** PWA + Android TWA (PWABuilder), Vercel

---

## Struktur Proyek

```text
moneymind/
├── .github/
│   ├── workflows/ci.yml              # CI: typecheck, lint, test+coverage, build, audit
│   └── dependabot.yml                # Pembaruan dependency mingguan otomatis
├── docs/
│   ├── ARCHITECTURE.md               # Arsitektur sistem, alur data, & keamanan
│   ├── DEPLOY_AND_APK_GUIDE.md       # Panduan deploy Vercel & cetak APK
│   └── assets/dashboard-preview.png  # Screenshot pratinjau dashboard
├── public/
│   ├── .well-known/assetlinks.json   # Digital Asset Links untuk Android TWA
│   ├── icons/                        # Ikon PWA & maskable icon
│   └── sw.js                         # Service Worker & fallback offline
├── src/
│   ├── app/                          # Rute App Router, API health, error boundaries, & Server Actions
│   ├── components/                   # Komponen UI modular (< 350 LOC per file)
│   ├── lib/                          # Validasi Zod, logger Pino, metrik dashboard, export laporan, Supabase SSR
│   └── types/                        # Tipe TypeScript skema database
├── supabase/migrations/              # Skema PostgreSQL, RLS, trigger, & RPC
├── Dockerfile                        # Multi-stage production container (non-root)
├── vitest.config.ts                  # Konfigurasi test runner & V8 coverage
├── DESIGN.md                         # Spesifikasi sistem desain visual
├── CONTRIBUTING.md                   # Panduan kontribusi & standar kualitas
├── SECURITY.md                       # Kebijakan pelaporan kerentanan & ringkasan keamanan
├── CHANGELOG.md                      # Riwayat perubahan versi
└── LICENSE                           # Lisensi MIT
```

---

## Menjalankan di Lokal

1. Clone repositori dan install dependencies:
   ```bash
   git clone https://github.com/GregoriusStvn/moneymind.git
   cd moneymind
   npm ci
   ```
2. Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (atau `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
3. Jalankan SQL migrasi di **Supabase SQL Editor** secara berurutan:
   - [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql)
   - [`supabase/migrations/0002_empty_default_wallets.sql`](./supabase/migrations/0002_empty_default_wallets.sql)
   - [`supabase/migrations/0003_grant_authenticated_permissions.sql`](./supabase/migrations/0003_grant_authenticated_permissions.sql)
4. Jalankan server development:
   ```bash
   npm run dev
   ```

### Perintah Kualitas & Pengujian

```bash
npm run typecheck       # Pengecekan TypeScript strict
npm run lint            # ESLint (Next.js + TypeScript)
npm run test            # Jalankan seluruh unit & component test (Vitest)
npm run test:coverage   # Laporan coverage (terminal + coverage/lcov.info)
npm run build           # Build produksi Next.js
```

### Menjalankan dengan Docker

```bash
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
  -t moneymind .

docker run -p 3000:3000 --env-file .env.local moneymind
```

Endpoint health check tersedia di `http://localhost:3000/api/health`.

---

## Dokumentasi & Lisensi

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md): Penjelasan arsitektur aplikasi, database, dan observability.
- [`DESIGN.md`](./DESIGN.md): Spesifikasi sistem desain visual MoneyMind.
- [`docs/DEPLOY_AND_APK_GUIDE.md`](./docs/DEPLOY_AND_APK_GUIDE.md): Panduan deploy Vercel, konfigurasi Digital Asset Links, dan build APK Android.
- [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`SECURITY.md`](./SECURITY.md), dan [`CHANGELOG.md`](./CHANGELOG.md).
- Dirilis di bawah lisensi **MIT**. Lihat [`LICENSE`](./LICENSE) untuk detail lengkapnya.
