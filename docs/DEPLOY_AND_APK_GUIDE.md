# Panduan Deploy Vercel & Build File APK Android (TWA)

Ikuti langkah berikut agar **MoneyMind** online di Vercel dan siap dipasang sebagai file `.apk` native-like di HP Android.

---

## 1. Setup Database & Auth di Supabase

1. Login ke [supabase.com](https://supabase.com) dan klik **New Project**.
   - Name: `moneymind`
   - Region: **Singapore (`ap-southeast-1`)**
2. Setelah project aktif, buka **SQL Editor → New Query**.
3. Salin seluruh isi file `supabase/migrations/0001_initial_schema.sql` lalu klik **Run**.
4. (Opsional untuk development cepat) Di **Authentication → Providers → Email**, kamu bisa mematikan sementara *Confirm email* jika ingin user langsung bisa login tanpa verifikasi email.
5. Buka **Project Settings → API** dan catat:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public key` (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)

---

## 2. Deploy ke Vercel

1. Login ke [vercel.com](https://vercel.com) menggunakan akun GitHub `GregoriusStvn`.
2. Klik **Add New → Project** dan import repositori `GregoriusStvn/moneymind`.
3. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL Supabase kamu
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key Supabase kamu
   - `NEXT_PUBLIC_SITE_URL` = URL Vercel produksi kamu (mis. `https://moneymind.vercel.app`)
4. Klik **Deploy**.
5. Setelah live, buka Supabase **Authentication → URL Configuration**:
   - **Site URL**: `https://moneymind.vercel.app`
   - **Redirect URLs**: tambahkan `https://moneymind.vercel.app/auth/callback`

---

## 3. Ubah Jadi File APK Android (PWA + TWA)

### Cara Tercepat — PWABuilder (Tanpa Install Android Studio)
1. Buka [pwabuilder.com](https://www.pwabuilder.com).
2. Masukkan URL Vercel kamu (`https://moneymind.vercel.app`) lalu klik **Start**.
3. Pilih **Package for Stores → Android → Generate Package**.
   - Package ID: `com.gregoriusstvn.moneymind`
   - App Name: `MoneyMind`
   - Signing Key: pilih *New* (simpan file keystore & password dengan aman, jangan di-commit ke GitHub).
4. Unduh file zip hasil build — di dalamnya sudah ada file `.apk` siap install dan file `assetlinks.json`.
5. Salin nilai `sha256_cert_fingerprints` dari hasil PWABuilder ke `public/.well-known/assetlinks.json`, lalu commit & push ke GitHub agar Vercel otomatis re-deploy.
6. Setelah `https://moneymind.vercel.app/.well-known/assetlinks.json` aktif, install APK di HP Android kamu — aplikasi akan berjalan **fullscreen tanpa address bar Chrome**, dan setiap kali kamu push update ke GitHub/Vercel, aplikasi di HP otomatis ikut ter-update!

### Alternatif CLI — Bubblewrap
```bash
npx @bubblewrap/cli init --manifest https://moneymind.vercel.app/manifest.webmanifest
npx @bubblewrap/cli build
```
