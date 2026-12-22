import { describe, expect, it } from "vitest";
import type { Debt, SavingsGoal, Transaction, Wallet } from "@/types/database";
import {
  allocateCategoryCapsules,
  buildCombinedMeters,
  buildWalletTiles,
  computeAverageSurplus,
  computeDebtSummary,
  computeExpenseComparisonText,
  filterLiveTransactions,
  formatLiveTransactionRow,
  getMeterFillClass,
  getMonogram,
} from "../metrics";

const wallets: Wallet[] = [
  {
    id: "w-bca",
    user_id: "u-1",
    name: "Bank BCA",
    type: "bank",
    balance: 3_000_000,
    icon: "landmark",
    color: "#0F3D32",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "w-cash",
    user_id: "u-1",
    name: "Cash",
    type: "cash",
    balance: 1_000_000,
    icon: "banknote",
    color: "#B45309",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const sampleTransactions: Transaction[] = [
  {
    id: "tx-1",
    user_id: "u-1",
    type: "income",
    amount: 5_000_000,
    wallet_id: "w-bca",
    to_wallet_id: null,
    category_id: "c-1",
    note: "Gaji Utama",
    transaction_date: "2026-05-01",
    created_at: "2026-05-01T08:00:00Z",
    updated_at: "2026-05-01T08:00:00Z",
    wallet: { id: "w-bca", name: "Bank BCA", type: "bank", color: "#0F3D32", icon: "landmark" },
    category: { id: "c-1", name: "Gaji", type: "income", color: "#15803D", icon: "briefcase" },
  },
  {
    id: "tx-2",
    user_id: "u-1",
    type: "transfer",
    amount: 500_000,
    wallet_id: "w-bca",
    to_wallet_id: "w-cash",
    category_id: null,
    note: null,
    transaction_date: "2026-05-02",
    created_at: "2026-05-02T08:00:00Z",
    updated_at: "2026-05-02T08:00:00Z",
    wallet: { id: "w-bca", name: "Bank BCA", type: "bank", color: "#0F3D32", icon: "landmark" },
    to_wallet: { id: "w-cash", name: "Cash", type: "cash", color: "#B45309", icon: "banknote" },
  },
];

describe("dashboard metrics helpers", () => {
  it("allocates capsules summing cleanly to totalCapsules", () => {
    const result = allocateCategoryCapsules([500, 300, 150, 50], 32);
    expect(result.reduce((sum, n) => sum + n, 0)).toBe(32);
    expect(result.every((n) => n >= 1)).toBe(true);
    expect(allocateCategoryCapsules([], 32)).toEqual([]);
    expect(allocateCategoryCapsules([0, 0], 32)).toEqual([0, 0]);
  });

  it("extracts monograms from single-word, multi-word, and blank inputs", () => {
    expect(getMonogram("Bank BCA")).toBe("BB");
    expect(getMonogram("Cash")).toBe("CA");
    expect(getMonogram("   ")).toBe("MM");
  });

  it("selects severity colors at 80% warning and 100% danger thresholds", () => {
    expect(getMeterFillClass(105, "pine")).toContain("#DC2626");
    expect(getMeterFillClass(85, "pine")).toContain("#D97706");
    expect(getMeterFillClass(50, "botanical")).toContain("#0D6E55");
    expect(getMeterFillClass(50, "transfer")).toContain("#1D4ED8");
  });

  it("computes average surplus and month-over-month expense comparison", () => {
    expect(computeAverageSurplus([])).toBe(0);
    expect(computeAverageSurplus([{ surplus: 1_000_000 }, { surplus: 2_000_000 }])).toBe(
      1_500_000
    );

    expect(computeExpenseComparisonText(0, 1_000_000, "Mei 2026")).toBe(
      "Belum ada pengeluaran Mei 2026"
    );
    expect(computeExpenseComparisonText(800_000, 1_000_000, "Mei 2026")).toBe(
      "20% lebih hemat dari bln lalu"
    );
    expect(computeExpenseComparisonText(1_250_000, 1_000_000, "Mei 2026")).toBe(
      "+25% vs bln lalu"
    );
    expect(computeExpenseComparisonText(1_000_000, 1_000_000, "Mei 2026")).toBe(
      "Stabil vs bulan lalu"
    );
  });

  it("summarizes active debts while ignoring paid debts", () => {
    const debts: Debt[] = [
      {
        id: "d-1",
        user_id: "u-1",
        type: "receivable",
        person_name: "Andi",
        total_amount: 1_000_000,
        remaining_amount: 750_000,
        due_date: null,
        status: "partial",
        note: null,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "d-2",
        user_id: "u-1",
        type: "debt",
        person_name: "Budi",
        total_amount: 500_000,
        remaining_amount: 250_000,
        due_date: null,
        status: "unpaid",
        note: null,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "d-3",
        user_id: "u-1",
        type: "debt",
        person_name: "Lunas",
        total_amount: 900_000,
        remaining_amount: 0,
        due_date: null,
        status: "paid",
        note: null,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];

    expect(computeDebtSummary(debts)).toEqual({
      activeCount: 2,
      receivableTotal: 750_000,
      payableTotal: 250_000,
      debtNet: 500_000,
      receivablePct: 75,
    });
  });

  it("builds wallet tiles with share percentages and balanced combined meters", () => {
    const tiles = buildWalletTiles(wallets, 4);
    expect(tiles).toHaveLength(2);
    expect(tiles[0].sharePct).toBe(75);
    expect(tiles[1].sharePct).toBe(25);

    const savings: SavingsGoal[] = [
      {
        id: "s-1",
        user_id: "u-1",
        name: "Dana Darurat",
        target_amount: 10_000_000,
        current_amount: 5_000_000,
        deadline: null,
        color: "#0D6E55",
        icon: "piggy-bank",
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];

    const meters = buildCombinedMeters(
      [
        { id: "b-1", categoryId: "c-1", categoryName: "Makan", spent: 900_000, limit: 1_000_000 },
        { id: "b-2", categoryId: "c-2", categoryName: "Transport", spent: 200_000, limit: 1_000_000 },
        { id: "b-3", categoryId: "c-3", categoryName: "Tagihan", spent: 500_000, limit: 1_000_000 },
      ],
      savings
    );

    expect(meters).toHaveLength(4);
    expect(meters[0].label).toContain("Makan (90%)");
    expect(meters.some((m) => m.id === "sav-s-1")).toBe(true);
  });

  it("filters live transactions by type, wallet (source or destination), and search", () => {
    const byDestWallet = filterLiveTransactions(sampleTransactions, {
      txFilter: "all",
      selectedWalletId: "w-cash",
      searchQuery: "",
    });
    expect(byDestWallet.map((tx) => tx.id)).toEqual(["tx-2"]);

    const bySearch = filterLiveTransactions(sampleTransactions, {
      txFilter: "income",
      selectedWalletId: null,
      searchQuery: "gaji",
    });
    expect(bySearch.map((tx) => tx.id)).toEqual(["tx-1"]);

    const formattedTransfer = formatLiveTransactionRow(sampleTransactions[1]);
    expect(formattedTransfer.monogram).toBe("TF");
    expect(formattedTransfer.title).toBe("Bank BCA ke Cash");
  });
});
