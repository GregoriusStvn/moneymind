import Link from "next/link";
import { Database, KeyRound, Rocket, Terminal } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeQuickToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SetupPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <BrandLogo />
        <ThemeQuickToggle />
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16 pt-4">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground-secondary">
            Konfigurasi Awal Diperlukan
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
            Hubungkan MoneyMind ke Supabase
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Aplikasi sudah siap dijalankan. Ikuti 3 langkah singkat berikut untuk mengaktifkan
            database cloud PostgreSQL dan sistem login pengguna.
          </p>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle">
                  <Database className="h-4 w-4 text-brand" />
                </div>
                <div>
                  <CardTitle>1. Buat Project Supabase & Jalankan Migrasi SQL</CardTitle>
                  <CardDescription>Region rekomendasi: Singapore (ap-southeast-1)</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-foreground-secondary">
              <p>
                Buat project gratis di{" "}
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-brand hover:underline"
                >
                  supabase.com/dashboard
                </a>
                , buka menu <strong>SQL Editor</strong>, lalu salin dan jalankan seluruh isi file{" "}
                <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs">
                  supabase/migrations/0001_initial_schema.sql
                </code>
                .
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle">
                  <KeyRound className="h-4 w-4 text-brand" />
                </div>
                <div>
                  <CardTitle>2. Isi Environment Variables</CardTitle>
                  <CardDescription>Di lokal (.env.local) atau Vercel Project Settings</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-foreground-secondary">
              <p>
                Buka <strong>Project Settings → API</strong> di Supabase, lalu salin ke file{" "}
                <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs">
                  .env.local
                </code>
                :
              </p>
              <pre className="overflow-x-auto rounded-xl border border-border bg-surface-subtle p-4 font-mono text-xs text-foreground">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
NEXT_PUBLIC_SITE_URL=http://localhost:3000`}
              </pre>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle">
                  <Rocket className="h-4 w-4 text-brand" />
                </div>
                <div>
                  <CardTitle>3. Restart Server & Mulai Mencatat</CardTitle>
                  <CardDescription>Setelah .env.local terisi, muat ulang halaman ini</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm text-foreground-secondary">
              <div className="inline-flex items-center gap-2 font-mono text-xs">
                <Terminal className="h-4 w-4 text-muted-foreground" />
                <span>npm run dev</span>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition-colors hover:bg-brand-hover"
              >
                Lanjut ke Halaman Login
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
