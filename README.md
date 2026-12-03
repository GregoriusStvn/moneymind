# MoneyMind

**MoneyMind** adalah aplikasi pencatat keuangan pribadi berbasis web modern (mobile-first PWA) yang dirancang untuk membantu melacak pemasukan, pengeluaran, multi-dompet (Cash, Bank, QRIS/E-Wallet), anggaran bulanan, target tabungan, serta hutang & piutang secara tersinkronisasi antar perangkat.

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS + shadcn/ui + Lucide Icons
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + Email/Password Auth)
- **Charts & Analytics:** Recharts
- **Export:** CSV / Excel (`xlsx`) / PDF (`jspdf` + `jspdf-autotable`)
- **Mobile APK:** PWA + TWA (Trusted Web Activity via Bubblewrap / PWABuilder)
- **Hosting:** Vercel

## Fitur Utama

- **Autentikasi & Cloud Sync:** Login dengan Email & Password — riwayat transaksi tersimpan aman di cloud dan tidak hilang meski ganti perangkat.
- **Multi-Dompet:** Kelola dompet **Cash**, **Bank**, dan **QRIS / E-Wallet** (termasuk dompet custom) beserta fitur **Transfer antar dompet**.
- **Catat Transaksi:** Uang masuk, uang keluar, transfer, kategori custom, pencarian & filter lengkap.
- **Dashboard & Analitik:** Ringkasan total saldo, grafik arus kas bulanan, dan distribusi pengeluaran per kategori.
- **Budgeting:** Atur limit anggaran bulanan per kategori lengkap dengan progress bar & indikator peringatan.
- **Target Tabungan (Savings Goals):** Pantau target tabungan beserta riwayat setoran.
- **Hutang & Piutang:** Catat hutang dan piutang, jatuh tempo, cicilan, dan status pelunasan.
- **Export Laporan:** Unduh laporan keuangan dalam format CSV, Excel, maupun PDF.

## Status Proyek

🚧 Tahap perencanaan arsitektur & inisialisasi repositori.
