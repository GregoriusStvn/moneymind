"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppWorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MoneyMind] Workspace render error", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="mx-auto my-10 max-w-lg rounded-[22px] border border-expense-border bg-surface p-6 text-center">
      <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-expense-bg text-expense">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="text-base font-semibold text-foreground">
        Gagal memuat halaman workspace
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Data keuangan kamu tetap aman di database. Silakan muat ulang bagian ini.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Referensi: {error.digest}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Button onClick={reset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Muat Ulang</span>
        </Button>
        <Link href="/">
          <Button variant="outline">Kembali ke Ringkasan</Button>
        </Link>
      </div>
    </div>
  );
}
