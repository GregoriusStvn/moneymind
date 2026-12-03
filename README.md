# MoneyMind

**MoneyMind** adalah aplikasi pencatat keuangan pribadi berbasis web modern (*mobile-first PWA*) yang dirancang untuk melacak pemasukan, pengeluaran, multi-dompet (Cash, Bank, QRIS/E-Wallet), anggaran bulanan, target tabungan, serta hutang & piutang secara tersinkronisasi di cloud.

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS v4 + Lucide Icons + IBM Plex Sans (Light & Dark Mode)
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + Email/Password Auth + Atomic RPCs)
- **Charts & Analytics:** Recharts
- **Export:** CSV (UTF-8 BOM), Excel (`xlsx`), PDF (`jspdf` + `jspdf-autotable`)
- **Mobile APK:** PWA + TWA (Trusted Web Activity via PWABuilder / Bubblewrap)
- **Hosting:** Vercel

## Fitur Utama

- **Autentikasi & Cloud Sync:** Login dengan Email & Password — riwayat transaksi tersimpan aman di PostgreSQL dengan isolasi akun (RLS), tidak hilang meski ganti HP.
- **Multi-Dompet & Transfer:** Preset otomatis dompet **Cash**, **Bank**, dan **QRIS**, tambah/edit/arsipkan dompet custom, serta transfer antar dompet secara atomik.
- **Transaksi & Kategori:** Catat pemasukan, pengeluaran, transfer, kelola kategori custom, pencarian & filter periode/dompet/kategori.
- **Dashboard Analitik:** Total saldo bersih, arus kas bulanan, grafik batang 6 bulan terakhir, dan donut chart pengeluaran per kategori.
- **Anggaran Bulanan (Budgeting):** Limit pengeluaran per kategori per bulan lengkap dengan progress bar & indikator peringatan (80% / over-budget).
- **Target Tabungan (Savings Goals):** Set target, tenggat waktu, dan catat setoran (opsional langsung memotong saldo dompet).
- **Hutang & Piutang:** Lacak pinjaman/tagihan, jatuh tempo, dan catat cicilan atau pelunasan.
- **Laporan & Export:** Pratinjau dan unduh laporan ke **CSV**, **Excel (`.xlsx`)**, dan **PDF**.
- **Light Mode & Dark Mode:** Pengaturan tema 3 mode (*Sistem*, *Terang*, *Gelap*) dengan desain profesional datar tanpa gradient berlebihan.

## Menjalankan di Lokal

1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Jalankan SQL migrasi `supabase/migrations/0001_initial_schema.sql` di **Supabase SQL Editor**.
4. Jalankan server development:
   ```bash
   npm run dev
   ```

## Deploy Vercel & Build APK Android

Lihat panduan lengkap langkah demi langkah di [`docs/DEPLOY_AND_APK_GUIDE.md`](./docs/DEPLOY_AND_APK_GUIDE.md).
