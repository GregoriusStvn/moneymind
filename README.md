<div align="center">

<img src="src/app/icon.svg" alt="MoneyMind Logo" width="72" height="72" />

# MoneyMind

Pencatat keuangan pribadi dengan multi-dompet bebas, analitik arus kas, anggaran bulanan, target tabungan, serta hutang & piutang yang tersinkronisasi antara HP Android dan browser desktop.

[![Web App](https://img.shields.io/badge/Web_App-Live_on_Vercel-09090B?style=flat-square&logo=vercel&logoColor=white)](https://moneymind-ten-topaz.vercel.app)
[![Download APK](https://img.shields.io/badge/Android_APK-v1.0.0-2563EB?style=flat-square&logo=android&logoColor=white)](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-18181B?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-15803D?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)

<br />

[**Download Android APK (v1.0.0)**](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) · [**Buka Web App**](https://moneymind-ten-topaz.vercel.app) · [**Semua Rilis**](https://github.com/GregoriusStvn/moneymind/releases/latest)

</div>

---

## Download & Akses Cepat

| Platform | Tautan | Keterangan |
| :--- | :--- | :--- |
| **Android (APK)** | [**Unduh MoneyMind.apk (v1.0.0)**](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) | Trusted Web Activity (TWA) fullscreen tanpa address bar, sinkron otomatis dengan versi web |
| **Web / Desktop / iOS** | [**moneymind-ten-topaz.vercel.app**](https://moneymind-ten-topaz.vercel.app) | Bisa langsung diakses lewat browser atau di-install sebagai PWA |

> **Sinkronisasi Multi-Perangkat:** Login dengan email dan password yang sama di HP maupun laptop. Seluruh dompet, saldo, dan riwayat transaksi tersimpan aman di PostgreSQL (Supabase) dan selalu sinkron walau ganti perangkat.

### Cara Pasang APK di HP Android
1. Unduh [`MoneyMind.apk`](https://github.com/GregoriusStvn/moneymind/releases/latest/download/MoneyMind.apk) langsung di HP Android kamu.
2. Buka file `.apk` tersebut dan izinkan *Install from unknown sources / Sumber tidak dikenal* jika diminta Android.
3. Buka aplikasi **MoneyMind**, lalu masuk atau daftar akun baru.

---

## Fitur Utama

- **Multi-Dompet Bebas & Bagi Saldo:** Mulai dari kosong lalu buat dompet sesuai cara kamu membagi uang (misalnya *Cash*, *QRIS*, *GoPay*, *BCA*, *Dana Darurat*), lengkap dengan fitur bagi saldo sekaligus dan transfer antar dompet secara atomik.
- **Dashboard Analitik Modular:** Ringkasan total saldo, surplus arus kas 6 bulan terakhir, posisi hutang & piutang, porsi pengeluaran per kategori, progres anggaran & tabungan, serta filter mutasi cepat.
- **Transaksi & Kategori:** Catat pemasukan, pengeluaran, dan transfer, kelola kategori custom, serta pencarian & filter periode/dompet/kategori.
- **Anggaran Bulanan (Budgeting):** Batasi pengeluaran per kategori setiap bulan dengan indikator progress bar dan status peringatan.
- **Target Tabungan (Savings Goals):** Pantau target tabungan beserta setoran yang bisa langsung memotong saldo dompet.
- **Hutang & Piutang:** Catat pinjaman, tagihan, jatuh tempo, dan cicilan pelunasan.
- **Laporan & Export:** Pratinjau dan unduh laporan ke **CSV**, **Excel (`.xlsx`)**, dan **PDF**.
- **Light Mode & Dark Mode:** Pengaturan tema 3 mode (*Sistem*, *Terang*, *Gelap*) berstandar aksesibilitas WCAG AA.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, IBM Plex Sans
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Email/Password Auth, Atomic RPCs)
- **Charts & Export:** Recharts, `xlsx`, `jspdf`, `jspdf-autotable`
- **Mobile APK & Hosting:** PWA + Android TWA (PWABuilder), Vercel

---

## Menjalankan di Lokal

1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (atau `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
3. Jalankan SQL migrasi di **Supabase SQL Editor** secara berurutan:
   - [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql)
   - [`supabase/migrations/0002_empty_default_wallets.sql`](./supabase/migrations/0002_empty_default_wallets.sql)
4. Jalankan server development:
   ```bash
   npm run dev
   ```

## Dokumentasi Terkait

- [`DESIGN.md`](./DESIGN.md): Arah sistem desain visual MoneyMind.
- [`docs/DEPLOY_AND_APK_GUIDE.md`](./docs/DEPLOY_AND_APK_GUIDE.md): Panduan deploy Vercel, konfigurasi Digital Asset Links, dan build APK Android.
