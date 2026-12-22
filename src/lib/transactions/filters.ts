import type { Transaction, TransactionType } from "@/types/database";

export interface TransactionFilterState {
  search: string;
  typeFilter: "all" | TransactionType;
  walletFilter: string;
  categoryFilter: string;
  startDate: string;
  endDate: string;
}

export interface TransactionSummary {
  income: number;
  expense: number;
  net: number;
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilterState
): Transaction[] {
  const query = filters.search.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (filters.typeFilter !== "all" && tx.type !== filters.typeFilter) return false;
    if (
      filters.walletFilter !== "all" &&
      tx.wallet_id !== filters.walletFilter &&
      tx.to_wallet_id !== filters.walletFilter
    ) {
      return false;
    }
    if (filters.categoryFilter !== "all" && tx.category_id !== filters.categoryFilter) {
      return false;
    }
    if (filters.startDate && tx.transaction_date < filters.startDate) return false;
    if (filters.endDate && tx.transaction_date > filters.endDate) return false;
    if (query) {
      const haystack = [
        tx.note,
        tx.category?.name,
        tx.wallet?.name,
        tx.to_wallet?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function summarizeTransactions(transactions: Transaction[]): TransactionSummary {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += Number(tx.amount);
    else if (tx.type === "expense") expense += Number(tx.amount);
  }
  return { income, expense, net: income - expense };
}
