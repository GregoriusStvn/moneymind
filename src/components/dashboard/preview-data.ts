import type {
  ActivityRowItem,
  MonthlyCashFlowItem,
  UnifiedMeterItem,
} from "@/lib/dashboard/metrics";
import { formatCurrency } from "@/lib/format";

export type PeriodKey = "mei-2026" | "apr-2026";
export type PreviewViewMode = "ready" | "loading" | "error" | "empty";
export type PreviewTxType = "income" | "expense" | "transfer";

export interface PreviewWalletItem {
  id: string;
  abbr: string;
  name: string;
  shortName: string;
  typeLabel: string;
  balance: number;
  accent: string;
}

export interface PreviewTransactionItem {
  id: string;
  monogram: string;
  description: string;
  walletId: string;
  walletName: string;
  category: string;
  amount: number;
  type: PreviewTxType;
  dateLabel: string;
}

export interface PeriodSnapshot {
  label: string;
  deltaLabel: string;
  incomeTotal: number;
  expenseTotal: number;
  surplusTotal: number;
  savingsRatePct: number;
  expenseDeltaLabel: string;
  receivableTotal: number;
  payableTotal: number;
  wallets: PreviewWalletItem[];
  cashFlowSeries: MonthlyCashFlowItem[];
  meters: UnifiedMeterItem[];
  transactions: PreviewTransactionItem[];
}

export const PREVIEW_NAV_LINKS = [
  { label: "Ringkasan", href: "/preview", active: true },
  { label: "Dompet", href: "/wallets", active: false },
  { label: "Transaksi", href: "/transactions", active: false },
  { label: "Anggaran", href: "/budgets", active: false },
  { label: "Tabungan", href: "/savings", active: false },
  { label: "Hutang", href: "/debts", active: false },
  { label: "Laporan", href: "/reports", active: false },
] as const;

