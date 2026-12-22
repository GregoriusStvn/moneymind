import type { Debt, SavingsGoal, Transaction, TransactionType, Wallet } from "@/types/database";
import { formatCompactCurrency, formatCurrency, formatDate } from "@/lib/format";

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

export interface UnifiedMeterItem {
  id: string;
  label: string;
  ratioText: string;
  pct: number;
  barClass: string;
}

export interface DashboardWalletTile {
  id: string;
  abbr: string;
  name: string;
  subtitle: string;
  balance: number;
  sharePct: number;
  accent: string;
}

export interface ActivityRowItem {
  id: string;
  monogram: string;
  title: string;
  meta: string;
  formattedAmount: string;
  badgeTone: string;
  amountTone: string;
}

export interface DebtSummary {
  activeCount: number;
  receivableTotal: number;
  payableTotal: number;
  debtNet: number;
  receivablePct: number;
}

export type TxFilter = "all" | TransactionType;

export const CAPSULE_HUES = ["#0F3D32", "#0D6E55", "#1D4ED8", "#B45309"] as const;
export const TOTAL_CAPSULES = 32;
export const DEFAULT_WALLET_ACCENTS = ["#0F3D32", "#0D6E55", "#1D4ED8", "#B45309"] as const;

export const WALLET_TYPE_LABELS: Record<Wallet["type"], string> = {
  cash: "Uang tunai",
  bank: "Rekening bank",
  qris: "Dompet QRIS",
  other: "Dompet bebas",
};

export function allocateCategoryCapsules(
  amounts: number[],
  totalCapsules = TOTAL_CAPSULES
): number[] {
  const total = amounts.reduce((sum, v) => sum + v, 0);
  if (total <= 0 || amounts.length === 0) return amounts.map(() => 0);

  const exact = amounts.map((v) => (v / total) * totalCapsules);
  const floors = exact.map((e, i) => (amounts[i] > 0 ? Math.max(1, Math.floor(e)) : 0));
  let diff = totalCapsules - floors.reduce((sum, c) => sum + c, 0);

  if (diff > 0) {
    const order = exact
      .map((e, idx) => ({ idx, rem: e - Math.floor(e) }))
      .sort((a, b) => b.rem - a.rem);
    let ptr = 0;
    while (diff > 0 && order.length > 0) {
      floors[order[ptr % order.length].idx] += 1;
      diff -= 1;
      ptr += 1;
    }
  } else if (diff < 0) {
    const order = floors
      .map((c, idx) => ({ idx, c }))
      .sort((a, b) => b.c - a.c);
    let ptr = 0;
    while (diff < 0 && order.length > 0) {
      const targetIdx = order[ptr % order.length].idx;
      if (floors[targetIdx] > 1) {
        floors[targetIdx] -= 1;
        diff += 1;
      }
      ptr += 1;
      if (ptr > 64) break;
    }
  }

  return floors;
}

export function getMonogram(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return (text.trim().slice(0, 2) || "MM").toUpperCase();
}

export function getMeterFillClass(
  pct: number,
  fallback: "pine" | "botanical" | "transfer"
): string {
  if (pct >= 100) return "bg-[#DC2626] dark:bg-[#F87171]";
  if (pct >= 80) return "bg-[#D97706] dark:bg-[#FBBF24]";
  if (fallback === "botanical") return "bg-[#0D6E55] dark:bg-[#34D399]";
  if (fallback === "transfer") return "bg-[#1D4ED8] dark:bg-[#60A5FA]";
  return "bg-[#0F3D32] dark:bg-[#22C58E]";
}

export function computeAverageSurplus(
  series: Pick<MonthlyCashFlowItem, "surplus">[]
): number {
  if (series.length === 0) return 0;
  const total = series.reduce((sum, point) => sum + point.surplus, 0);
  return Math.round(total / series.length);
}

