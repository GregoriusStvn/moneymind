import Link from "next/link";
import { WifiOff } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
      <BrandLogo size="lg" />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface text-muted-foreground">
        <WifiOff className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-xl font-semibold tracking-tight text-foreground">
        Kamu sedang offline
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Koneksi internet diperlukan untuk menyinkronkan saldo dan transaksi MoneyMind dengan
        cloud. Periksa koneksi lalu coba lagi.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand px-5 text-sm font-medium text-brand-foreground transition-colors hover:bg-brand-hover"
      >
        Muat Ulang
      </Link>
    </div>
  );
}
