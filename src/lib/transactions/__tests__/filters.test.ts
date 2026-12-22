import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/database";
import { filterTransactions, summarizeTransactions } from "../filters";

const sample: Transaction[] = [
  {
    id: "tx-1",
    user_id: "u-1",
    type: "income",
    amount: 4_000_000,
    wallet_id: "w-bca",
    to_wallet_id: null,
    category_id: "c-salary",
    note: "Gaji Maret",
    transaction_date: "2026-03-01",
    created_at: "2026-03-01T08:00:00Z",
    updated_at: "2026-03-01T08:00:00Z",
    wallet: { id: "w-bca", name: "BCA", type: "bank", color: "#0F3D32", icon: "landmark" },
    category: { id: "c-salary", name: "Gaji", type: "income", color: "#15803D", icon: "briefcase" },
  },
  {
    id: "tx-2",
    user_id: "u-1",
    type: "expense",
    amount: 75_000,
    wallet_id: "w-qris",
    to_wallet_id: null,
    category_id: "c-food",
    note: "Kopi susu",
    transaction_date: "2026-03-05",
    created_at: "2026-03-05T12:00:00Z",
    updated_at: "2026-03-05T12:00:00Z",
    wallet: { id: "w-qris", name: "QRIS GoPay", type: "qris", color: "#1D4ED8", icon: "qr-code" },
    category: { id: "c-food", name: "Makanan", type: "expense", color: "#B91C1C", icon: "utensils" },
  },
  {
    id: "tx-3",
    user_id: "u-1",
    type: "transfer",
    amount: 500_000,
    wallet_id: "w-bca",
    to_wallet_id: "w-qris",
    category_id: null,
    note: "Top up harian",
    transaction_date: "2026-03-06",
    created_at: "2026-03-06T12:00:00Z",
    updated_at: "2026-03-06T12:00:00Z",
    wallet: { id: "w-bca", name: "BCA", type: "bank", color: "#0F3D32", icon: "landmark" },
    to_wallet: { id: "w-qris", name: "QRIS GoPay", type: "qris", color: "#1D4ED8", icon: "qr-code" },
  },
];

describe("transaction filters and summary", () => {
  it("filters by search, category, wallet, type, and date bounds", () => {
    const byWallet = filterTransactions(sample, {
      search: "",
      typeFilter: "all",
      walletFilter: "w-qris",
      categoryFilter: "all",
      startDate: "",
      endDate: "",
    });
    expect(byWallet.map((t) => t.id)).toEqual(["tx-2", "tx-3"]);

    const bySearchAndDate = filterTransactions(sample, {
      search: "kopi",
      typeFilter: "expense",
      walletFilter: "all",
      categoryFilter: "c-food",
      startDate: "2026-03-01",
      endDate: "2026-03-05",
    });
    expect(bySearchAndDate.map((t) => t.id)).toEqual(["tx-2"]);
  });

  it("summarizes income, expense, and net while excluding transfers from net", () => {
    expect(summarizeTransactions(sample)).toEqual({
      income: 4_000_000,
      expense: 75_000,
      net: 3_925_000,
    });
  });
});
