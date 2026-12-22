"use client";

import React from "react";
import Link from "next/link";
import { Plus, Wallet as WalletIcon } from "lucide-react";
import type { DashboardWalletTile } from "@/lib/dashboard/metrics";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface WalletGridCardProps {
  titleId: string;
  subtitle: string;
  tiles: DashboardWalletTile[];
  totalWalletCount: number;
  selectedWalletId: string | null;
  onSelectWallet: (walletId: string | null) => void;
  compact?: boolean;
}

export function WalletGridCard({
  titleId,
  subtitle,
  tiles,
  totalWalletCount,
  selectedWalletId,
  onSelectWallet,
  compact = false,
}: WalletGridCardProps) {
  return (
    <section
      aria-labelledby={titleId}
      className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id={titleId} className="text-[16px] font-semibold tracking-tight text-foreground">
            Dompet bebas kamu
          </h2>
          <p className="text-[12px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {totalWalletCount > tiles.length && (
            <Link href="/wallets" className="text-[12px] font-semibold text-brand hover:underline">
              Lihat semua ({totalWalletCount})
            </Link>
          )}
          <Link
            href="/wallets"
            className="inline-flex items-center gap-1 rounded-[10px] border border-border bg-surface-subtle hover:bg-surface-hover px-3 py-1.5 text-[12px] font-semibold text-brand transition-colors duration-150"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Dompet</span>
          </Link>
        </div>
      </div>

      {tiles.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/70 px-5 py-8 text-center">
          <div className="mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand">
            <WalletIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-[14px] font-semibold text-foreground">
            Akun baru mulai dari dompet kosong
          </p>
          <p className="mt-1 max-w-md text-[12.5px] text-muted-foreground">
            Buat dompet pertamamu (misalnya Cash, QRIS GoPay, Bank BCA, atau Dana Darurat) dan
            tentukan saldo awalnya.
          </p>
          <Link
            href="/wallets"
            className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-hover px-4 py-2 text-[12.5px] font-semibold text-brand-foreground transition-colors duration-150"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Dompet Pertama</span>
          </Link>
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          {tiles.map((tile) => {
            const active = selectedWalletId === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onSelectWallet(active ? null : tile.id)}
                aria-pressed={active}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border text-left transition-colors duration-150",
                  compact ? "gap-2 p-3" : "gap-2.5 p-3.5",
                  active
                    ? "border-brand bg-brand-subtle"
                    : "border-border bg-background/80 hover:bg-surface-subtle"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      style={{ backgroundColor: tile.accent }}
                      className={cn(
                        "inline-flex shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold text-white",
                        compact ? "h-[30px] w-[30px]" : "h-8 w-8"
                      )}
                    >
                      {tile.abbr}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {tile.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {tile.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground-secondary">
                    {tile.sharePct}%
                  </span>
                </div>

                <p
                  className={cn(
                    "text-[17px] font-semibold tabular-nums tracking-tight",
                    tile.balance < 0 ? "text-expense" : "text-foreground"
                  )}
                >
                  {formatCurrency(tile.balance)}
                </p>

                <div className="h-[5px] w-full overflow-hidden rounded-full bg-border">
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(tile.sharePct, tile.balance > 0 ? 4 : 0))}%`,
                      backgroundColor: tile.accent,
                    }}
                    className="h-full rounded-full transition-all duration-150"
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
