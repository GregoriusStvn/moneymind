"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/components/theme-provider";
import {
  computeAverageSurplus,
  type DashboardWalletTile,
  type DebtSummary,
} from "@/lib/dashboard/metrics";
import { formatCurrency } from "@/lib/format";
import { HeroBalanceCard } from "./hero-balance-card";
import { WalletGridCard } from "./wallet-grid-card";
import { CashflowChartCard } from "./cashflow-chart-card";
import { BudgetDebtColumn } from "./budget-debt-column";
import { ActivityFeedCard } from "./activity-feed-card";
import {
  PERIOD_DATA,
  formatPreviewTransactionRow,
  type PeriodKey,
  type PreviewTransactionItem,
  type PreviewViewMode,
  type PreviewWalletItem,
} from "./preview-data";
import { PreviewBottomNav, PreviewHeader, PreviewStateFallback } from "./preview-chrome";
import {
  PreviewModals,
  type PreviewTransactionPayload,
  type PreviewTransferPayload,
} from "./preview-modals";

export function BentoOverview() {
  const { resolvedTheme, setTheme, toggleTheme } = useTheme();

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("theme");
    if (param === "light" || param === "dark") {
      setTheme(param);
    }
  }, [setTheme]);

  const [period, setPeriod] = useState<PeriodKey>("mei-2026");
  const [viewMode, setViewMode] = useState<PreviewViewMode>("ready");
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [selectedFlowIndex, setSelectedFlowIndex] = useState<number>(5);
  const [activeModal, setActiveModal] = useState<"transaction" | "transfer" | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const [customWallets, setCustomWallets] = useState<Record<PeriodKey, PreviewWalletItem[]>>({
    "mei-2026": PERIOD_DATA["mei-2026"].wallets,
    "apr-2026": PERIOD_DATA["apr-2026"].wallets,
  });
  const [customTransactions, setCustomTransactions] = useState<
    Record<PeriodKey, PreviewTransactionItem[]>
  >({
    "mei-2026": PERIOD_DATA["mei-2026"].transactions,
    "apr-2026": PERIOD_DATA["apr-2026"].transactions,
  });

  useEffect(() => {
    if (!feedbackNotice) return;
    const timer = window.setTimeout(() => setFeedbackNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedbackNotice]);

  const snapshot = PERIOD_DATA[period];
  const wallets = customWallets[period];
  const transactions = customTransactions[period];

  const totalBalance = useMemo(
    () => wallets.reduce((sum, item) => sum + item.balance, 0),
    [wallets]
  );

  const walletTiles = useMemo<DashboardWalletTile[]>(
    () =>
      wallets.map((w) => ({
        id: w.id,
        abbr: w.abbr,
        name: w.name,
        subtitle: w.typeLabel,
        balance: w.balance,
        sharePct: totalBalance > 0 ? Math.round((w.balance / totalBalance) * 100) : 0,
        accent: w.accent,
      })),
    [wallets, totalBalance]
  );

  const debtSummary = useMemo<DebtSummary>(() => {
    const sum = snapshot.receivableTotal + snapshot.payableTotal;
    return {
      activeCount: 2,
      receivableTotal: snapshot.receivableTotal,
      payableTotal: snapshot.payableTotal,
      debtNet: snapshot.receivableTotal - snapshot.payableTotal,
      receivablePct: sum > 0 ? Math.round((snapshot.receivableTotal / sum) * 100) : 50,
    };
  }, [snapshot]);

  const avgSurplus = useMemo(
    () => computeAverageSurplus(snapshot.cashFlowSeries),
    [snapshot.cashFlowSeries]
  );

  const visibleRows = useMemo(() => {
    const filtered = selectedWalletId
      ? transactions.filter((tx) => tx.walletId === selectedWalletId)
      : transactions;
    return filtered.slice(0, 5).map(formatPreviewTransactionRow);
  }, [transactions, selectedWalletId]);

  function handlePeriodSwitch(next: PeriodKey) {
    setPeriod(next);
    setSelectedFlowIndex(5);
    setSelectedWalletId(null);
  }

  function handleSubmitTransaction(payload: PreviewTransactionPayload): string | null {
    if (!payload.description) return "Isi keterangan transaksi terlebih dahulu.";
    if (!payload.amount || payload.amount <= 0) return "Masukkan nominal lebih dari Rp 0.";

    const targetWallet = wallets.find((w) => w.id === payload.walletId) ?? wallets[0];
    const nextTx: PreviewTransactionItem = {
      id: `custom-${Date.now()}`,
      monogram: payload.description.slice(0, 2).toUpperCase(),
      description: payload.description,
      walletId: targetWallet.id,
      walletName: targetWallet.name,
      category: payload.type === "income" ? "Pemasukan" : payload.category,
      amount: payload.amount,
      type: payload.type,
      dateLabel: "Baru saja",
    };

    setCustomTransactions((prev) => ({
      ...prev,
      [period]: [nextTx, ...prev[period]],
    }));

    setCustomWallets((prev) => ({
      ...prev,
      [period]: prev[period].map((w) =>
        w.id === targetWallet.id
          ? {
              ...w,
              balance:
                payload.type === "income"
                  ? w.balance + payload.amount
                  : Math.max(0, w.balance - payload.amount),
            }
          : w
      ),
    }));

    setActiveModal(null);
    setViewMode("ready");
    setFeedbackNotice(`Transaksi "${payload.description}" tercatat di data contoh.`);
    return null;
  }

  function handleSubmitTransfer(payload: PreviewTransferPayload): string | null {
    if (payload.fromWalletId === payload.toWalletId) {
      return "Pilih dompet asal dan tujuan yang berbeda.";
    }
    if (!payload.amount || payload.amount <= 0) {
      return "Masukkan nominal transfer lebih dari Rp 0.";
    }

    const fromWallet = wallets.find((w) => w.id === payload.fromWalletId);
    const toWallet = wallets.find((w) => w.id === payload.toWalletId);
    if (!fromWallet || !toWallet) return "Dompet tidak ditemukan.";
    if (fromWallet.balance < payload.amount) {
      return `Saldo ${fromWallet.name} tidak mencukupi.`;
    }

    const nextTx: PreviewTransactionItem = {
      id: `trf-${Date.now()}`,
      monogram: "TF",
      description: `Transfer ke ${toWallet.shortName}`,
      walletId: fromWallet.id,
      walletName: `${fromWallet.shortName} -> ${toWallet.shortName}`,
      category: "Transfer",
      amount: payload.amount,
      type: "transfer",
      dateLabel: "Baru saja",
    };

    setCustomTransactions((prev) => ({
      ...prev,
      [period]: [nextTx, ...prev[period]],
    }));

    setCustomWallets((prev) => ({
      ...prev,
      [period]: prev[period].map((w) => {
        if (w.id === fromWallet.id) return { ...w, balance: w.balance - payload.amount };
        if (w.id === toWallet.id) return { ...w, balance: w.balance + payload.amount };
        return w;
      }),
    }));

    setActiveModal(null);
    setViewMode("ready");
    setFeedbackNotice(`Transfer ${formatCurrency(payload.amount)} selesai.`);
    return null;
  }

  const shortMonth = snapshot.label.split(" ")[0];
  const surplusSummaryText = `Surplus bersih ${shortMonth}: +${formatCurrency(
    snapshot.surplusTotal
  )} (rasio tabungan ${snapshot.savingsRatePct}%)`;

  return (
    <div className="mm-workspace min-h-dvh xl:h-[900px] xl:overflow-hidden overflow-x-clip flex flex-col bg-background text-foreground">
      <PreviewHeader
        period={period}
        periodLabel={snapshot.label}
        resolvedTheme={resolvedTheme}
        feedbackNotice={feedbackNotice}
        onPeriodSwitch={handlePeriodSwitch}
        onToggleTheme={toggleTheme}
        onOpenNewTransaction={() => setActiveModal("transaction")}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 min-h-0 px-4 pb-24 pt-3.5 sm:px-6 lg:px-7 lg:pb-5 lg:pt-4 flex flex-col gap-4">
        {viewMode !== "ready" ? (
          <PreviewStateFallback
            mode={viewMode}
            onRecover={() => setViewMode("ready")}
            onStartTransaction={() => {
              setViewMode("ready");
              setActiveModal("transaction");
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 xl:h-[292px] shrink-0">
              <HeroBalanceCard
                titleId="preview-saldo-title"
                balanceAsHeading
                totalBalance={totalBalance}
                walletCount={wallets.length}
                pillText={snapshot.deltaLabel}
                surplusSummaryText={surplusSummaryText}
                periodLabel={shortMonth}
                incomeTotal={snapshot.incomeTotal}
                expenseTotal={snapshot.expenseTotal}
                onTransferClick={() => setActiveModal("transfer")}
                compact
              />

              <WalletGridCard
                titleId="preview-dompet-title"
                subtitle="Bebas buat nama dompet apa saja & bagi saldo sesuai kebutuhan (mulai kosong untuk akun baru)"
                tiles={walletTiles}
                totalWalletCount={wallets.length}
                selectedWalletId={selectedWalletId}
                onSelectWallet={setSelectedWalletId}
                compact
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 xl:flex-1 xl:min-h-0">
              <CashflowChartCard
                titleId="preview-arus-kas-title"
                series={snapshot.cashFlowSeries}
                selectedIndex={selectedFlowIndex}
                onSelectIndex={setSelectedFlowIndex}
                summaryLabel="Rata-rata surplus bulanan"
                summaryValueText={`${formatCurrency(avgSurplus)} · ${snapshot.expenseDeltaLabel}`}
                maxBarHeight={168}
                fullHeight
              />

              <BudgetDebtColumn
                budgetTitleId="preview-anggaran-title"
                debtTitleId="preview-debts-title"
                meters={snapshot.meters}
                activeMetersCount={snapshot.meters.length}
                debtSummary={debtSummary}
                fullHeight
              />

              <ActivityFeedCard
                titleId="preview-aktivitas-title"
                subtitle={
                  selectedWalletId
                    ? "Filter dompet aktif"
                    : `${visibleRows.length} mutasi terakhir tersinkron`
                }
                rows={visibleRows}
                totalUnfilteredCount={transactions.length}
                headerAction={selectedWalletId ? "reset" : "link"}
                onHeaderReset={() => setSelectedWalletId(null)}
                fullHeight
              />
            </div>
          </>
        )}
      </main>

      <PreviewBottomNav onOpenNewTransaction={() => setActiveModal("transaction")} />

      <PreviewModals
        activeModal={activeModal}
        wallets={wallets}
        onClose={() => setActiveModal(null)}
        onSubmitTransaction={handleSubmitTransaction}
        onSubmitTransfer={handleSubmitTransfer}
      />
    </div>
  );
}