export function computeExpenseComparisonText(
  monthExpense: number,
  prevMonthExpense: number,
  monthLabel: string
): string {
  if (monthExpense === 0) return `Belum ada pengeluaran ${monthLabel}`;
  if (prevMonthExpense <= 0) return `Periode ${monthLabel}`;
  const diffPct = Math.round(((monthExpense - prevMonthExpense) / prevMonthExpense) * 100);
  if (diffPct < 0) return `${Math.abs(diffPct)}% lebih hemat dari bln lalu`;
  if (diffPct > 0) return `+${diffPct}% vs bln lalu`;
  return "Stabil vs bulan lalu";
}

export function computeDebtSummary(debts: Debt[]): DebtSummary {
  const activeDebts = debts.filter((d) => d.status !== "paid");
  const receivableTotal = activeDebts
    .filter((d) => d.type === "receivable")
    .reduce((sum, d) => sum + Number(d.remaining_amount), 0);
  const payableTotal = activeDebts
    .filter((d) => d.type === "debt")
    .reduce((sum, d) => sum + Number(d.remaining_amount), 0);
  const debtSum = receivableTotal + payableTotal;

  return {
    activeCount: activeDebts.length,
    receivableTotal,
    payableTotal,
    debtNet: receivableTotal - payableTotal,
    receivablePct: debtSum > 0 ? Math.round((receivableTotal / debtSum) * 100) : 50,
  };
}

export function buildCombinedMeters(
  budgets: LiveBudgetItem[],
  savings: SavingsGoal[]
): UnifiedMeterItem[] {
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
}

export function buildWalletTiles(wallets: Wallet[], maxVisible = 4): DashboardWalletTile[] {
  const positiveSum = wallets.reduce((sum, w) => sum + Math.max(0, Number(w.balance)), 0);
  return wallets.slice(0, maxVisible).map((wallet, idx) => {
    const balance = Number(wallet.balance);
    const sharePct =
      positiveSum > 0 && balance > 0 ? Math.round((balance / positiveSum) * 100) : 0;
    return {
      id: wallet.id,
      abbr: getMonogram(wallet.name),
      name: wallet.name,
      subtitle: WALLET_TYPE_LABELS[wallet.type] ?? "Dompet bebas",
      balance,
      sharePct,
      accent: wallet.color || DEFAULT_WALLET_ACCENTS[idx % DEFAULT_WALLET_ACCENTS.length],
    };
  });
}

export function filterLiveTransactions(
  transactions: Transaction[],
  options: {
    txFilter: TxFilter;
    selectedWalletId: string | null;
    searchQuery: string;
  }
): Transaction[] {
  const query = options.searchQuery.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (options.txFilter !== "all" && tx.type !== options.txFilter) return false;
    if (
      options.selectedWalletId &&
      tx.wallet_id !== options.selectedWalletId &&
      tx.to_wallet_id !== options.selectedWalletId
    ) {
      return false;
    }
    if (query) {
      const hay = `${tx.note ?? ""} ${tx.wallet?.name ?? ""} ${tx.to_wallet?.name ?? ""} ${
        tx.category?.name ?? ""
      }`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function formatLiveTransactionRow(tx: Transaction): ActivityRowItem {
  const title =
    tx.type === "transfer"
      ? `${tx.wallet?.name ?? "Dompet"} ke ${tx.to_wallet?.name ?? "Tujuan"}`
      : tx.note?.trim() || tx.category?.name || "Tanpa Kategori";

  const meta =
    tx.type === "transfer"
      ? `${tx.wallet?.name ?? "-"} -> ${tx.to_wallet?.name ?? "-"} · ${formatDate(tx.transaction_date)}`
      : `${tx.wallet?.name ?? "-"} · ${tx.category?.name || "Umum"} · ${formatDate(tx.transaction_date)}`;

  const amountPrefix = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";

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
    id: tx.id,
    monogram: tx.type === "transfer" ? "TF" : getMonogram(title),
    title,
    meta,
    formattedAmount: `${amountPrefix}${formatCurrency(Number(tx.amount))}`,
    badgeTone,
    amountTone,
  };
}
