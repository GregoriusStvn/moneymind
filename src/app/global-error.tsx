"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-dvh items-center justify-center bg-[#f6f7f5] px-4 text-[#111827] antialiased">
        <div className="w-full max-w-md rounded-[22px] border border-[#e4e7e2] bg-white p-6 text-center">
          <h1 className="text-lg font-semibold">MoneyMind mengalami gangguan</h1>
          <p className="mt-1.5 text-sm text-[#57605b]">
            Terjadi kesalahan fatal pada aplikasi. Klik tombol di bawah untuk memulai ulang.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-[#57605b]">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-5 inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-[#0f3d32] px-5 text-sm font-semibold text-white"
          >
            Muat Ulang Aplikasi
          </button>
        </div>
      </body>
    </html>
  );
}
