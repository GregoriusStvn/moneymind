import { describe, expect, it } from "vitest";
import type { Transaction, Wallet } from "@/types/database";
import {
  buildExcelSheets,
  buildReportCsv,
  escapeCsvCell,
  filterReportTransactions,
  getMonthRange,
  getPresetDateRange,
  getTransactionTypeLabel,
  summarizeReportTransactions,
} from "../export";

const sampleWallets: Wallet[] = [
  {
    id: "w-1",
    user_id: "u-1",
    name: "BCA Utama",
    type: "bank",
    balance: 1_500_000,
    icon: "landmark",
    color: "#0F3D32",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "w-archived",
    user_id: "u-1",
    name: "Dompet Lama",
    type: "cash",
    balance: 50_000,
    icon: "banknote",
    color: "#15803D",
    is_archived: true,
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
    wallet_id: "w-1",
    to_wallet_id: null,
    category_id: "cat-1",
    note: "Gaji bulanan",
    transaction_date: "2026-03-01",
    created_at: "2026-03-01T09:00:00Z",
    updated_at: "2026-03-01T09:00:00Z",
    wallet: { id: "w-1", name: "BCA Utama", type: "bank", color: "#0F3D32", icon: "landmark" },
    category: { id: "cat-1", name: "Gaji", type: "income", icon: "briefcase", color: "#15803D" },
  },
  {
    id: "tx-2",
    user_id: "u-1",
    type: "expense",
    amount: 120_000,
    wallet_id: "w-1",
    to_wallet_id: null,
    category_id: "cat-2",
    note: '=SUM(A1:A2), "makan"',
    transaction_date: "2026-03-10",
    created_at: "2026-03-10T12:00:00Z",
    updated_at: "2026-03-10T12:00:00Z",
    wallet: { id: "w-1", name: "BCA Utama", type: "bank", color: "#0F3D32", icon: "landmark" },
    category: { id: "cat-2", name: "Makanan", type: "expense", icon: "utensils", color: "#B91C1C" },
  },
  {
    id: "tx-3",
    user_id: "u-1",
    type: "transfer",
    amount: 300_000,
    wallet_id: "w-1",
    to_wallet_id: "w-2",
    category_id: null,
    note: "Isi QRIS",
    transaction_date: "2026-02-15",
    created_at: "2026-02-15T10:00:00Z",
    updated_at: "2026-02-15T10:00:00Z",
    wallet: { id: "w-1", name: "BCA Utama", type: "bank", color: "#0F3D32", icon: "landmark" },
    to_wallet: { id: "w-2", name: "QRIS", type: "qris", color: "#0284C7", icon: "qr-code" },
  },
];

describe("report date helpers", () => {
  it("computes month boundaries including leap years", () => {
    const feb2024 = getMonthRange(0, new Date(2024, 1, 14));
    expect(feb2024).toEqual({ start: "2024-02-01", end: "2024-02-29" });

    const prevMonth = getMonthRange(-1, new Date(2026, 0, 15));
    expect(prevMonth).toEqual({ start: "2025-12-01", end: "2025-12-31" });
  });

  it("computes preset ranges deterministically", () => {
    const ref = new Date(2026, 2, 18); // 18 Mar 2026
    expect(getPresetDateRange("this-month", ref)).toEqual({
      start: "2026-03-01",
      end: "2026-03-31",
    });
    expect(getPresetDateRange("last-month", ref)).toEqual({
      start: "2026-02-01",
      end: "2026-02-28",
    });
    expect(getPresetDateRange("last-3", ref)).toEqual({
      start: "2026-01-01",
      end: "2026-03-31",
    });
    expect(getPresetDateRange("this-year", ref)).toEqual({
      start: "2026-01-01",
      end: "2026-12-31",
    });
    expect(getPresetDateRange("all", ref)).toEqual({ start: "", end: "" });
  });
});

describe("report filtering & summarization", () => {
  it("filters by date range, type, and source/destination wallet", () => {
    const marchOnly = filterReportTransactions(sampleTransactions, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
      walletId: "all",
      typeFilter: "all",
    });
    expect(marchOnly.map((t) => t.id)).toEqual(["tx-1", "tx-2"]);

    const destWalletMatch = filterReportTransactions(sampleTransactions, {
      startDate: "",
      endDate: "",
      walletId: "w-2",
      typeFilter: "transfer",
    });
    expect(destWalletMatch.map((t) => t.id)).toEqual(["tx-3"]);
  });

  it("summarizes income, expense, transfer, and net cashflow", () => {
    expect(summarizeReportTransactions(sampleTransactions)).toEqual({
      income: 5_000_000,
      expense: 120_000,
      transfer: 300_000,
      net: 4_880_000,
    });
  });

  it("maps transaction types to Indonesian labels", () => {
    expect(getTransactionTypeLabel("income")).toBe("Pemasukan");
    expect(getTransactionTypeLabel("expense")).toBe("Pengeluaran");
    expect(getTransactionTypeLabel("transfer")).toBe("Transfer");
  });
});

describe("CSV and Excel export builders", () => {
  it("neutralizes spreadsheet formula injection and escapes quotes/commas", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+1+2")).toBe("'+1+2");
    expect(escapeCsvCell('Catatan, "penting"')).toBe('"Catatan, ""penting"""');
    expect(escapeCsvCell(250000)).toBe("250000");
  });

  it("builds a UTF-8 BOM CSV with escaped values", () => {
    const csv = buildReportCsv(sampleTransactions);
    expect(csv.startsWith("\uFEFFTanggal,Tipe,Kategori,Dompet,Tujuan Transfer,Nominal (IDR),Catatan")).toBe(true);
    expect(csv).toContain("\"'=SUM(A1:A2), \"\"makan\"\"\"");
    expect(csv).toContain("2026-02-15,Transfer,Transfer,BCA Utama,QRIS,300000,Isi QRIS");
  });

  it("builds Ringkasan and Rincian Transaksi sheets excluding archived wallets", () => {
    const summary = summarizeReportTransactions(sampleTransactions);
    const sheets = buildExcelSheets({
      transactions: sampleTransactions,
      wallets: sampleWallets,
      userName: "Raka Pratama",
      startDate: "2026-03-01",
      endDate: "2026-03-31",
      summary,
    });

    expect(sheets).toHaveLength(2);
    expect(sheets[0].sheet).toBe("Ringkasan");
    expect(sheets[1].sheet).toBe("Rincian Transaksi");

    // Ringkasan should include active wallet BCA Utama and exclude archived Dompet Lama
    const summaryData = "data" in sheets[0] ? sheets[0].data : [];
    const serialized = JSON.stringify(summaryData);
    expect(serialized).toContain("BCA Utama");
    expect(serialized).not.toContain("Dompet Lama");

    // Rincian Transaksi has 1 header row + 3 transaction rows
    const txData = "data" in sheets[1] ? sheets[1].data : [];
    expect(txData).toHaveLength(4);
  });
});
