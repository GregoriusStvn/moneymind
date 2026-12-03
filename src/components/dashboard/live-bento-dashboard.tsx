"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpDown,
  CreditCard,
  ListFilter,
  PieChart,
  Plus,
  Scale,
  Search,
  Target,
  Wallet as WalletIcon,
} from "lucide-react";
import type { Category, Debt, SavingsGoal, Transaction, TransactionType, Wallet } from "@/types/database";
import { formatCompactCurrency, formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TransactionModal } from "@/components/transactions/transaction-modal";

export interface MonthlyCashFlowItem {
  key: string;
  period: string;
  fullPeriod: string;
  income: number;
  expense: number;
  surplus: number;
}

export interface LiveCategoryBreakdown {
  id: string;
  name: string;
  amount: number;
  sharePct: number;
  capsules: number;
  color: string;
}

export interface LiveBudgetItem {
  id: string;
  categoryId: string;
  categoryName: string;
  spent: number;
  limit: number;
}

interface LiveBentoDashboardProps {
  firstName: string;
  monthLabel: string;
  wallets: Wallet[];
  categories: Category[];
  recentTransactions: Transaction[];
  sixMonthSeries: MonthlyCashFlowItem[];
  categoryBreakdown: LiveCategoryBreakdown[];
  monthExpense: number;
  prevMonthExpense: number;
  budgets: LiveBudgetItem[];
  savings: SavingsGoal[];
  debts: Debt[];
}

type TxFilter = "all" | TransactionType;

const WALLET_TYPE_LABELS: Record<Wallet["type"], string> = {
  cash: "Tunai",
  bank: "Rekening",
  qris: "E-Wallet",
  other: "Lainnya",
};

const MATRIX_COLORS = [
  "bg-[var(--mm-subtle)]",
  "bg-brand-subtle",
  "bg-[#93C5FD] dark:bg-[#1D4ED8]",
  "bg-[#2563EB] dark:bg-[#3B82F6]",
];

function getProgressFillClass(pct: number): string {
  if (pct >= 100) return "bg-[#DC2626] mm-hatch-progress";
  if (pct >= 80) return "bg-[#D97706] mm-hatch-progress";
  return "bg-[#2563EB] mm-hatch-progress";
}

