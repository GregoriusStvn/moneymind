"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Plus, Search, Wallet as WalletIcon } from "lucide-react";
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

interface UnifiedMeterItem {
  id: string;
  label: string;
  ratioText: string;
  pct: number;
  barClass: string;
}

const WALLET_TYPE_LABELS: Record<Wallet["type"], string> = {
  cash: "Uang tunai",
  bank: "Rekening bank",
  qris: "Dompet QRIS",
  other: "Dompet bebas",
};

const DEFAULT_WALLET_ACCENTS = ["#0F3D32", "#0D6E55", "#1D4ED8", "#B45309"];

function getMonogram(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return (text.trim().slice(0, 2) || "MM").toUpperCase();
}

function getMeterFillClass(pct: number, fallback: "pine" | "botanical" | "transfer"): string {
  if (pct >= 100) return "bg-[#DC2626] dark:bg-[#F87171]";
  if (pct >= 80) return "bg-[#D97706] dark:bg-[#FBBF24]";
  if (fallback === "botanical") return "bg-[#0D6E55] dark:bg-[#34D399]";
  if (fallback === "transfer") return "bg-[#1D4ED8] dark:bg-[#60A5FA]";
  return "bg-[#0F3D32] dark:bg-[#22C58E]";
}

function getTxPresentation(tx: Transaction) {
  const title =
    tx.type === "transfer"
      ? `${tx.wallet?.name ?? "Dompet"} ke ${tx.to_wallet?.name ?? "Tujuan"}`
      : tx.note?.trim() || tx.category?.name || "Tanpa Kategori";

  const meta =
    tx.type === "transfer"
      ? `${tx.wallet?.name ?? "-"} -> ${tx.to_wallet?.name ?? "-"} · ${formatDate(tx.transaction_date)}`
      : `${tx.wallet?.name ?? "-"} · ${tx.category?.name || "Umum"} · ${formatDate(tx.transaction_date)}`;

  const amountPrefix = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";
  const formattedAmount = `${amountPrefix}${formatCurrency(Number(tx.amount))}`;

  const badgeTone =
    tx.type === "income"
      ? "bg-[#D1FAE5] text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]"
      : tx.type === "transfer"
      ? "bg-transfer-bg text-transfer"
      : "bg-expense-bg text-expense";

  const amountTone =
    tx.type === "income"
      ? "text-income"
      : tx.type === "transfer"
      ? "text-transfer"
      : "text-foreground";

  return {
    monogram: tx.type === "transfer" ? "TF" : getMonogram(title),
    title,
    meta,
    formattedAmount,
    badgeTone,
    amountTone,
  };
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

  const currentFlowPoint = sixMonthSeries[sixMonthSeries.length - 1] ?? {
    key: "",
    period: "-",
    fullPeriod: monthLabel,
    income: 0,
    expense: 0,
    surplus: 0,
  };

  const activeCashFlowPoint = sixMonthSeries[selectedFlowIndex] ?? currentFlowPoint;

  const avgSurplus = useMemo(() => {
    if (sixMonthSeries.length === 0) return 0;
    const total = sixMonthSeries.reduce((sum, p) => sum + p.surplus, 0);
    return Math.round(total / sixMonthSeries.length);
  }, [sixMonthSeries]);

  const maxFlowBarValue = useMemo(
    () =>
      Math.max(
        ...sixMonthSeries.flatMap((p) => [Math.max(0, p.income), Math.max(0, p.expense)]),
        1
      ),
    [sixMonthSeries]
  );

  const savingsRatioPct =
    currentFlowPoint.income > 0
      ? Math.round((currentFlowPoint.surplus / currentFlowPoint.income) * 100)
      : 0;

  const expenseComparisonText = useMemo(() => {
    if (monthExpense === 0) return `Belum ada pengeluaran ${monthLabel}`;
    if (prevMonthExpense <= 0) return `Periode ${monthLabel}`;
    const diffPct = Math.round(((monthExpense - prevMonthExpense) / prevMonthExpense) * 100);
    if (diffPct < 0) return `${Math.abs(diffPct)}% lebih hemat dari bln lalu`;
    if (diffPct > 0) return `+${diffPct}% vs bln lalu`;
    return "Stabil vs bulan lalu";
  }, [monthExpense, prevMonthExpense, monthLabel]);

  const activeDebts = useMemo(() => debts.filter((d) => d.status !== "paid"), [debts]);
  const receivableTotal = useMemo(
    () =>
      activeDebts
        .filter((d) => d.type === "receivable")
        .reduce((sum, d) => sum + Number(d.remaining_amount), 0),
    [activeDebts]
  );
  const payableTotal = useMemo(
    () =>
      activeDebts
        .filter((d) => d.type === "debt")
        .reduce((sum, d) => sum + Number(d.remaining_amount), 0),
    [activeDebts]
  );
  const debtNet = receivableTotal - payableTotal;
  const debtSum = receivableTotal + payableTotal;
  const receivablePct = debtSum > 0 ? Math.round((receivableTotal / debtSum) * 100) : 50;

  const combinedMeters = useMemo<UnifiedMeterItem[]>(() => {
    const budgetMeters: UnifiedMeterItem[] = [...budgets]
      .sort((a, b) => (b.limit > 0 ? b.spent / b.limit : 0) - (a.limit > 0 ? a.spent / a.limit : 0))
      .map((b) => {
        const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
        return {
          id: `bud-${b.id}`,
          label: `${b.categoryName} (${pct}%)`,
          ratioText: `${formatCompactCurrency(b.spent)} / ${formatCompactCurrency(b.limit)}`,
          pct,
          barClass: getMeterFillClass(pct, "pine"),
        };
      });

    const savingMeters: UnifiedMeterItem[] = savings.map((s) => {
      const target = Number(s.target_amount);
      const current = Number(s.current_amount);
      const pct = target > 0 ? Math.round((current / target) * 100) : 0;
      return {
        id: `sav-${s.id}`,
        label: `Target ${s.name} (${pct}%)`,
        ratioText: `${formatCompactCurrency(current)} / ${formatCompactCurrency(target)}`,
        pct,
        barClass: getMeterFillClass(pct, "botanical"),
      };
    });

    const merged: UnifiedMeterItem[] = [
      ...budgetMeters.slice(0, 2),
      ...savingMeters.slice(0, 2),
    ];
    if (merged.length < 4) {
      const rest = [...budgetMeters.slice(2), ...savingMeters.slice(2)];
      merged.push(...rest.slice(0, 4 - merged.length));
    }
    return merged;
  }, [budgets, savings]);

  const visibleWallets = useMemo(() => wallets.slice(0, 4), [wallets]);
  const positiveWalletSum = useMemo(
    () => wallets.reduce((sum, w) => sum + Math.max(0, Number(w.balance)), 0),
    [wallets]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recentTransactions.filter((tx) => {
      if (txFilter !== "all" && tx.type !== txFilter) return false;
      if (
        selectedWalletId &&
        tx.wallet_id !== selectedWalletId &&
        tx.to_wallet_id !== selectedWalletId
      ) {
        return false;
      }
      if (q) {
        const hay = `${tx.note ?? ""} ${tx.wallet?.name ?? ""} ${tx.to_wallet?.name ?? ""} ${
          tx.category?.name ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recentTransactions, txFilter, selectedWalletId, searchQuery]);

  const visibleTransactions = filteredTransactions.slice(0, 5);
  const selectedWalletName = useMemo(
    () => wallets.find((w) => w.id === selectedWalletId)?.name ?? null,
    [wallets, selectedWalletId]
  );
  const hasActiveFilter =
    txFilter !== "all" || Boolean(selectedWalletId) || searchQuery.trim().length > 0;

  function resetAllFilters() {
    setTxFilter("all");
    setSelectedWalletId(null);
    setSearchQuery("");
  }

  return (
    <div className="space-y-4 overflow-x-hidden">
      {/* Compact Workspace Context Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-[20px] font-bold leading-7 tracking-[-0.02em] text-foreground">
            Halo, {firstName}
          </h1>
          <p className="text-[12.5px] text-muted-foreground">
            {monthLabel} · {wallets.length} dompet aktif
          </p>
        </div>
        {categoryBreakdown.length > 0 && (
          <p className="text-[12px] text-muted-foreground">
            Pengeluaran terbanyak:{" "}
            <span className="font-semibold text-foreground">{categoryBreakdown[0].name}</span> (
            {categoryBreakdown[0].sharePct}%)
          </p>
        )}
      </div>

      {/* HERO ROW: Forest Pine Balance Anchor + Dompet Bebas 2x2 Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Deep Forest Pine Hero Balance Card */}
        <section
          aria-labelledby="live-card-saldo"
          className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-4 rounded-[22px] border border-[var(--hero-border)] bg-[var(--hero-bg)] p-4 text-white sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="live-card-saldo"
              className="text-[13px] font-medium text-[var(--hero-sage)]"
            >
              Total saldo aktif
            </h2>
            <span className="inline-flex items-center rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--hero-muted)]">
              {wallets.length} dompet bebas · Sync Cloud
            </span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[30px] leading-9 font-semibold tracking-[-0.03em] tabular-nums text-white sm:text-[36px] sm:leading-10">
                {formatCurrency(totalBalance)}
              </p>
              <span className="inline-flex items-center rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hero-sage)]">
                {monthLabel}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] text-[var(--hero-muted)] tabular-nums">
              Surplus bersih {monthLabel}:{" "}
              {currentFlowPoint.surplus >= 0 ? "+" : ""}
              {formatCurrency(currentFlowPoint.surplus)}
              {currentFlowPoint.income > 0 ? ` (rasio tabungan ${savingsRatioPct}%)` : ""}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3 sm:py-2.5">
                <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
                  Pemasukan {monthLabel}
                </p>
                <p className="mt-0.5 truncate text-[13.5px] font-semibold tabular-nums text-[var(--hero-sage)] sm:text-[15px]">
                  +{formatCurrency(currentFlowPoint.income)}
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3 sm:py-2.5">
                <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
                  Pengeluaran {monthLabel}
                </p>
                <p className="mt-0.5 truncate text-[13.5px] font-semibold tabular-nums text-[#FCA5A5] sm:text-[15px]">
                  -{formatCurrency(currentFlowPoint.expense)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:grid sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setTxModalState({ open: true, defaultType: "transfer" })}
                className="inline-flex min-h-[40px] flex-1 min-w-[112px] sm:min-w-0 items-center justify-center rounded-[11px] bg-[#A7F3D0] hover:bg-[#86EFAC] px-2.5 text-[11.5px] sm:text-[12px] font-semibold text-[#0F3D32] transition-colors duration-150"
              >
                Transfer Dompet
              </button>
              <Link
                href="/wallets"
                className="inline-flex min-h-[40px] flex-1 min-w-[92px] sm:min-w-0 items-center justify-center rounded-[11px] border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] px-2.5 text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150"
              >
                Bagi Saldo
              </Link>
              <Link
                href="/reports"
                className="inline-flex min-h-[40px] flex-1 min-w-[106px] sm:min-w-0 items-center justify-center rounded-[11px] border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] px-2.5 text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150"
              >
                Export Laporan
              </Link>
            </div>
          </div>
        </section>

        {/* Right: Dompet Bebas Kamu 2x2 Tactile Grid */}
        <section
          aria-labelledby="live-card-dompet"
          className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="live-card-dompet"
                className="text-[16px] font-semibold tracking-tight text-foreground"
              >
                Dompet bebas kamu
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Bebas buat nama dompet apa saja &amp; bagi saldo sesuai kebutuhan
              </p>
            </div>
            <div className="flex items-center gap-2">
              {wallets.length > 4 && (
                <Link
                  href="/wallets"
                  className="text-[12px] font-semibold text-brand hover:underline"
                >
                  Lihat semua ({wallets.length})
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

          {visibleWallets.length === 0 ? (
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
              {visibleWallets.map((w, idx) => {
                const bal = Number(w.balance);
                const share =
                  positiveWalletSum > 0 && bal > 0
                    ? Math.round((bal / positiveWalletSum) * 100)
                    : 0;
                const accent = w.color || DEFAULT_WALLET_ACCENTS[idx % DEFAULT_WALLET_ACCENTS.length];
                const active = selectedWalletId === w.id;

                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWalletId(active ? null : w.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5 text-left transition-colors duration-150",
                      active
                        ? "border-brand bg-brand-subtle"
                        : "border-border bg-background/80 hover:bg-surface-subtle"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          style={{ backgroundColor: accent }}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold text-white"
                        >
                          {getMonogram(w.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-foreground">
                            {w.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {WALLET_TYPE_LABELS[w.type] ?? "Dompet bebas"}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground-secondary">
                        {share}%
                      </span>
                    </div>

                    <p
                      className={cn(
                        "text-[17px] font-semibold tabular-nums tracking-tight",
                        bal < 0 ? "text-expense" : "text-foreground"
                      )}
                    >
                      {formatCurrency(bal)}
                    </p>

                    <div className="h-[5px] w-full overflow-hidden rounded-full bg-border">
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(share, bal > 0 ? 4 : 0))}%`,
                          backgroundColor: accent,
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
      </div>

      {/* LOWER 3-COLUMN ROW */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Column 1: Arus Kas 6 Bulan */}
        <section
          aria-labelledby="live-card-arus-kas"
          className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-4 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="live-card-arus-kas"
                  className="text-[16px] font-semibold tracking-tight text-foreground"
                >
                  Arus kas 6 bulan
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Perbandingan pemasukan dan pengeluaran
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                  activeCashFlowPoint.surplus >= 0
                    ? "bg-[#D1FAE5] text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]"
                    : "bg-expense-bg text-expense"
                )}
              >
                {activeCashFlowPoint.period}{" "}
                {activeCashFlowPoint.surplus >= 0 ? "+" : ""}
                {formatCompactCurrency(activeCashFlowPoint.surplus)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#0F3D32] dark:bg-[#1F8A6B]" />
                  Pemasukan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#CBD5CF] dark:bg-[#2D333E]" />
                  Pengeluaran
                </span>
              </div>
              <span className="tabular-nums">
                {formatCompactCurrency(activeCashFlowPoint.income)} /{" "}
                {formatCompactCurrency(activeCashFlowPoint.expense)}
              </span>
            </div>
          </div>

          <div className="grid h-[196px] grid-cols-6 items-end gap-2 pt-2">
            {sixMonthSeries.map((point, index) => {
              const isSelected = index === selectedFlowIndex;
              const incH =
                point.income > 0
                  ? Math.max(12, Math.round((point.income / maxFlowBarValue) * 156))
                  : 4;
              const expH =
                point.expense > 0
                  ? Math.max(12, Math.round((point.expense / maxFlowBarValue) * 156))
                  : 4;

              return (
                <button
                  key={point.key}
                  type="button"
                  onClick={() => setSelectedFlowIndex(index)}
                  aria-pressed={isSelected}
                  aria-label={`${point.fullPeriod}: masuk ${formatCurrency(
                    point.income
                  )}, keluar ${formatCurrency(point.expense)}`}
                  className={cn(
                    "group flex h-full flex-col items-center justify-end gap-2 rounded-xl py-1 transition-colors duration-150",
                    isSelected ? "bg-background/70" : "hover:bg-background/40"
                  )}
                >
                  <div className="flex items-end gap-1">
                    <span
                      style={{ height: `${incH}px` }}
                      className={cn(
                        "w-3 rounded-t-[5px] transition-colors duration-150 sm:w-3.5",
                        isSelected
                          ? "bg-[#0F3D32] dark:bg-[#1F8A6B]"
                          : "bg-[#4C7A6D] group-hover:bg-[#0F3D32] dark:bg-[#165946] dark:group-hover:bg-[#1F8A6B]"
                      )}
                    />
                    <span
                      style={{ height: `${expH}px` }}
                      className="w-3 rounded-t-[5px] bg-[#CBD5CF] dark:bg-[#2D333E] sm:w-3.5"
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px]",
                      isSelected ? "font-bold text-brand" : "font-medium text-muted-foreground"
                    )}
                  >
                    {point.period}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-[12px]">
            <span className="font-medium text-muted-foreground">Rata-rata surplus</span>
            <span className="font-semibold tabular-nums text-income">
              {formatCompactCurrency(avgSurplus)} · {expenseComparisonText}
            </span>
          </div>
        </section>

        {/* Column 2: Anggaran & Target + Hutang & Piutang */}
        <div className="lg:col-span-4 min-w-0 flex flex-col gap-4">
          <section
            aria-labelledby="live-card-anggaran-target"
            className="flex-1 flex flex-col justify-between gap-3.5 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="live-card-anggaran-target"
                className="text-[16px] font-semibold tracking-tight text-foreground"
              >
                Anggaran &amp; target
              </h2>
              <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                {budgets.length + savings.length} aktif
              </span>
            </div>

            {combinedMeters.length === 0 ? (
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
                {combinedMeters.map((item) => (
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
            aria-labelledby="live-card-debts"
            className="flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/debts"
                id="live-card-debts"
                className="text-[15px] font-semibold tracking-tight text-foreground hover:underline"
              >
                Hutang &amp; piutang
              </Link>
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
            </div>

            {activeDebts.length === 0 ? (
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

        {/* Column 3: Aktivitas Terbaru (5 Monogram Rows + Search & Filter) */}
        <section
          aria-labelledby="live-card-mutasi"
          className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  id="live-card-mutasi"
                  className="text-[16px] font-semibold tracking-tight text-foreground"
                >
                  Aktivitas terbaru
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  {selectedWalletName
                    ? `Filter dompet: ${selectedWalletName}`
                    : `${filteredTransactions.length} mutasi tersinkron`}
                </p>
              </div>
              <Link
                href="/transactions"
                className="text-[12px] font-semibold text-brand hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative flex-1 min-w-[140px]">
                <label htmlFor="live-tx-search" className="sr-only">
                  Cari mutasi
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id="live-tx-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchQuery) setSearchQuery("");
                  }}
                  placeholder="Cari mutasi..."
                  className="h-8 w-full rounded-xl border border-border bg-background pl-8 pr-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none"
                />
              </div>

              <div
                role="group"
                aria-label="Filter jenis mutasi"
                className="inline-flex items-center rounded-xl border border-border bg-background p-0.5"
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
                        "rounded-[8px] px-2 py-1 text-[11px] transition-colors duration-150",
                        active
                          ? "bg-surface font-semibold text-brand border border-border"
                          : "font-medium text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-8 rounded-xl border border-border bg-surface-subtle px-2.5 text-[11px] font-semibold text-foreground hover:bg-surface-hover"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-start">
            {recentTransactions.length === 0 ? (
              <div className="flex flex-1 min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/70 px-4 py-6 text-center">
                <ArrowLeftRight
                  className="mb-2 h-5 w-5 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-[13px] font-semibold text-foreground">
                  Belum ada transaksi tercatat
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Catat transaksi pertamamu untuk melihat riwayat mutasi terbaru di sini.
                </p>
                <button
                  type="button"
                  onClick={() => setTxModalState({ open: true, defaultType: "expense" })}
                  className="mt-3 inline-flex items-center gap-1 rounded-xl bg-brand hover:bg-brand-hover px-3.5 py-2 text-[12px] font-semibold text-brand-foreground"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Catat Transaksi</span>
                </button>
              </div>
            ) : visibleTransactions.length === 0 ? (
              <div className="flex flex-1 min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/70 px-4 py-6 text-center">
                <p className="text-[13px] font-semibold text-foreground">
                  Tidak ada mutasi yang cocok
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Ubah kata kunci pencarian atau reset filter untuk melihat semua transaksi.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-3 rounded-xl bg-brand hover:bg-brand-hover px-3.5 py-1.5 text-[12px] font-semibold text-brand-foreground"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {visibleTransactions.map((tx) => {
                  const row = getTxPresentation(tx);
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-border/80 bg-background/75 px-3 py-2.5 transition-colors duration-150 hover:bg-surface-subtle"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                            row.badgeTone
                          )}
                        >
                          {row.monogram}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-foreground">
                            {row.title}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">{row.meta}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 text-[13px] font-semibold tabular-nums",
                          row.amountTone
                        )}
                      >
                        {row.formattedAmount}
                      </span>
                    </li>
                  );
                })}
              </ul>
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