export const PERIOD_DATA: Record<PeriodKey, PeriodSnapshot> = {
  "mei-2026": {
    label: "Mei 2026",
    deltaLabel: "+10,9% bulan ini",
    incomeTotal: 14_800_000,
    expenseTotal: 9_380_000,
    surplusTotal: 5_420_000,
    savingsRatePct: 36.6,
    expenseDeltaLabel: "4,3% lebih hemat",
    receivableTotal: 2_900_000,
    payableTotal: 1_250_000,
    wallets: [
      {
        id: "bca",
        abbr: "BC",
        name: "Bank BCA",
        shortName: "BCA",
        typeLabel: "Rekening utama",
        balance: 18_800_000,
        accent: "#0F3D32",
      },
      {
        id: "darurat",
        abbr: "DD",
        name: "Dana Darurat",
        shortName: "Darurat",
        typeLabel: "Simpanan aman",
        balance: 18_000_000,
        accent: "#0D6E55",
      },
      {
        id: "gopay",
        abbr: "QR",
        name: "QRIS GoPay",
        shortName: "QRIS",
        typeLabel: "Belanja harian",
        balance: 4_200_000,
        accent: "#1D4ED8",
      },
      {
        id: "cash",
        abbr: "CH",
        name: "Cash Harian",
        shortName: "Cash",
        typeLabel: "Uang tunai",
        balance: 1_850_000,
        accent: "#B45309",
      },
    ],
    cashFlowSeries: [
      { key: "2025-12", period: "Des", fullPeriod: "Des 2025", income: 12_800_000, expense: 9_100_000, surplus: 3_700_000 },
      { key: "2026-01", period: "Jan", fullPeriod: "Jan 2026", income: 13_600_000, expense: 9_650_000, surplus: 3_950_000 },
      { key: "2026-02", period: "Feb", fullPeriod: "Feb 2026", income: 12_500_000, expense: 9_250_000, surplus: 3_250_000 },
      { key: "2026-03", period: "Mar", fullPeriod: "Mar 2026", income: 14_300_000, expense: 9_600_000, surplus: 4_700_000 },
      { key: "2026-04", period: "Apr", fullPeriod: "Apr 2026", income: 14_000_000, expense: 9_800_000, surplus: 4_200_000 },
      { key: "2026-05", period: "Mei", fullPeriod: "Mei 2026", income: 14_800_000, expense: 9_380_000, surplus: 5_420_000 },
    ],
    meters: [
      { id: "m-makan", label: "Makan & Harian (89%)", ratioText: "Rp 3,1 jt / 3,5 jt", pct: 89, barClass: "bg-[#D97706]" },
      { id: "m-tagihan", label: "Tagihan & Rumah (74%)", ratioText: "Rp 2,6 jt / 3,5 jt", pct: 74, barClass: "bg-[#0F3D32] dark:bg-[#22C58E]" },
      { id: "m-darurat", label: "Target Dana Darurat (75%)", ratioText: "Rp 18 jt / 24 jt", pct: 75, barClass: "bg-[#0D6E55] dark:bg-[#34D399]" },
      { id: "m-laptop", label: "Target Laptop Kerja (56%)", ratioText: "Rp 5,6 jt / 10 jt", pct: 56, barClass: "bg-[#1D4ED8] dark:bg-[#60A5FA]" },
    ],
    transactions: [
      { id: "t1", monogram: "GJ", description: "Gaji Bulanan", walletId: "bca", walletName: "Bank BCA", category: "Pemasukan", amount: 12_500_000, type: "income", dateLabel: "Hari ini" },
      { id: "t2", monogram: "BD", description: "Belanja Bahan Dapur", walletId: "gopay", walletName: "QRIS GoPay", category: "Makan", amount: 285_000, type: "expense", dateLabel: "Kemarin" },
      { id: "t3", monogram: "TF", description: "Top Up QRIS dari BCA", walletId: "bca", walletName: "BCA -> QRIS", category: "Transfer", amount: 1_500_000, type: "transfer", dateLabel: "2 hari lalu" },
      { id: "t4", monogram: "LI", description: "Listrik & Internet", walletId: "bca", walletName: "Bank BCA", category: "Tagihan", amount: 840_000, type: "expense", dateLabel: "3 hari lalu" },
      { id: "t5", monogram: "KM", description: "Kopi & Makan Siang", walletId: "cash", walletName: "Cash Harian", category: "Makan", amount: 68_000, type: "expense", dateLabel: "4 hari lalu" },
    ],
  },
  "apr-2026": {
    label: "Apr 2026",
    deltaLabel: "+8,1% bulan ini",
    incomeTotal: 14_000_000,
    expenseTotal: 9_800_000,
    surplusTotal: 4_200_000,
    savingsRatePct: 30,
    expenseDeltaLabel: "+2,1% vs Mar",
    receivableTotal: 2_400_000,
    payableTotal: 1_500_000,
    wallets: [
      { id: "bca", abbr: "BC", name: "Bank BCA", shortName: "BCA", typeLabel: "Rekening utama", balance: 16_950_000, accent: "#0F3D32" },
      { id: "darurat", abbr: "DD", name: "Dana Darurat", shortName: "Darurat", typeLabel: "Simpanan aman", balance: 16_500_000, accent: "#0D6E55" },
      { id: "gopay", abbr: "QR", name: "QRIS GoPay", shortName: "QRIS", typeLabel: "Belanja harian", balance: 3_600_000, accent: "#1D4ED8" },
      { id: "cash", abbr: "CH", name: "Cash Harian", shortName: "Cash", typeLabel: "Uang tunai", balance: 1_600_000, accent: "#B45309" },
    ],
    cashFlowSeries: [
      { key: "2025-11", period: "Nov", fullPeriod: "Nov 2025", income: 12_400_000, expense: 9_200_000, surplus: 3_200_000 },
      { key: "2025-12", period: "Des", fullPeriod: "Des 2025", income: 12_800_000, expense: 9_100_000, surplus: 3_700_000 },
      { key: "2026-01", period: "Jan", fullPeriod: "Jan 2026", income: 13_600_000, expense: 9_650_000, surplus: 3_950_000 },
      { key: "2026-02", period: "Feb", fullPeriod: "Feb 2026", income: 12_500_000, expense: 9_250_000, surplus: 3_250_000 },
      { key: "2026-03", period: "Mar", fullPeriod: "Mar 2026", income: 14_300_000, expense: 9_600_000, surplus: 4_700_000 },
      { key: "2026-04", period: "Apr", fullPeriod: "Apr 2026", income: 14_000_000, expense: 9_800_000, surplus: 4_200_000 },
    ],
    meters: [
      { id: "m-makan", label: "Makan & Harian (97%)", ratioText: "Rp 3,4 jt / 3,5 jt", pct: 97, barClass: "bg-[#D97706]" },
      { id: "m-tagihan", label: "Tagihan & Rumah (78%)", ratioText: "Rp 2,7 jt / 3,5 jt", pct: 78, barClass: "bg-[#0F3D32] dark:bg-[#22C58E]" },
      { id: "m-darurat", label: "Target Dana Darurat (69%)", ratioText: "Rp 16,5 jt / 24 jt", pct: 69, barClass: "bg-[#0D6E55] dark:bg-[#34D399]" },
      { id: "m-laptop", label: "Target Laptop Kerja (48%)", ratioText: "Rp 4,8 jt / 10 jt", pct: 48, barClass: "bg-[#1D4ED8] dark:bg-[#60A5FA]" },
    ],
    transactions: [
      { id: "a1", monogram: "GJ", description: "Gaji Bulanan", walletId: "bca", walletName: "Bank BCA", category: "Pemasukan", amount: 12_500_000, type: "income", dateLabel: "25 Apr" },
      { id: "a2", monogram: "SK", description: "Sewa & Kebersihan", walletId: "bca", walletName: "Bank BCA", category: "Tagihan", amount: 1_850_000, type: "expense", dateLabel: "27 Apr" },
      { id: "a3", monogram: "TF", description: "Isi Saldo QRIS", walletId: "bca", walletName: "BCA -> QRIS", category: "Transfer", amount: 1_200_000, type: "transfer", dateLabel: "28 Apr" },
      { id: "a4", monogram: "MK", description: "Makan Siang & Kopi", walletId: "gopay", walletName: "QRIS GoPay", category: "Makan", amount: 175_000, type: "expense", dateLabel: "29 Apr" },
      { id: "a5", monogram: "TR", description: "Komuter & Parkir", walletId: "cash", walletName: "Cash Harian", category: "Transport", amount: 95_000, type: "expense", dateLabel: "30 Apr" },
    ],
  },
};

export function formatPreviewTransactionRow(tx: PreviewTransactionItem): ActivityRowItem {
  const badgeTone =
    tx.type === "income"
      ? "bg-[#D1FAE5] text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]"
      : tx.type === "transfer"
        ? "bg-transfer-bg text-transfer"
        : tx.monogram === "LI"
          ? "bg-expense-bg text-expense"
          : tx.monogram === "BD"
            ? "bg-warning-bg text-warning"
            : "bg-surface-subtle text-muted-foreground";

  const amountTone =
    tx.type === "income"
      ? "text-income"
      : tx.type === "transfer"
        ? "text-transfer"
        : "text-foreground";

  const prefix = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";

  return {
    id: tx.id,
    monogram: tx.monogram,
    title: tx.description,
    meta: `${tx.walletName} · ${tx.category} · ${tx.dateLabel}`,
    formattedAmount: `${prefix}${formatCurrency(tx.amount)}`,
    badgeTone,
    amountTone,
  };
}
