"use client";

import React, { useMemo, useState } from "react";
import type { Category, Debt, SavingsGoal, Transaction, TransactionType, Wallet } from "@/types/database";
import {
  buildCombinedMeters,
  buildWalletTiles,
  computeAverageSurplus,
  computeDebtSummary,
  computeExpenseComparisonText,
  filterLiveTransactions,
  formatLiveTransactionRow,
  type LiveBudgetItem,
  type LiveCategoryBreakdown,
  type MonthlyCashFlowItem,
  type TxFilter,
} from "@/lib/dashboard/metrics";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { HeroBalanceCard } from "./hero-balance-card";
import { WalletGridCard } from "./wallet-grid-card";
import { CashflowChartCard } from "./cashflow-chart-card";
import { BudgetDebtColumn } from "./budget-debt-column";
import { ActivityFeedCard } from "./activity-feed-card";

export type { LiveBudgetItem, LiveCategoryBreakdown, MonthlyCashFlowItem };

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

  const savingsRatioPct =
    currentFlowPoint.income > 0
      ? Math.round((currentFlowPoint.surplus / currentFlowPoint.income) * 100)
      : 0;

  const avgSurplus = useMemo(() => computeAverageSurplus(sixMonthSeries), [sixMonthSeries]);
  const expenseComparisonText = useMemo(
    () => computeExpenseComparisonText(monthExpense, prevMonthExpense, monthLabel),
    [monthExpense, prevMonthExpense, monthLabel]
  );

  const debtSummary = useMemo(() => computeDebtSummary(debts), [debts]);
  const combinedMeters = useMemo(() => buildCombinedMeters(budgets, savings), [budgets, savings]);
  const walletTiles = useMemo(() => buildWalletTiles(wallets, 4), [wallets]);

  const filteredTransactions = useMemo(
    () =>
      filterLiveTransactions(recentTransactions, {
        txFilter,
        selectedWalletId,
        searchQuery,
      }),
    [recentTransactions, txFilter, selectedWalletId, searchQuery]
  );

  const activityRows = useMemo(
    () => filteredTransactions.slice(0, 5).map(formatLiveTransactionRow),
    [filteredTransactions]
  );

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

  const surplusSummaryText = `Surplus bersih ${monthLabel}: ${
    currentFlowPoint.surplus >= 0 ? "+" : ""
  }${formatCurrency(currentFlowPoint.surplus)}${
    currentFlowPoint.income > 0 ? ` (rasio tabungan ${savingsRatioPct}%)` : ""
  }`;

  return (
    <div className="space-y-4 overflow-x-hidden">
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <HeroBalanceCard
          titleId="live-card-saldo"
          totalBalance={totalBalance}
          walletCount={wallets.length}
          pillText={monthLabel}
          surplusSummaryText={surplusSummaryText}
          periodLabel={monthLabel}
          incomeTotal={currentFlowPoint.income}
          expenseTotal={currentFlowPoint.expense}
          onTransferClick={() => setTxModalState({ open: true, defaultType: "transfer" })}
        />

        <WalletGridCard
          titleId="live-card-dompet"
          subtitle="Bebas buat nama dompet apa saja & bagi saldo sesuai kebutuhan"
          tiles={walletTiles}
          totalWalletCount={wallets.length}
          selectedWalletId={selectedWalletId}
          onSelectWallet={setSelectedWalletId}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CashflowChartCard
          titleId="live-card-arus-kas"
          series={sixMonthSeries}
          selectedIndex={selectedFlowIndex}
          onSelectIndex={setSelectedFlowIndex}
          summaryLabel="Rata-rata surplus"
          summaryValueText={`${formatCompactCurrency(avgSurplus)} · ${expenseComparisonText}`}
          showHeaderRatio
        />

        <BudgetDebtColumn
          budgetTitleId="live-card-anggaran-target"
          debtTitleId="live-card-debts"
          meters={combinedMeters}
          activeMetersCount={budgets.length + savings.length}
          debtSummary={debtSummary}
          linkToDebts
        />

        <ActivityFeedCard
          titleId="live-card-mutasi"
          subtitle={
            selectedWalletName
              ? `Filter dompet: ${selectedWalletName}`
              : `${filteredTransactions.length} mutasi tersinkron`
          }
          rows={activityRows}
          totalUnfilteredCount={recentTransactions.length}
          filterControls={{
            searchQuery,
            onSearchChange: setSearchQuery,
            txFilter,
            onTxFilterChange: setTxFilter,
            hasActiveFilter,
            onResetFilters: resetAllFilters,
          }}
          onCreateFirstTx={() => setTxModalState({ open: true, defaultType: "expense" })}
        />
      </div>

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
