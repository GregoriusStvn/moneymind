import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { HeroBalanceCard } from "../hero-balance-card";
import { WalletGridCard } from "../wallet-grid-card";
import { CashflowChartCard } from "../cashflow-chart-card";
import { BudgetDebtColumn } from "../budget-debt-column";
import { ActivityFeedCard } from "../activity-feed-card";

describe("Dashboard modular UI cards", () => {
  it("renders HeroBalanceCard totals and triggers transfer callback", () => {
    const onTransferClick = vi.fn();
    render(
      <HeroBalanceCard
        titleId="hero-test"
        totalBalance={4_250_000}
        walletCount={3}
        pillText="Mei 2026"
        surplusSummaryText="Surplus bersih Mei 2026: +Rp 1.250.000"
        periodLabel="Mei 2026"
        incomeTotal={3_000_000}
        expenseTotal={1_750_000}
        onTransferClick={onTransferClick}
      />
    );

    expect(screen.getByText("Total saldo aktif")).toBeInTheDocument();
    expect(screen.getByText("3 dompet bebas · Sync Cloud")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Transfer Dompet" }));
    expect(onTransferClick).toHaveBeenCalledTimes(1);
  });

  it("renders empty-wallet onboarding state and toggles active wallet selection", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <WalletGridCard
        titleId="wallet-test"
        subtitle="Dompet bebas"
        tiles={[]}
        totalWalletCount={0}
        selectedWalletId={null}
        onSelectWallet={onSelect}
      />
    );

    expect(screen.getByText("Akun baru mulai dari dompet kosong")).toBeInTheDocument();

    rerender(
      <WalletGridCard
        titleId="wallet-test"
        subtitle="Dompet bebas"
        tiles={[
          {
            id: "w-1",
            abbr: "BC",
            name: "Bank BCA",
            subtitle: "Rekening bank",
            balance: 2_500_000,
            sharePct: 100,
            accent: "#0F3D32",
          },
        ]}
        totalWalletCount={1}
        selectedWalletId={null}
        onSelectWallet={onSelect}
      />
    );

    const tileButton = screen.getByRole("button", { name: /Bank BCA/i });
    fireEvent.click(tileButton);
    expect(onSelect).toHaveBeenCalledWith("w-1");
  });

  it("allows selecting a month bar in CashflowChartCard", () => {
    const onSelectIndex = vi.fn();
    render(
      <CashflowChartCard
        titleId="cf-test"
        series={[
          { key: "2026-04", period: "Apr", fullPeriod: "Apr 2026", income: 4_000_000, expense: 2_000_000, surplus: 2_000_000 },
          { key: "2026-05", period: "Mei", fullPeriod: "Mei 2026", income: 5_000_000, expense: 2_500_000, surplus: 2_500_000 },
        ]}
        selectedIndex={1}
        onSelectIndex={onSelectIndex}
        summaryLabel="Rata-rata surplus"
        summaryValueText="Rp 2,3 jt"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Apr 2026/i }));
    expect(onSelectIndex).toHaveBeenCalledWith(0);
  });

  it("renders meters and debt ratio bar in BudgetDebtColumn", () => {
    render(
      <BudgetDebtColumn
        budgetTitleId="bud-test"
        debtTitleId="debt-test"
        meters={[
          {
            id: "m-1",
            label: "Makan (75%)",
            ratioText: "Rp 1,5 jt / 2 jt",
            pct: 75,
            barClass: "bg-[#0F3D32]",
          },
        ]}
        activeMetersCount={1}
        debtSummary={{
          activeCount: 2,
          receivableTotal: 600_000,
          payableTotal: 400_000,
          debtNet: 200_000,
          receivablePct: 60,
        }}
      />
    );

    expect(screen.getByRole("progressbar", { name: "Makan (75%)" })).toHaveAttribute(
      "aria-valuenow",
      "75"
    );
    expect(screen.getByText("Piutang")).toBeInTheDocument();
    expect(screen.getByText("Hutang")).toBeInTheDocument();
  });

  it("handles search input, type filter buttons, and reset action in ActivityFeedCard", () => {
    const onSearchChange = vi.fn();
    const onTxFilterChange = vi.fn();
    const onResetFilters = vi.fn();

    render(
      <ActivityFeedCard
        titleId="act-test"
        subtitle="1 mutasi tersinkron"
        rows={[]}
        totalUnfilteredCount={3}
        filterControls={{
          searchQuery: "kopi",
          onSearchChange,
          txFilter: "expense",
          onTxFilterChange,
          hasActiveFilter: true,
          onResetFilters,
        }}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Cari mutasi..."), {
      target: { value: "gaji" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("gaji");

    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
    expect(onTxFilterChange).toHaveBeenCalledWith("income");

    fireEvent.click(screen.getByRole("button", { name: "Reset Filter" }));
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
