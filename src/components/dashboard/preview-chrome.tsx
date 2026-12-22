"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PERIOD_DATA,
  PREVIEW_NAV_LINKS,
  type PeriodKey,
  type PreviewViewMode,
} from "./preview-data";

interface PreviewHeaderProps {
  period: PeriodKey;
  periodLabel: string;
  resolvedTheme: "light" | "dark";
  feedbackNotice: string | null;
  onPeriodSwitch: (next: PeriodKey) => void;
  onToggleTheme: () => void;
  onOpenNewTransaction: () => void;
}

export function PreviewHeader({
  period,
  periodLabel,
  resolvedTheme,
  feedbackNotice,
  onPeriodSwitch,
  onToggleTheme,
  onOpenNewTransaction,
}: PreviewHeaderProps) {
  return (
    <>
      <header className="hidden lg:block shrink-0">
        <div className="mx-auto max-w-[1440px] px-7 pt-5">
          <div className="flex h-[60px] items-center justify-between gap-3 rounded-[18px] border border-border bg-surface px-5">
            <div className="flex items-center gap-2.5">
              <Link
                href="/preview"
                className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0F3D32] text-[#A7F3D0]"
                >
                  <Wallet className="h-4 w-4" />
                </span>
                <span className="text-[16px] font-bold tracking-tight text-foreground">
                  MoneyMind
                </span>
              </Link>
              <span
                title="Seluruh nominal Rupiah pada halaman pratinjau ini adalah data ilustratif."
                className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                Data contoh
              </span>
              {feedbackNotice && (
                <span
                  role="status"
                  className="inline-flex items-center rounded-full border border-income-border bg-income-bg px-2.5 py-0.5 text-[11px] font-medium text-income"
                >
                  {feedbackNotice}
                </span>
              )}
            </div>

            <nav
              aria-label="Navigasi pratinjau MoneyMind"
              className="flex items-center gap-1 rounded-xl border border-border/70 bg-background p-1"
            >
              {PREVIEW_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-[9px] px-3 text-[12px] transition-colors duration-150",
                    item.active
                      ? "border border-border bg-surface font-semibold text-brand shadow-2xs"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Pilih periode"
                className="inline-flex items-center rounded-[10px] border border-border bg-background p-0.5"
              >
                {(["mei-2026", "apr-2026"] as const).map((key) => {
                  const active = period === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onPeriodSwitch(key)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-[7px] px-2.5 py-1 text-[11.5px] transition-colors duration-150",
                        active
                          ? "bg-surface font-semibold text-foreground border border-border"
                          : "font-medium text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {PERIOD_DATA[key].label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  resolvedTheme === "dark" ? "Ubah ke tema terang" : "Ubah ke tema gelap"
                }
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-[10px] border border-border bg-background text-muted-foreground transition-colors duration-150 hover:bg-surface-subtle hover:text-foreground"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="inline-flex h-8.5 items-center gap-1 rounded-[10px] bg-brand hover:bg-brand-hover px-3.5 text-[12px] font-semibold text-brand-foreground transition-colors duration-150"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Catat Transaksi</span>
              </button>

              <Link
                href="/login"
                title="Masuk ke akun MoneyMind"
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#A7F3D0]/80 bg-[#D1FAE5] text-[11.5px] font-bold text-[#0F3D32] dark:border-[#323844] dark:bg-[#1D222A] dark:text-[#F4F5F7]"
              >
                GS
              </Link>
            </div>
          </div>
        </div>
      </header>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#0F3D32] text-[#A7F3D0]"
          >
            <Wallet className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[15px] font-bold tracking-tight text-foreground">
            MoneyMind
          </span>
          <span className="hidden min-[380px]:inline-flex shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            Data contoh
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPeriodSwitch(period === "mei-2026" ? "apr-2026" : "mei-2026")}
            className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground"
          >
            {periodLabel}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={resolvedTheme === "dark" ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#D1FAE5] text-[10px] font-bold text-[#0F3D32]">
            GS
          </span>
        </div>
      </header>
    </>
  );
}

export function PreviewBottomNav({
  onOpenNewTransaction,
}: {
  onOpenNewTransaction: () => void;
}) {
  return (
    <nav
      aria-label="Navigasi bawah pratinjau"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-safe pt-1.5 backdrop-blur-xs lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2">
        <Link
          href="/preview"
          aria-current="page"
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand"
        >
          <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </Link>
        <Link
          href="/transactions"
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
        >
          <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          <span>Mutasi</span>
        </Link>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenNewTransaction}
            aria-label="Catat transaksi contoh"
            className="flex h-11 w-11 -mt-1.5 items-center justify-center rounded-[14px] bg-brand text-brand-foreground shadow-sm"
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <Link
          href="/wallets"
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
        >
          <Wallet className="h-5 w-5" aria-hidden="true" />
          <span>Dompet</span>
        </Link>
        <Link
          href="/login"
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span>Masuk</span>
        </Link>
      </div>
    </nav>
  );
}

export function PreviewStateFallback({
  mode,
  onRecover,
  onStartTransaction,
}: {
  mode: Exclude<PreviewViewMode, "ready">;
  onRecover: () => void;
  onStartTransaction: () => void;
}) {
  if (mode === "loading") {
    return (
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-[292px] animate-pulse rounded-[22px] bg-[#0F3D32]/20 lg:col-span-5" />
        <div className="h-[292px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-7" />
        <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
        <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
        <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
      </div>
    );
  }

  if (mode === "error") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="max-w-md rounded-[22px] border border-expense-border bg-surface p-6 text-center">
          <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-expense-bg text-expense">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-base font-semibold text-foreground">
            Gagal memuat pratinjau ringkasan
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Simulasi gangguan koneksi data contoh. Klik coba lagi untuk memuat ulang.
          </p>
          <button
            type="button"
            onClick={onRecover}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-hover px-4 py-2 text-xs font-semibold text-brand-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang Data</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="max-w-lg rounded-[22px] border border-border bg-surface p-7 text-center">
        <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-subtle text-brand">
          <Wallet className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-base font-semibold text-foreground">
          Belum ada dompet bebas atau transaksi
        </h1>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Akun MoneyMind baru dimulai dari kosong agar kamu bebas membagi dompet sesuai kebutuhan.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onStartTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-hover px-4 py-2 text-xs font-semibold text-brand-foreground"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catat Transaksi</span>
          </button>
          <button
            type="button"
            onClick={onRecover}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-foreground"
          >
            Kembali ke Data Contoh
          </button>
        </div>
      </div>
    </div>
  );
}
