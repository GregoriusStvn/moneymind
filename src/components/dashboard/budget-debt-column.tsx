"use client";

import React from "react";
import Link from "next/link";
import type { DebtSummary, UnifiedMeterItem } from "@/lib/dashboard/metrics";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BudgetDebtColumnProps {
  budgetTitleId: string;
  debtTitleId: string;
  meters: UnifiedMeterItem[];
  activeMetersCount: number;
  debtSummary: DebtSummary;
  linkToDebts?: boolean;
  fullHeight?: boolean;
}

export function BudgetDebtColumn({
  budgetTitleId,
  debtTitleId,
  meters,
  activeMetersCount,
  debtSummary,
  linkToDebts = false,
  fullHeight = false,
}: BudgetDebtColumnProps) {
  const { activeCount, receivableTotal, payableTotal, debtNet, receivablePct } = debtSummary;

  return (
    <div
      className={cn(
        "lg:col-span-4 min-w-0 flex flex-col",
        fullHeight ? "gap-3.5 xl:h-full" : "gap-4"
      )}
    >
      <section
        aria-labelledby={budgetTitleId}
        className={cn(
          "flex-1 flex flex-col justify-between rounded-[22px] border border-border bg-surface p-4 sm:p-5",
          fullHeight ? "gap-2.5" : "gap-3.5"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id={budgetTitleId}
            className="text-[16px] font-semibold tracking-tight text-foreground"
          >
            Anggaran &amp; target
          </h2>
          <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            {activeMetersCount} aktif
          </span>
        </div>

        {meters.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/60 px-4 py-6 text-center">
            <p className="text-[13px] font-semibold text-foreground">
              Belum ada anggaran atau target tabungan
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Buat batas pengeluaran bulanan atau target tabungan agar progres tampil di sini.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Link
                href="/budgets"
                className="rounded-xl bg-brand hover:bg-brand-hover px-3 py-1.5 text-[12px] font-semibold text-brand-foreground"
              >
                Atur Anggaran
              </Link>
              <Link
                href="/savings"
                className="rounded-xl border border-border bg-surface px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-surface-subtle"
              >
                Buat Target
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {meters.map((item) => (
              <div key={item.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate font-medium text-foreground">{item.label}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {item.ratioText}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={item.label}
                  aria-valuenow={Math.min(100, item.pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
                >
                  <div
                    style={{ width: `${Math.min(100, Math.max(item.pct, 3))}%` }}
                    className={cn("h-full rounded-full", item.barClass)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby={debtTitleId}
        className={cn(
          "shrink-0 flex flex-col justify-between rounded-[22px] border border-border bg-surface p-5",
          fullHeight ? "gap-2.5" : "gap-3"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          {linkToDebts ? (
            <Link
              href="/debts"
              id={debtTitleId}
              className="text-[15px] font-semibold tracking-tight text-foreground hover:underline"
            >
              Hutang &amp; piutang
            </Link>
          ) : (
            <h2
              id={debtTitleId}
              className="text-[15px] font-semibold tracking-tight text-foreground"
            >
              Hutang &amp; piutang
            </h2>
          )}
          {linkToDebts ? (
            <Link
              href="/debts"
              className={cn(
                "text-[14px] font-bold tabular-nums",
                debtNet >= 0 ? "text-income" : "text-expense"
              )}
            >
              Bersih {debtNet >= 0 ? "+" : ""}
              {formatCurrency(debtNet)}
            </Link>
          ) : (
            <span
              className={cn(
                "text-[14px] font-bold tabular-nums",
                debtNet >= 0 ? "text-income" : "text-expense"
              )}
            >
              Bersih {debtNet >= 0 ? "+" : ""}
              {formatCurrency(debtNet)}
            </span>
          )}
        </div>

        {activeCount === 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-background/60 px-3.5 py-3">
            <p className="text-[12px] text-muted-foreground">
              Tidak ada catatan hutang/piutang aktif.
            </p>
            <Link
              href="/debts"
              className="shrink-0 text-[12px] font-semibold text-brand hover:underline"
            >
              Kelola
            </Link>
          </div>
        ) : (
          <>
            <div
              aria-label={`Rasio piutang ${receivablePct}% dibanding hutang ${100 - receivablePct}%`}
              className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-surface-subtle"
            >
              {receivableTotal > 0 && (
                <div
                  style={{ width: `${receivablePct}%` }}
                  className="h-full rounded-full bg-[#0D6E55] dark:bg-[#34D399]"
                />
              )}
              {payableTotal > 0 && (
                <div
                  style={{ width: `${100 - receivablePct}%` }}
                  className="h-full rounded-full bg-[#DC2626] dark:bg-[#F87171]"
                />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex flex-1 min-w-[140px] items-center justify-between gap-1 rounded-xl border border-income-border bg-income-bg px-3 py-2">
                <span className="text-[11px] font-medium text-muted-foreground">Piutang</span>
                <span className="text-[12px] font-semibold tabular-nums text-income">
                  {formatCurrency(receivableTotal)}
                </span>
              </div>
              <div className="flex flex-1 min-w-[140px] items-center justify-between gap-1 rounded-xl border border-expense-border bg-expense-bg px-3 py-2">
                <span className="text-[11px] font-medium text-muted-foreground">Hutang</span>
                <span className="text-[12px] font-semibold tabular-nums text-expense">
                  {formatCurrency(payableTotal)}
                </span>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