function formatCompactAxis(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

function buildWalletMatrixRow(balance: number, totalBalance: number): number[] {
  if (totalBalance <= 0 || balance <= 0) return [0, 0, 0, 0, 0, 0];
  const share = balance / totalBalance;
  const filledCount = Math.max(1, Math.min(6, Math.round(share * 6)));
  const level = share >= 0.35 ? 3 : share >= 0.15 ? 2 : 1;
  return Array.from({ length: 6 }, (_, i) => (i < filledCount ? level : 0));
}

export function LiveBentoDashboard({
  firstName,
  monthLabel,
  wallets,
  categories,
  recentTransactions,
  sixMonthSeries,
  categoryBreakdown,
  monthExpense,
  prevMonthExpense,
  budgets,
  savings,
  debts,
}: LiveBentoDashboardProps) {
  const [txFilter, setTxFilter] = useState<TxFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryName, setSelectedCategoryName] = useState<string | null>(null);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [selectedFlowIndex, setSelectedFlowIndex] = useState<number>(
    Math.max(0, sixMonthSeries.length - 1)
  );
  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    defaultType: TransactionType;
  }>({ open: false, defaultType: "expense" });

  const totalBalance = useMemo(
    () => wallets.reduce((sum, w) => sum + Number(w.balance), 0),
    [wallets]
  );

  const activeCashFlowPoint =
    sixMonthSeries[selectedFlowIndex] ??
    sixMonthSeries[sixMonthSeries.length - 1] ?? {
      key: "",
      period: "-",
      fullPeriod: monthLabel,
      income: 0,
      expense: 0,
      surplus: 0,
    };

  const currentMonthSurplus = sixMonthSeries[sixMonthSeries.length - 1]?.surplus ?? 0;

  const maxAbsSurplus = useMemo(
    () => Math.max(...sixMonthSeries.map((p) => Math.abs(p.surplus)), 1),
    [sixMonthSeries]
  );

  const activeDebts = useMemo(
    () => debts.filter((d) => d.status !== "paid"),
    [debts]
  );
  const receivableItems = useMemo(
    () => activeDebts.filter((d) => d.type === "receivable"),
    [activeDebts]
  );
  const payableItems = useMemo(
    () => activeDebts.filter((d) => d.type === "debt"),
    [activeDebts]
  );
  const receivableTotal = useMemo(
    () => receivableItems.reduce((sum, d) => sum + Number(d.remaining_amount), 0),
    [receivableItems]
  );
  const payableTotal = useMemo(
    () => payableItems.reduce((sum, d) => sum + Number(d.remaining_amount), 0),
    [payableItems]
  );
  const debtNet = receivableTotal - payableTotal;
  const debtSum = receivableTotal + payableTotal;
  const receivablePct = debtSum > 0 ? Math.round((receivableTotal / debtSum) * 100) : 50;

  const topBudgets = useMemo(
    () =>
      [...budgets]
        .sort((a, b) => {
          const pctA = a.limit > 0 ? a.spent / a.limit : 0;
          const pctB = b.limit > 0 ? b.spent / b.limit : 0;
          return pctB - pctA;
        })
        .slice(0, 3),
    [budgets]
  );
  const totalBudgetSpent = useMemo(
    () => budgets.reduce((sum, b) => sum + b.spent, 0),
    [budgets]
  );
  const totalBudgetLimit = useMemo(
    () => budgets.reduce((sum, b) => sum + b.limit, 0),
    [budgets]
  );
  const overallBudgetPct =
    totalBudgetLimit > 0 ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100) : 0;
  const overallBudgetRemaining = Math.max(0, totalBudgetLimit - totalBudgetSpent);

  const topSavings = useMemo(() => savings.slice(0, 3), [savings]);
  const totalSavingsCurrent = useMemo(
    () => savings.reduce((sum, s) => sum + Number(s.current_amount), 0),
    [savings]
  );
  const totalSavingsTarget = useMemo(
    () => savings.reduce((sum, s) => sum + Number(s.target_amount), 0),
    [savings]
  );
  const overallSavingsPct =
    totalSavingsTarget > 0 ? Math.round((totalSavingsCurrent / totalSavingsTarget) * 100) : 0;

  const topWallets = useMemo(() => wallets.slice(0, 4), [wallets]);
  const walletMatrixRows = useMemo(() => {
    const rows = topWallets.map((w) => buildWalletMatrixRow(Number(w.balance), totalBalance));
    while (rows.length < 4) {
      rows.push([0, 0, 0, 0, 0, 0]);
    }
    return rows;
  }, [topWallets, totalBalance]);

  const expenseComparisonText = useMemo(() => {
    if (monthExpense === 0) return `Belum ada pengeluaran pada ${monthLabel}`;
    if (prevMonthExpense <= 0) return `Periode ${monthLabel}`;
    const diffPct = Math.round(((monthExpense - prevMonthExpense) / prevMonthExpense) * 100);
    if (diffPct < 0) return `${Math.abs(diffPct)}% lebih hemat dari bulan lalu`;
    if (diffPct > 0) return `+${diffPct}% lebih tinggi dari bulan lalu`;
    return "Sama dengan pengeluaran bulan lalu";
  }, [monthExpense, prevMonthExpense, monthLabel]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recentTransactions.filter((tx) => {
      if (txFilter !== "all" && tx.type !== txFilter) return false;
      if (selectedWalletId && tx.wallet_id !== selectedWalletId && tx.to_wallet_id !== selectedWalletId) {
        return false;
      }
      if (selectedCategoryName) {
        const catName = tx.category?.name ?? "Tanpa Kategori";
        if (selectedCategoryName === "Lainnya") {
          const topNames = new Set(
            categoryBreakdown.filter((c) => c.name !== "Lainnya").map((c) => c.name)
          );
          if (tx.type !== "expense" || topNames.has(catName)) return false;
        } else if (catName !== selectedCategoryName) {
          return false;
        }
      }
      if (q) {
        const desc = tx.type === "transfer"
          ? `${tx.wallet?.name ?? ""} ke ${tx.to_wallet?.name ?? ""}`
          : tx.note || tx.category?.name || "Tanpa Kategori";
        const hay = `${desc} ${tx.wallet?.name ?? ""} ${tx.category?.name ?? ""} ${tx.note ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recentTransactions, txFilter, selectedWalletId, selectedCategoryName, categoryBreakdown, searchQuery]);

  const visibleTransactions = filteredTransactions.slice(0, 4);
  const hasActiveFilter =
    txFilter !== "all" ||
    Boolean(selectedCategoryName) ||
    Boolean(selectedWalletId) ||
    searchQuery.trim().length > 0;

  function resetAllFilters() {
    setTxFilter("all");
    setSelectedCategoryName(null);
    setSelectedWalletId(null);
    setSearchQuery("");
  }

  return (
    <div className="space-y-2.5">
      {/* Compact Workspace Context Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-[20px] font-normal leading-[26px] tracking-[-0.02em] text-foreground">
            Halo, {firstName}
          </h1>
          <p className="text-[12px] text-muted-foreground">
            {monthLabel} · {wallets.length} dompet aktif
          </p>
        </div>
        <Link
          href="/reports"
          className="text-[12px] font-medium text-brand hover:underline"
        >
          Lihat Laporan & Export
        </Link>
      </div>

      {/* 12-Column Modular Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 xl:grid-rows-[216px_208px_276px] gap-3">
        {/* CARD 1: Total Saldo Aktif (Focal Point, col-span-4) */}
        <section
          aria-labelledby="live-card-saldo"
          className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <WalletIcon
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-saldo"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Total saldo aktif
              </h2>
            </div>
            <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink-muted)]">
              {wallets.length} dompet
            </span>
          </div>

          <div className="mt-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className={cn(
                  "text-[27px] leading-[31px] font-normal tabular-nums tracking-[-0.03em]",
                  totalBalance < 0 ? "text-expense" : "text-[var(--mm-ink)]"
                )}
              >
                {formatCurrency(totalBalance)}
              </p>
              <p
                className={cn(
                  "mt-1.5 inline-flex items-center rounded-[6px] border px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  currentMonthSurplus >= 0
                    ? "border-income-border bg-income-bg text-income"
                    : "border-expense-border bg-expense-bg text-expense"
                )}
              >
                {currentMonthSurplus >= 0 ? "Surplus " : "Defisit "}
                {monthLabel}: {currentMonthSurplus >= 0 ? "+" : ""}
                {formatCompactCurrency(currentMonthSurplus)}
              </p>
            </div>

            {/* Micro-matrix spark distribution */}
            <div
              className="shrink-0 flex flex-col items-end gap-1"
              title="Distribusi saldo lintas dompet aktif"
            >
              <div className="flex flex-col gap-[3px]" aria-hidden="true">
                {walletMatrixRows.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-center gap-[3px]">
                    {row.map((lvl, cIdx) => (
                      <span
                        key={`${rIdx}-${cIdx}`}
                        className={cn(
                          "h-[7px] w-[7px] rounded-[2px]",
                          MATRIX_COLORS[lvl] ?? MATRIX_COLORS[0]
                        )}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <span className="text-[10.5px] leading-3 text-[var(--mm-ink-muted)]">
                Sebaran dompet
              </span>
            </div>
          </div>

          {/* 3 Real Pill CTAs */}
          <div className="mt-auto pt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTxModalState({ open: true, defaultType: "expense" })}
              className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center gap-1 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 text-[12px] font-medium text-white transition-colors duration-150"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Catat Transaksi
            </button>
            <button
              type="button"
              onClick={() => setTxModalState({ open: true, defaultType: "transfer" })}
              className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center rounded-full bg-[var(--mm-cta-dark)] hover:bg-[var(--mm-cta-dark-hover)] px-3.5 text-[12px] font-medium text-[var(--mm-cta-dark-ink)] transition-colors duration-150"
            >
              Transfer Dompet
            </button>
            <Link
              href="/budgets"
              className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-3 text-[12px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
            >
              Atur Anggaran
            </Link>
          </div>
        </section>

        {/* CARD 2: Surplus Arus Kas 6 Bulan Terakhir (col-span-5) */}
        <section
          aria-labelledby="live-card-arus-kas"
          className="xl:col-span-5 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <ArrowUpDown
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-arus-kas"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Surplus arus kas 6 bulan terakhir
              </h2>
            </div>
            <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--mm-ink-muted)]">
              {activeCashFlowPoint.fullPeriod}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
            <p
              className={cn(
                "text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em]",
                activeCashFlowPoint.surplus >= 0 ? "text-[var(--mm-ink)]" : "text-expense"
              )}
            >
              {activeCashFlowPoint.surplus >= 0 ? "+" : ""}
              {formatCurrency(activeCashFlowPoint.surplus)}
            </p>
            <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
              Masuk {formatCompactCurrency(activeCashFlowPoint.income)} · Keluar{" "}
              {formatCompactCurrency(activeCashFlowPoint.expense)}
            </p>
          </div>

          <div className="relative mt-auto pt-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-6 bottom-5 flex flex-col justify-between"
            >
              <div className="border-b border-dashed border-[var(--mm-border)]" />
              <div className="border-b border-dashed border-[var(--mm-border)]" />
              <div className="border-b border-[var(--mm-border)]" />
            </div>

            <div className="relative z-10 grid grid-cols-6 gap-2.5 items-end h-[108px]">
              {sixMonthSeries.map((point, index) => {
                const isSelected = index === selectedFlowIndex;
                const isDeficit = point.surplus < 0;
                const isZero = point.surplus === 0;
                const ratio = isZero
                  ? 0.06
                  : Math.max(0.22, Math.abs(point.surplus) / maxAbsSurplus);
                const barHeightPx = isZero ? 4 : Math.round(ratio * 68);

                return (
                  <button
                    key={point.key}
                    type="button"
                    onClick={() => setSelectedFlowIndex(index)}
                    aria-pressed={isSelected}
                    aria-label={`${point.fullPeriod}: arus kas bersih ${formatCurrency(point.surplus)}`}
                    className="group flex h-full flex-col items-center justify-end rounded-lg focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <span
                      className={cn(
                        "mb-1 text-[10.5px] leading-3 tabular-nums transition-colors duration-150",
                        isDeficit
                          ? "text-expense font-medium"
                          : isSelected
                          ? "font-medium text-[var(--mm-ink)]"
                          : "text-[var(--mm-ink-muted)] group-hover:text-[var(--mm-ink)]"
                      )}
                    >
                      {formatCompactAxis(point.surplus)}
                    </span>
                    <span
                      style={{ height: `${barHeightPx}px` }}
                      className={cn(
                        "w-full rounded-t-[7px] transition-opacity duration-150",
                        isZero
                          ? "bg-[var(--mm-border-strong)]"
                          : isDeficit
                          ? "border-t-2 border-[#DC2626] bg-[#DC2626]/75 mm-hatch-progress"
                          : isSelected
                          ? "border-t-2 border-[#2563EB] mm-hatch-cobalt"
                          : "border-t-2 border-[#60A5FA] mm-hatch-cobalt-soft opacity-80 group-hover:opacity-100"
                      )}
                    />
                    <span
                      className={cn(
                        "mt-1 text-[11px] leading-3.5",
                        isSelected
                          ? "font-medium text-[var(--mm-ink)]"
                          : "text-[var(--mm-ink-muted)]"
                      )}
                    >
                      {point.period}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* CARD 3: Posisi Hutang & Piutang (col-span-3) */}
        <section
          aria-labelledby="live-card-debts"
          className="md:col-span-2 xl:col-span-3 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Scale
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-debts"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Posisi hutang & piutang
              </h2>
            </div>
            <Link
              href="/debts"
              className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
            >
              Kelola
            </Link>
          </div>

          {activeDebts.length === 0 ? (
            <div className="mt-auto mb-auto py-4 text-center">
              <p className="text-[22px] leading-[26px] font-normal tabular-nums text-[var(--mm-ink)]">
                {formatCurrency(0)}
              </p>
              <p className="mt-1 text-[11.5px] text-[var(--mm-ink-muted)]">
                Belum ada catatan hutang atau piutang aktif.
              </p>
              <Link
                href="/debts"
                className="mt-3 inline-flex items-center rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--mm-ink)]"
              >
                Catat di Hutang & Piutang
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-1.5">
                <p
                  className={cn(
                    "text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em]",
                    debtNet >= 0 ? "text-income" : "text-expense"
                  )}
                >
                  {debtNet >= 0 ? "+" : ""}
                  {formatCurrency(debtNet)}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--mm-ink-muted)]">
                  {debtNet >= 0
                    ? "Piutang lebih besar dari hutang"
                    : "Hutang lebih besar dari piutang"}
                </p>
              </div>

              <div className="mt-auto pt-2 space-y-2">
                <div
                  aria-label={`Rasio piutang ${receivablePct}% dibanding hutang ${100 - receivablePct}%`}
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)] gap-0.5"
                >
                  {receivableTotal > 0 && (
                    <div
                      style={{ width: `${receivablePct}%` }}
                      className="h-full rounded-l-full bg-[#2563EB] mm-hatch-progress"
                    />
                  )}
                  {payableTotal > 0 && (
                    <div
                      style={{ width: `${100 - receivablePct}%` }}
                      className="h-full rounded-r-full bg-[#DC2626]"
                    />
                  )}
                </div>

                <div className="space-y-1 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[var(--mm-ink-2)]">
                      <span className="h-2 w-2 rounded-[2px] bg-[#2563EB]" aria-hidden="true" />
                      Piutang ({receivableItems.length})
                    </span>
                    <span className="font-medium tabular-nums text-income">
                      {formatCurrency(receivableTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[var(--mm-ink-2)]">
                      <span className="h-2 w-2 rounded-[2px] bg-[#DC2626]" aria-hidden="true" />
                      Hutang ({payableItems.length})
                    </span>
                    <span className="font-medium tabular-nums text-expense">
                      {formatCurrency(payableTotal)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {/* CARD 4: Ke Mana Pengeluaran Bulan Ini? (col-span-4) */}
        <section
          aria-labelledby="live-card-kategori"
          className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <PieChart
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-kategori"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Ke mana pengeluaran bulan ini?
              </h2>
            </div>
            <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink-muted)]">
              {categoryBreakdown.length} kategori
            </span>
          </div>

          <div className="mt-1.5">
            <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
              {formatCurrency(monthExpense)}
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[var(--mm-ink-muted)]">
              {expenseComparisonText}
            </p>
          </div>

          {monthExpense === 0 || categoryBreakdown.length === 0 ? (
            <div className="mt-auto pt-2 space-y-2.5">
              <div className="flex items-center justify-between gap-[3px]" aria-hidden="true">
                {Array.from({ length: 32 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="h-[22px] flex-1 max-w-[7px] rounded-full bg-[var(--mm-subtle)]"
                  />
                ))}
              </div>
              <p className="text-[11.5px] text-[var(--mm-ink-muted)]">
                Catat transaksi keluar untuk melihat sebaran kategori.
              </p>
            </div>
          ) : (
            <div className="mt-auto pt-2 space-y-2.5">
              <div
                role="img"
                aria-label={`Porsi pengeluaran: ${categoryBreakdown
                  .map((c) => `${c.name} ${c.sharePct}%`)
                  .join(", ")}`}
                className="flex items-center justify-between gap-[3px]"
              >
                {categoryBreakdown.flatMap((cat) =>
                  Array.from({ length: cat.capsules }).map((_, idx) => (
                    <span
                      key={`${cat.id}-${idx}`}
                      style={{ backgroundColor: cat.color }}
                      className={cn(
                        "h-[22px] flex-1 max-w-[7px] rounded-full transition-opacity duration-150",
                        selectedCategoryName && selectedCategoryName !== cat.name
                          ? "opacity-30"
                          : "opacity-100"
                      )}
                    />
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {categoryBreakdown.map((cat) => {
                  const active = selectedCategoryName === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategoryName(active ? null : cat.name)
                      }
                      aria-pressed={active}
                      className={cn(
                        "flex items-center justify-between gap-1.5 rounded-md px-1 py-0.5 text-left text-[11.5px] transition-colors duration-150",
                        active
                          ? "bg-brand-subtle text-[var(--mm-ink)] font-medium"
                          : "text-[var(--mm-ink-2)] hover:bg-[var(--mm-subtle)]"
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <span
                          style={{ backgroundColor: cat.color }}
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          aria-hidden="true"
                        />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                        {cat.sharePct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* CARD 5: Seberapa Aman Anggaran Bulanan? (col-span-4) */}
        <section
          aria-labelledby="live-card-anggaran"
          className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <CreditCard
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-anggaran"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Seberapa aman anggaran bulanan?
              </h2>
            </div>
            <Link
              href="/budgets"
              className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
            >
              Atur
            </Link>
          </div>

          {topBudgets.length === 0 ? (
            <div className="mt-auto mb-auto py-4 text-center">
              <p className="text-[22px] leading-[26px] font-normal tabular-nums text-[var(--mm-ink)]">
                0% terpakai
              </p>
              <p className="mt-1 text-[11.5px] text-[var(--mm-ink-muted)]">
                Belum ada batas anggaran untuk {monthLabel}.
              </p>
              <Link
                href="/budgets"
                className="mt-3 inline-flex items-center rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-[11.5px] font-medium text-white"
              >
                Atur Anggaran
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                  {overallBudgetPct}% terpakai
                </p>
                <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                  Sisa {formatCurrency(overallBudgetRemaining)}
                </p>
              </div>

              <div className="mt-auto pt-2 space-y-2">
                {topBudgets.map((b) => {
                  const rawPct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                  const barPct = Math.min(100, rawPct);
                  return (
                    <div key={b.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="truncate font-medium text-[var(--mm-ink-2)]">
                          {b.categoryName}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                          {formatCompactCurrency(b.spent)} / {formatCompactCurrency(b.limit)} ({rawPct}%)
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${b.categoryName} terpakai ${rawPct}%`}
                        aria-valuenow={barPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)]"
                      >
                        <div
                          style={{ width: `${barPct}%` }}
                          className={cn("h-full rounded-full", getProgressFillClass(rawPct))}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* CARD 6: Progres Target Tabungan Aktif (col-span-4) */}
        <section
          aria-labelledby="live-card-tabungan"
          className="md:col-span-2 xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Target
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-tabungan"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Progres target tabungan aktif
              </h2>
            </div>
            <Link
              href="/savings"
              className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
            >
              {savings.length} target
            </Link>
          </div>

          {topSavings.length === 0 ? (
            <div className="mt-auto mb-auto py-4 text-center">
              <p className="text-[22px] leading-[26px] font-normal tabular-nums text-[var(--mm-ink)]">
                {formatCurrency(0)}
              </p>
              <p className="mt-1 text-[11.5px] text-[var(--mm-ink-muted)]">
                Belum ada target tabungan aktif.
              </p>
              <Link
                href="/savings"
                className="mt-3 inline-flex items-center rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-[11.5px] font-medium text-white"
              >
                Buat Target
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                  {formatCurrency(totalSavingsCurrent)}
                </p>
                <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                  {overallSavingsPct}% dari {formatCompactCurrency(totalSavingsTarget)}
                </p>
              </div>

              <div className="mt-auto pt-2 space-y-2">
                {topSavings.map((goal) => {
                  const target = Number(goal.target_amount);
                  const current = Number(goal.current_amount);
                  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                  return (
                    <div key={goal.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="truncate font-medium text-[var(--mm-ink-2)]">
                          {goal.name}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                          {formatCompactCurrency(current)} / {formatCompactCurrency(target)} ({pct}%)
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${goal.name} tercapai ${pct}%`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)]"
                      >
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#2563EB] mm-hatch-progress"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* CARD 7: Pembagian Saldo Dompet Bebas (col-span-5) */}
        <section
          aria-labelledby="live-card-dompet"
          className="xl:col-span-5 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <ArrowLeftRight
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-dompet"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Pembagian saldo dompet bebas
              </h2>
            </div>
            <Link
              href="/wallets"
              className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
            >
              Kelola dompet
            </Link>
          </div>

          {topWallets.length === 0 ? (
            <div className="mt-auto mb-auto py-5 text-center">
              <p className="text-[13.5px] font-medium text-[var(--mm-ink)]">
                Belum ada dompet aktif
              </p>
              <p className="mt-1 text-[12px] text-[var(--mm-ink-muted)]">
                Buat dompet seperti Cash, QRIS, Bank, atau Dana Darurat untuk mulai mencatat saldo.
              </p>
              <Link
                href="/wallets"
                className="mt-3 inline-flex items-center rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-1.5 text-[12px] font-medium text-white"
              >
                Buat Dompet
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                  {wallets.length} dompet aktif
                </p>
                <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                  Rata-rata{" "}
                  {formatCompactCurrency(Math.round(totalBalance / wallets.length))} / dompet
                </p>
              </div>

              <div className="mt-auto pt-2 space-y-1">
                {topWallets.map((w) => {
                  const bal = Number(w.balance);
                  const positiveSum = topWallets.reduce(
                    (s, item) => s + Math.max(0, Number(item.balance)),
                    0
                  );
                  const share =
                    positiveSum > 0 && bal > 0
                      ? Math.round((bal / positiveSum) * 100)
                      : 0;
                  const active = selectedWalletId === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWalletId(active ? null : w.id)}
                      aria-pressed={active}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-lg border px-2.5 py-1 text-left transition-colors duration-150",
                        active
                          ? "border-[#2563EB] bg-brand-subtle"
                          : "border-transparent bg-[var(--mm-row)] hover:bg-[var(--mm-subtle-hover)]"
                      )}
                    >
                      <div className="min-w-[108px] max-w-[140px]">
                        <p className="truncate text-[12.5px] font-medium leading-4 text-[var(--mm-ink)]">
                          {w.name}
                        </p>
                        <p className="text-[10.5px] leading-3.5 text-[var(--mm-ink-muted)]">
                          {WALLET_TYPE_LABELS[w.type] ?? "Dompet"}
                        </p>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mm-border)]">
                          <div
                            style={{ width: `${Math.min(100, share)}%` }}
                            className="h-full rounded-full bg-[#2563EB] mm-hatch-progress"
                          />
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={cn(
                            "text-[12.5px] font-medium leading-4 tabular-nums",
                            bal < 0 ? "text-expense" : "text-[var(--mm-ink)]"
                          )}
                        >
                          {formatCurrency(bal)}
                        </p>
                        <p className="text-[10.5px] leading-3.5 tabular-nums text-[var(--mm-ink-muted)]">
                          {share}%
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* CARD 8: Mutasi Terbaru Lintas Dompet (col-span-7) */}
        <section
          aria-labelledby="live-card-mutasi"
          className="md:col-span-2 xl:col-span-7 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <ListFilter
                className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                aria-hidden="true"
              />
              <h2
                id="live-card-mutasi"
                className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
              >
                Mutasi terbaru lintas dompet
              </h2>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center rounded-[6px] border border-[var(--mm-border-strong)] bg-[var(--mm-subtle)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--mm-ink)] hover:bg-[var(--mm-subtle-hover)]"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative">
                <label htmlFor="live-tx-search" className="sr-only">
                  Cari mutasi
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[var(--mm-ink-muted)]"
                />
                <input
                  id="live-tx-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchQuery) {
                      setSearchQuery("");
                    }
                  }}
                  placeholder="Cari mutasi..."
                  className="h-7 w-32 sm:w-40 rounded-full border border-[var(--mm-border)] bg-[var(--mm-row)] pl-7 pr-2.5 text-[11.5px] text-[var(--mm-ink)] placeholder:text-[var(--mm-ink-muted)] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div
                role="group"
                aria-label="Filter jenis mutasi"
                className="inline-flex items-center rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] p-0.5"
              >
                {(
                  [
                    { key: "all", label: "Semua" },
                    { key: "income", label: "Masuk" },
                    { key: "expense", label: "Keluar" },
                    { key: "transfer", label: "Transfer" },
                  ] as const
                ).map((f) => {
                  const active = txFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setTxFilter(f.key)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-[6px] px-2 py-0.5 text-[11px] font-medium transition-colors duration-150",
                        active
                          ? "bg-[var(--mm-card)] text-[var(--mm-ink)] border border-[var(--mm-border)]"
                          : "text-[var(--mm-ink-muted)] hover:text-[var(--mm-ink)]"
                      )}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
              {filteredTransactions.length} mutasi
            </p>
            <Link
              href="/transactions"
              className="text-[11.5px] font-medium text-brand hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          <div className="mt-auto pt-2">
            {recentTransactions.length === 0 ? (
              <div className="flex min-h-[146px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-4 text-center">
                <p className="text-[12.5px] font-medium text-[var(--mm-ink)]">
                  Belum ada transaksi tercatat
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--mm-ink-muted)]">
                  Catat transaksi pertama Anda untuk melihat riwayat mutasi di sini.
                </p>
                <button
                  type="button"
                  onClick={() => setTxModalState({ open: true, defaultType: "expense" })}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-[11.5px] font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Catat Transaksi
                </button>
              </div>
            ) : visibleTransactions.length === 0 ? (
              <div className="flex min-h-[146px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-4 text-center">
                <p className="text-[12.5px] font-medium text-[var(--mm-ink)]">
                  Tidak ada mutasi yang cocok dengan filter
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--mm-ink-muted)]">
                  Ubah kata kunci pencarian atau reset filter untuk melihat mutasi kembali.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1 text-[11.5px] font-medium text-white"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Compact Table (md+) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="h-[26px] bg-[var(--mm-row)] text-[11px] font-medium text-[var(--mm-ink-muted)]">
                        <th scope="col" className="rounded-l-lg pl-2.5 pr-2 font-medium">
                          Keterangan
                        </th>
                        <th scope="col" className="px-2 font-medium">
                          Dompet
                        </th>
                        <th scope="col" className="px-2 font-medium">
                          Kategori
                        </th>
                        <th scope="col" className="px-2 text-right font-medium">
                          Nominal
                        </th>
                        <th scope="col" className="rounded-r-lg pl-2 pr-2.5 text-right font-medium">
                          Tanggal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--mm-border)] text-[12px]">
                      {visibleTransactions.map((tx) => {
                        const title =
                          tx.type === "transfer"
                            ? `${tx.wallet?.name ?? "Dompet"} ke ${tx.to_wallet?.name ?? "Tujuan"}`
                            : tx.note?.trim() || tx.category?.name || "Tanpa Kategori";
                        const categoryText =
                          tx.type === "transfer"
                            ? "Transfer"
                            : tx.category?.name || "Tanpa Kategori";

                        return (
                          <tr
                            key={tx.id}
                            className="h-[31px] transition-colors duration-150 hover:bg-[var(--mm-row)]"
                          >
                            <td className="pl-2.5 pr-2 font-medium text-[var(--mm-ink)] max-w-[200px] truncate">
                              {title}
                            </td>
                            <td className="px-2 text-[var(--mm-ink-muted)] whitespace-nowrap">
                              {tx.wallet?.name ?? "-"}
                            </td>
                            <td className="px-2 text-[var(--mm-ink-muted)] whitespace-nowrap">
                              {categoryText}
                            </td>
                            <td
                              className={cn(
                                "px-2 text-right font-medium tabular-nums whitespace-nowrap",
                                tx.type === "income"
                                  ? "text-income"
                                  : tx.type === "transfer"
                                  ? "text-brand"
                                  : "text-[var(--mm-ink)]"
                              )}
                            >
                              {tx.type === "income"
                                ? `+${formatCurrency(Number(tx.amount))}`
                                : tx.type === "expense"
                                ? `-${formatCurrency(Number(tx.amount))}`
                                : formatCurrency(Number(tx.amount))}
                            </td>
                            <td className="pl-2 pr-2.5 text-right text-[11px] tabular-nums text-[var(--mm-ink-muted)] whitespace-nowrap">
                              {formatDate(tx.transaction_date)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Compact Card List (< md) */}
                <ul className="md:hidden divide-y divide-[var(--mm-border)]">
                  {visibleTransactions.map((tx) => {
                    const title =
                      tx.type === "transfer"
                        ? `${tx.wallet?.name ?? "Dompet"} ke ${tx.to_wallet?.name ?? "Tujuan"}`
                        : tx.note?.trim() || tx.category?.name || "Tanpa Kategori";
                    const categoryText =
                      tx.type === "transfer"
                        ? "Transfer"
                        : tx.category?.name || "Tanpa Kategori";

                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium text-[var(--mm-ink)]">
                            {title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--mm-ink-muted)]">
                            {tx.wallet?.name ?? "-"} · {categoryText} · {formatDate(tx.transaction_date)}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 text-[12.5px] font-medium tabular-nums",
                            tx.type === "income"
                              ? "text-income"
                              : tx.type === "transfer"
                              ? "text-brand"
                              : "text-[var(--mm-ink)]"
                          )}
                        >
                          {tx.type === "income"
                            ? `+${formatCurrency(Number(tx.amount))}`
                            : tx.type === "expense"
                            ? `-${formatCurrency(Number(tx.amount))}`
                            : formatCurrency(Number(tx.amount))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Real Supabase Transaction Modal */}
      <TransactionModal
        open={txModalState.open}
        onClose={() => setTxModalState((prev) => ({ ...prev, open: false }))}
        wallets={wallets}
        categories={categories}
        defaultType={txModalState.defaultType}
      />
    </div>
  );
}
