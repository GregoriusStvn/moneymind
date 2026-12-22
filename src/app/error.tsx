"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MoneyMind] Unhandled route error", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-md rounded-[22px] border border-border bg-surface p-6 text-center sm:p-7">
        <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-expense-bg text-expense">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          Terjadi gangguan tak terduga
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Halaman gagal dimuat dengan sempurna. Kamu bisa mencoba memuat ulang atau kembali ke
          beranda.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            Kode referensi: {error.digest}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </Button>
          <Link href="/">
            <Button variant="outline">Ke Ringkasan</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
