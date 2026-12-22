"use client";

import React from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface HeroBalanceCardProps {
  titleId: string;
  balanceAsHeading?: boolean;
  totalBalance: number;
  walletCount: number;
  pillText: string;
  surplusSummaryText: string;
  periodLabel: string;
  incomeTotal: number;
  expenseTotal: number;
  onTransferClick: () => void;
  compact?: boolean;
}

export function HeroBalanceCard({
  titleId,
  balanceAsHeading = false,
  totalBalance,
  walletCount,
  pillText,
  surplusSummaryText,
  periodLabel,
  incomeTotal,
  expenseTotal,
  onTransferClick,
  compact = false,
}: HeroBalanceCardProps) {
  const BalanceTag = balanceAsHeading ? "h1" : "p";
  const TitleTag = balanceAsHeading ? "span" : "h2";

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "lg:col-span-5 min-w-0 flex flex-col justify-between rounded-[22px] border border-[var(--hero-border)] bg-[var(--hero-bg)] text-white",
        compact ? "gap-3 p-4 sm:p-5 xl:p-[22px]" : "gap-4 p-4 sm:p-6"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TitleTag id={titleId} className="text-[13px] font-medium text-[var(--hero-sage)]">
          Total saldo aktif
        </TitleTag>
        <span className="inline-flex items-center rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--hero-muted)]">
          {walletCount} dompet bebas · Sync Cloud
        </span>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <BalanceTag className="text-[30px] leading-9 font-semibold tracking-[-0.03em] tabular-nums text-white sm:text-[36px] sm:leading-10">
            {formatCurrency(totalBalance)}
          </BalanceTag>
          <span className="inline-flex items-center rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hero-sage)]">
            {pillText}
          </span>
        </div>
        <p className={cn("text-[12px] text-[var(--hero-muted)] tabular-nums", compact ? "mt-1" : "mt-1.5")}>
          {surplusSummaryText}
        </p>
      </div>

      <div className={compact ? "space-y-2" : "space-y-2.5"}>
        <div className="grid grid-cols-2 gap-2">
          <div
            className={cn(
              "min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3",
              !compact && "sm:py-2.5"
            )}
          >
            <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
              Pemasukan {periodLabel}
            </p>
            <p className="mt-0.5 truncate text-[13.5px] font-semibold tabular-nums text-[var(--hero-sage)] sm:text-[15px]">
              +{formatCurrency(incomeTotal)}
            </p>
          </div>
          <div
            className={cn(
              "min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3",
              !compact && "sm:py-2.5"
            )}
          >
            <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
              Pengeluaran {periodLabel}
            </p>
            <p className="mt-0.5 truncate text-[13.5px] font-semibold tabular-nums text-[#FCA5A5] sm:text-[15px]">
              -{formatCurrency(expenseTotal)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:grid sm:grid-cols-3">
          <button
            type="button"
            onClick={onTransferClick}
            className={cn(
              "inline-flex flex-1 min-w-[112px] sm:min-w-0 items-center justify-center bg-[#A7F3D0] hover:bg-[#86EFAC] text-[11.5px] sm:text-[12px] font-semibold text-[#0F3D32] transition-colors duration-150",
              compact ? "h-9 rounded-[10px] px-2" : "min-h-[40px] rounded-[11px] px-2.5"
            )}
          >
            Transfer Dompet
          </button>
          <Link
            href="/wallets"
            className={cn(
              "inline-flex flex-1 min-w-[92px] sm:min-w-0 items-center justify-center border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150",
              compact ? "h-9 rounded-[10px] px-2" : "min-h-[40px] rounded-[11px] px-2.5"
            )}
          >
            Bagi Saldo
          </Link>
          <Link
            href="/reports"
            className={cn(
              "inline-flex flex-1 min-w-[106px] sm:min-w-0 items-center justify-center border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150",
              compact ? "h-9 rounded-[10px] px-2" : "min-h-[40px] rounded-[11px] px-2.5"
            )}
          >
            Export Laporan
          </Link>
        </div>
      </div>
    </section>
  );
}
