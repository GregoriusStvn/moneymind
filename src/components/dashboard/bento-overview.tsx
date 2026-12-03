"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowUpDown,
  CreditCard,
  ListFilter,
  Moon,
  PieChart,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Sun,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type PeriodKey = "mei-2026" | "apr-2026";
type TxType = "income" | "expense" | "transfer";
type TxFilter = "all" | TxType;
type ViewMode = "ready" | "loading" | "error" | "empty";

interface WalletItem {
  id: string;
  name: string;
  shortName: string;
  typeLabel: string;
  balance: number;
  matrixLevels: [number, number, number, number, number, number];
}

interface CashFlowPoint {
  period: string;
  fullPeriod: string;
  income: number;
  expense: number;
  surplus: number;
}

interface CategorySlice {
  id: string;
  name: string;
  amount: number;
  sharePct: number;
  capsules: number;
  color: string;
}

interface BudgetRow {
  id: string;
  category: string;
  spent: number;
  limit: number;
}

interface SavingGoal {
  id: string;
  name: string;
  current: number;
  target: number;
}

interface TransactionItem {
  id: string;
  description: string;
  walletId: string;
  walletName: string;
  category: string;
  amount: number;
  type: TxType;
  status: "Selesai" | "Terjadwal";
  dateLabel: string;
}

interface PeriodSnapshot {
  label: string;
  dateCaption: string;
  totalDeltaLabel: string;
  cashFlowSummary: {
    surplus: number;
    income: number;
    expense: number;
  };
  expenseDeltaLabel: string;
  receivableTotal: number;
  receivableCount: number;
  payableTotal: number;
  payableCount: number;
  wallets: WalletItem[];
  cashFlowSeries: CashFlowPoint[];
  categories: CategorySlice[];
  budgets: BudgetRow[];
  savings: SavingGoal[];
  transactions: TransactionItem[];
}

const PERIOD_DATA: Record<PeriodKey, PeriodSnapshot> = {
  "mei-2026": {
    label: "Mei 2026",
    dateCaption: "Kamis, 14 Mei 2026 · 4 dompet bebas aktif",
    totalDeltaLabel: "+Rp 4,2 jt (+10,9%) vs Apr",
    cashFlowSummary: {
      surplus: 5_420_000,
      income: 14_800_000,
      expense: 9_380_000,
    },
    expenseDeltaLabel: "-4,3% lebih hemat dari Apr",
    receivableTotal: 2_900_000,
    receivableCount: 2,
    payableTotal: 1_250_000,
    payableCount: 1,
    wallets: [
      {
        id: "bca",
        name: "Bank BCA",
        shortName: "BCA",
        typeLabel: "Rekening",
        balance: 18_800_000,
        matrixLevels: [2, 3, 3, 2, 3, 3],
      },
      {
        id: "darurat",
        name: "Dana Darurat",
        shortName: "Darurat",
        typeLabel: "Cadangan",
        balance: 18_000_000,
        matrixLevels: [2, 2, 2, 3, 3, 3],
      },
      {
        id: "gopay",
        name: "QRIS GoPay",
        shortName: "QRIS",
        typeLabel: "E-Wallet",
        balance: 4_200_000,
        matrixLevels: [1, 2, 1, 2, 1, 2],
      },
      {
        id: "cash",
        name: "Cash",
        shortName: "Cash",
        typeLabel: "Tunai",
        balance: 1_850_000,
        matrixLevels: [1, 0, 1, 1, 0, 1],
      },
    ],
    cashFlowSeries: [
      { period: "Des", fullPeriod: "Des 2025", income: 13_200_000, expense: 9_400_000, surplus: 3_800_000 },
      { period: "Jan", fullPeriod: "Jan 2026", income: 13_800_000, expense: 9_650_000, surplus: 4_150_000 },
      { period: "Feb", fullPeriod: "Feb 2026", income: 12_900_000, expense: 9_350_000, surplus: 3_550_000 },
      { period: "Mar", fullPeriod: "Mar 2026", income: 14_500_000, expense: 9_600_000, surplus: 4_900_000 },
      { period: "Apr", fullPeriod: "Apr 2026", income: 14_400_000, expense: 9_800_000, surplus: 4_600_000 },
      { period: "Mei", fullPeriod: "Mei 2026", income: 14_800_000, expense: 9_380_000, surplus: 5_420_000 },
    ],
    categories: [
      { id: "makan", name: "Makan & Harian", amount: 4_127_000, sharePct: 44, capsules: 14, color: "#2563EB" },
      { id: "tagihan", name: "Tagihan & Rumah", amount: 2_626_000, sharePct: 28, capsules: 9, color: "#818CF8" },
      { id: "transport", name: "Transportasi", amount: 1_501_000, sharePct: 16, capsules: 5, color: "#60A5FA" },
      { id: "lainnya", name: "Lainnya", amount: 1_126_000, sharePct: 12, capsules: 4, color: "#65A30D" },
    ],
    budgets: [
      { id: "b-makan", category: "Makan & Harian", spent: 3_100_000, limit: 3_500_000 },
      { id: "b-tagihan", category: "Tagihan & Rumah", spent: 2_600_000, limit: 3_500_000 },
      { id: "b-transport", category: "Transportasi", spent: 1_500_000, limit: 2_500_000 },
    ],
    savings: [
      { id: "s-darurat", name: "Dana Darurat 6 Bulan", current: 18_000_000, target: 24_000_000 },
      { id: "s-laptop", name: "Laptop Kerja", current: 5_600_000, target: 10_000_000 },
      { id: "s-liburan", name: "Liburan Keluarga", current: 2_800_000, target: 6_000_000 },
    ],
    transactions: [
      {
        id: "t1",
        description: "Gaji Bulanan",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Pemasukan",
        amount: 12_500_000,
        type: "income",
        status: "Selesai",
        dateLabel: "12 Mei",
      },
      {
        id: "t2",
        description: "Belanja Bahan Dapur",
        walletId: "gopay",
        walletName: "QRIS GoPay",
        category: "Makan & Harian",
        amount: 285_000,
        type: "expense",
        status: "Selesai",
        dateLabel: "13 Mei",
      },
      {
        id: "t3",
        description: "Top Up QRIS dari BCA",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Transfer",
        amount: 1_500_000,
        type: "transfer",
        status: "Selesai",
        dateLabel: "13 Mei",
      },
      {
        id: "t4",
        description: "Listrik & Internet Rumah",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Tagihan & Rumah",
        amount: 840_000,
        type: "expense",
        status: "Terjadwal",
        dateLabel: "14 Mei",
      },
      {
        id: "t5",
        description: "Komuter & Parkir Harian",
        walletId: "cash",
        walletName: "Cash",
        category: "Transportasi",
        amount: 95_000,
        type: "expense",
        status: "Selesai",
        dateLabel: "11 Mei",
      },
      {
        id: "t6",
        description: "Proyek Desain Lepas",
        walletId: "darurat",
        walletName: "Dana Darurat",
        category: "Pemasukan",
        amount: 2_300_000,
        type: "income",
        status: "Selesai",
        dateLabel: "10 Mei",
      },
    ],
  },
  "apr-2026": {
    label: "Apr 2026",
    dateCaption: "Kamis, 30 Apr 2026 · Arsip akhir bulan",
    totalDeltaLabel: "+Rp 2,9 jt (+8,1%) vs Mar",
    cashFlowSummary: {
      surplus: 4_600_000,
      income: 14_400_000,
      expense: 9_800_000,
    },
    expenseDeltaLabel: "+2,1% lebih tinggi dari Mar",
    receivableTotal: 2_400_000,
    receivableCount: 2,
    payableTotal: 1_500_000,
    payableCount: 1,
    wallets: [
      {
        id: "bca",
        name: "Bank BCA",
        shortName: "BCA",
        typeLabel: "Rekening",
        balance: 16_950_000,
        matrixLevels: [2, 2, 3, 2, 2, 3],
      },
      {
        id: "darurat",
        name: "Dana Darurat",
        shortName: "Darurat",
        typeLabel: "Cadangan",
        balance: 16_500_000,
        matrixLevels: [2, 2, 2, 2, 3, 2],
      },
      {
        id: "gopay",
        name: "QRIS GoPay",
        shortName: "QRIS",
        typeLabel: "E-Wallet",
        balance: 3_600_000,
        matrixLevels: [1, 1, 2, 1, 2, 1],
      },
      {
        id: "cash",
        name: "Cash",
        shortName: "Cash",
        typeLabel: "Tunai",
        balance: 1_600_000,
        matrixLevels: [1, 1, 0, 1, 1, 0],
      },
    ],
    cashFlowSeries: [
      { period: "Nov", fullPeriod: "Nov 2025", income: 12_800_000, expense: 9_500_000, surplus: 3_300_000 },
      { period: "Des", fullPeriod: "Des 2025", income: 13_200_000, expense: 9_400_000, surplus: 3_800_000 },
      { period: "Jan", fullPeriod: "Jan 2026", income: 13_800_000, expense: 9_650_000, surplus: 4_150_000 },
      { period: "Feb", fullPeriod: "Feb 2026", income: 12_900_000, expense: 9_350_000, surplus: 3_550_000 },
      { period: "Mar", fullPeriod: "Mar 2026", income: 14_500_000, expense: 9_600_000, surplus: 4_900_000 },
      { period: "Apr", fullPeriod: "Apr 2026", income: 14_400_000, expense: 9_800_000, surplus: 4_600_000 },
    ],
    categories: [
      { id: "makan", name: "Makan & Harian", amount: 4_410_000, sharePct: 45, capsules: 14, color: "#2563EB" },
      { id: "tagihan", name: "Tagihan & Rumah", amount: 2_744_000, sharePct: 28, capsules: 9, color: "#818CF8" },
      { id: "transport", name: "Transportasi", amount: 1_568_000, sharePct: 16, capsules: 5, color: "#60A5FA" },
      { id: "lainnya", name: "Lainnya", amount: 1_078_000, sharePct: 11, capsules: 4, color: "#65A30D" },
    ],
    budgets: [
      { id: "b-makan", category: "Makan & Harian", spent: 3_420_000, limit: 3_500_000 },
      { id: "b-tagihan", category: "Tagihan & Rumah", spent: 2_744_000, limit: 3_500_000 },
      { id: "b-transport", category: "Transportasi", spent: 1_568_000, limit: 2_500_000 },
    ],
    savings: [
      { id: "s-darurat", name: "Dana Darurat 6 Bulan", current: 16_500_000, target: 24_000_000 },
      { id: "s-laptop", name: "Laptop Kerja", current: 4_800_000, target: 10_000_000 },
      { id: "s-liburan", name: "Liburan Keluarga", current: 2_400_000, target: 6_000_000 },
    ],
    transactions: [
      {
        id: "a1",
        description: "Gaji Bulanan",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Pemasukan",
        amount: 12_500_000,
        type: "income",
        status: "Selesai",
        dateLabel: "25 Apr",
      },
      {
        id: "a2",
        description: "Sewa & Kebersihan Komplek",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Tagihan & Rumah",
        amount: 1_850_000,
        type: "expense",
        status: "Selesai",
        dateLabel: "27 Apr",
      },
      {
        id: "a3",
        description: "Isi Saldo QRIS",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Transfer",
        amount: 1_200_000,
        type: "transfer",
        status: "Selesai",
        dateLabel: "28 Apr",
      },
      {
        id: "a4",
        description: "Makan Siang & Kopi",
        walletId: "gopay",
        walletName: "QRIS GoPay",
        category: "Makan & Harian",
        amount: 175_000,
        type: "expense",
        status: "Selesai",
        dateLabel: "29 Apr",
      },
    ],
  },
};

const NAV_LINKS = [
  { label: "Ringkasan", href: "/preview", active: true },
  { label: "Dompet", href: "/wallets", active: false },
  { label: "Transaksi", href: "/transactions", active: false },
  { label: "Anggaran", href: "/budgets", active: false },
  { label: "Tabungan", href: "/savings", active: false },
  { label: "Hutang & Piutang", href: "/debts", active: false },
  { label: "Laporan", href: "/reports", active: false },
];

const MATRIX_COLORS = [
  "bg-[var(--mm-subtle)]",
  "bg-brand-subtle",
  "bg-[#93C5FD] dark:bg-[#1D4ED8]",
  "bg-[#2563EB] dark:bg-[#3B82F6]",
];

function getProgressFillClass(pct: number): string {
  if (pct >= 100) return "bg-[#DC2626] mm-hatch-progress";
  if (pct >= 80) return "bg-[#D97706] mm-hatch-progress";
  return "bg-[#2563EB] mm-hatch-progress";
}

function formatCompactAxis(value: number): string {
  return `${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
}

export function BentoOverview() {
  const { resolvedTheme, toggleTheme } = useTheme();

  const [period, setPeriod] = useState<PeriodKey>("mei-2026");
  const [viewMode, setViewMode] = useState<ViewMode>("ready");
  const [searchQuery, setSearchQuery] = useState("");
  const [txFilter, setTxFilter] = useState<TxFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [selectedFlowIndex, setSelectedFlowIndex] = useState<number>(5);

  const [customWallets, setCustomWallets] = useState<Record<PeriodKey, WalletItem[]>>({
    "mei-2026": PERIOD_DATA["mei-2026"].wallets,
    "apr-2026": PERIOD_DATA["apr-2026"].wallets,
  });
  const [customTransactions, setCustomTransactions] = useState<Record<PeriodKey, TransactionItem[]>>({
    "mei-2026": PERIOD_DATA["mei-2026"].transactions,
    "apr-2026": PERIOD_DATA["apr-2026"].transactions,
  });

  // Modal state for interactive quick actions
  const [activeModal, setActiveModal] = useState<"transaction" | "transfer" | null>(null);
  const [txFormDesc, setTxFormDesc] = useState("");
  const [txFormAmount, setTxFormAmount] = useState("");
  const [txFormWallet, setTxFormWallet] = useState("gopay");
  const [txFormCategory, setTxFormCategory] = useState("Makan & Harian");
  const [txFormType, setTxFormType] = useState<"expense" | "income">("expense");
  const [transferFrom, setTransferFrom] = useState("bca");
  const [transferTo, setTransferTo] = useState("gopay");
  const [transferAmount, setTransferAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const modalInputRef = useRef<HTMLInputElement | null>(null);
  const snapshot = PERIOD_DATA[period];
  const wallets = customWallets[period];
  const transactions = customTransactions[period];

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveModal(null);
        setFormError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const timer = window.setTimeout(() => {
      modalInputRef.current?.focus();
    }, 10);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, [activeModal]);

  useEffect(() => {
    if (!feedbackNotice) return;
    const timer = window.setTimeout(() => setFeedbackNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedbackNotice]);

  const totalBalance = useMemo(
    () => wallets.reduce((sum, item) => sum + item.balance, 0),
    [wallets]
  );

  const totalSavings = useMemo(
    () => snapshot.savings.reduce((sum, g) => sum + g.current, 0),
    [snapshot.savings]
  );
  const totalSavingsTarget = useMemo(
    () => snapshot.savings.reduce((sum, g) => sum + g.target, 0),
    [snapshot.savings]
  );
  const savingsPct = Math.round((totalSavings / totalSavingsTarget) * 100);

  const totalBudgetSpent = useMemo(
    () => snapshot.budgets.reduce((sum, b) => sum + b.spent, 0),
    [snapshot.budgets]
  );
  const totalBudgetLimit = useMemo(
    () => snapshot.budgets.reduce((sum, b) => sum + b.limit, 0),
    [snapshot.budgets]
  );
  const overallBudgetPct = Math.round((totalBudgetSpent / totalBudgetLimit) * 100);
  const overallBudgetRemaining = Math.max(0, totalBudgetLimit - totalBudgetSpent);

  const debtNet = snapshot.receivableTotal - snapshot.payableTotal;
  const debtSum = snapshot.receivableTotal + snapshot.payableTotal;
  const receivablePct = debtSum > 0 ? Math.round((snapshot.receivableTotal / debtSum) * 100) : 50;

  const activeCashFlowPoint =
    snapshot.cashFlowSeries[selectedFlowIndex] ?? snapshot.cashFlowSeries[snapshot.cashFlowSeries.length - 1];
  const maxSurplus = useMemo(
    () => Math.max(...snapshot.cashFlowSeries.map((p) => p.surplus), 1),
    [snapshot.cashFlowSeries]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txFilter !== "all" && tx.type !== txFilter) return false;
      if (selectedCategory && tx.category !== selectedCategory) return false;
      if (selectedWalletId && tx.walletId !== selectedWalletId) return false;
      if (q) {
        const hay = `${tx.description} ${tx.walletName} ${tx.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, txFilter, selectedCategory, selectedWalletId, searchQuery]);

  const visibleTransactions = filteredTransactions.slice(0, 4);
  const hasActiveFilter =
    txFilter !== "all" || Boolean(selectedCategory) || Boolean(selectedWalletId) || searchQuery.trim().length > 0;

  function resetAllFilters() {
    setTxFilter("all");
    setSelectedCategory(null);
    setSelectedWalletId(null);
    setSearchQuery("");
  }

  function handlePeriodSwitch(next: PeriodKey) {
    setPeriod(next);
    setSelectedFlowIndex(5);
    resetAllFilters();
  }

  function handleSubmitTransaction(e: React.FormEvent) {
    e.preventDefault();
    const cleanDesc = txFormDesc.trim();
    const numericAmount = Number(txFormAmount.replace(/[^\d]/g, ""));
    if (!cleanDesc) {
      setFormError("Isi keterangan transaksi terlebih dahulu.");
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setFormError("Masukkan nominal lebih dari Rp 0.");
      return;
    }

    const targetWallet = wallets.find((w) => w.id === txFormWallet) ?? wallets[0];
    const nextTx: TransactionItem = {
      id: `custom-${Date.now()}`,
      description: cleanDesc,
      walletId: targetWallet.id,
      walletName: targetWallet.name,
      category: txFormType === "income" ? "Pemasukan" : txFormCategory,
      amount: numericAmount,
      type: txFormType,
      status: "Selesai",
      dateLabel: "Hari ini",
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
                txFormType === "income"
                  ? w.balance + numericAmount
                  : Math.max(0, w.balance - numericAmount),
            }
          : w
      ),
    }));

    setActiveModal(null);
    setTxFormDesc("");
    setTxFormAmount("");
    setFormError(null);
    setViewMode("ready");
    setFeedbackNotice(`Transaksi "${cleanDesc}" (${formatCurrency(numericAmount)}) tercatat di contoh simulasi.`);
  }

  function handleSubmitTransfer(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(transferAmount.replace(/[^\d]/g, ""));
    if (transferFrom === transferTo) {
      setFormError("Pilih dompet asal dan tujuan yang berbeda.");
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setFormError("Masukkan nominal transfer lebih dari Rp 0.");
      return;
    }

    const fromWallet = wallets.find((w) => w.id === transferFrom);
    const toWallet = wallets.find((w) => w.id === transferTo);
    if (!fromWallet || !toWallet) return;
    if (fromWallet.balance < numericAmount) {
      setFormError(`Saldo ${fromWallet.name} tidak mencukupi.`);
      return;
    }

    const nextTx: TransactionItem = {
      id: `trf-${Date.now()}`,
      description: `Transfer ke ${toWallet.shortName}`,
      walletId: fromWallet.id,
      walletName: fromWallet.name,
      category: "Transfer",
      amount: numericAmount,
      type: "transfer",
      status: "Selesai",
      dateLabel: "Hari ini",
    };

    setCustomTransactions((prev) => ({
      ...prev,
      [period]: [nextTx, ...prev[period]],
    }));

    setCustomWallets((prev) => ({
      ...prev,
      [period]: prev[period].map((w) => {
        if (w.id === fromWallet.id) return { ...w, balance: w.balance - numericAmount };
        if (w.id === toWallet.id) return { ...w, balance: w.balance + numericAmount };
        return w;
      }),
    }));

    setActiveModal(null);
    setTransferAmount("");
    setFormError(null);
    setViewMode("ready");
    setFeedbackNotice(
      `Transfer ${formatCurrency(numericAmount)} dari ${fromWallet.name} ke ${toWallet.name} selesai.`
    );
  }

  return (
    <div className="mm-workspace min-h-dvh xl:h-[900px] xl:overflow-hidden overflow-x-hidden flex flex-col bg-[var(--mm-canvas)] text-[var(--mm-ink)]">
      {/* Top Obsidian Header Anchor (140px budget on desktop) */}
      <header className="relative shrink-0 bg-[#07090D] dark:bg-[#050608] text-white border-b border-white/10 overflow-hidden">
        {/* Controlled far-right atmospheric light sweep (never behind left/center copy) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[44%] bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.22),rgba(37,99,235,0.12)_45%,transparent_75%)]"
        />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 pt-3 pb-2.5">
          {/* Row A: Brand + Sample Data Badge + Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[32px]">
            <div className="flex items-center gap-2.5">
              <Link
                href="/preview"
                className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-white"
                >
                  <Wallet className="h-3.5 w-3.5" />
                </span>
                <span className="text-[15px] font-medium tracking-tight text-white">
                  MoneyMind
                </span>
              </Link>

              <span
                className="inline-flex items-center rounded-[6px] border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white"
                title="Seluruh nominal Rupiah pada halaman pratinjau ini adalah data ilustratif."
              >
                Data contoh
              </span>

              {feedbackNotice && (
                <span
                  role="status"
                  className="hidden lg:inline-flex items-center rounded-[6px] border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-100"
                >
                  {feedbackNotice}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <label htmlFor="preview-search" className="sr-only">
                  Cari mutasi, dompet, atau kategori
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#CBD5E1]"
                />
                <input
                  id="preview-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchQuery) {
                      setSearchQuery("");
                    }
                  }}
                  placeholder="Cari mutasi atau dompet..."
                  className="h-8 w-44 sm:w-56 rounded-full border border-white/15 bg-white/[0.08] pl-8 pr-3 text-[12px] text-white placeholder:text-[#CBD5E1] transition-colors duration-150 focus:border-[#2563EB] focus:bg-white/[0.12] focus:outline-none"
                />
              </div>

              {/* State Switcher for Empty / Loading / Error resilience verification */}
              <div
                role="group"
                aria-label="Simulasi kondisi tampilan"
                className="inline-flex items-center rounded-lg border border-white/15 bg-[#0E131D] p-0.5"
              >
                {(
                  [
                    { key: "ready", label: "Data" },
                    { key: "loading", label: "Memuat" },
                    { key: "empty", label: "Kosong" },
                    { key: "error", label: "Error" },
                  ] as const
                ).map((item) => {
                  const active = viewMode === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setViewMode(item.key)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors duration-150",
                        active
                          ? "bg-white text-[#09090B]"
                          : "text-[#CBD5E1] hover:text-white"
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  resolvedTheme === "dark"
                    ? "Ubah ke tema terang"
                    : "Ubah ke tema gelap"
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] transition-colors duration-150 hover:bg-white/15 hover:text-white"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Row B: Context Caption + Single H1 Greeting + Period Switcher */}
          <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11.5px] leading-4 text-[#CBD5E1]">
                {snapshot.dateCaption}
              </p>
              <h1 className="text-[21px] font-normal leading-[26px] tracking-[-0.02em] text-white">
                Ringkasan Keuangan Pribadi
              </h1>
            </div>

            <div
              role="group"
              aria-label="Pilih periode laporan"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0E131D] p-0.5"
            >
              {(["mei-2026", "apr-2026"] as const).map((key) => {
                const active = period === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePeriodSwitch(key)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-[6px] px-2.5 py-1 text-[11.5px] font-medium transition-colors duration-150",
                      active
                        ? "bg-[#2563EB] text-white"
                        : "text-[#CBD5E1] hover:text-white"
                    )}
                  >
                    {PERIOD_DATA[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row C: Navigation Rail to Real MoneyMind Routes */}
          <nav
            aria-label="Navigasi utama MoneyMind"
            className="mt-2 flex flex-wrap items-center gap-1.5"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] xl:min-h-0 xl:h-[28px] items-center rounded-full px-3 text-[12px] font-medium transition-colors duration-150",
                  item.active
                    ? "bg-white text-[#09090B]"
                    : "text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Modular Bento Workspace */}
      <main className="flex-1 min-h-0">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 py-3">
          {viewMode === "loading" && (
            <section
              aria-label="Memuat ringkasan keuangan"
              className="h-full flex flex-col justify-center items-center rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] p-8 text-center"
            >
              <div className="w-full max-w-md space-y-3">
                <p className="text-[14px] font-medium text-[var(--mm-ink)]">
                  Memuat ringkasan saldo dan mutasi {snapshot.label}...
                </p>
                <p className="text-[12px] text-[var(--mm-ink-muted)]">
                  Menyelaraskan 4 dompet bebas, anggaran bulanan, dan catatan hutang piutang.
                </p>
                <div className="grid grid-cols-3 gap-2 pt-2" aria-hidden="true">
                  <div className="h-2.5 rounded-full bg-[var(--mm-subtle)]" />
                  <div className="h-2.5 rounded-full bg-brand-subtle" />
                  <div className="h-2.5 rounded-full bg-[var(--mm-subtle)]" />
                </div>
              </div>
            </section>
          )}

          {viewMode === "error" && (
            <section
              role="alert"
              className="h-full flex flex-col justify-center items-center rounded-2xl border border-expense-border bg-[var(--mm-card)] p-8 text-center"
            >
              <AlertCircle
                className="h-7 w-7 text-expense mb-2.5"
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-medium text-[var(--mm-ink)]">
                Gagal memuat data pratinjau {snapshot.label}
              </h2>
              <p className="mt-1 max-w-md text-[12.5px] text-[var(--mm-ink-muted)]">
                Koneksi simulasi terputus sementara. Muat ulang tampilan untuk menampilkan kembali ringkasan dompet dan mutasi.
              </p>
              <button
                type="button"
                onClick={() => setViewMode("ready")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-[12.5px] font-medium text-white transition-colors duration-150"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Muat Ulang Data
              </button>
            </section>
          )}

          {viewMode === "empty" && (
            <section
              aria-label="Belum ada catatan transaksi"
              className="h-full flex flex-col justify-center items-center rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] p-8 text-center"
            >
              <Wallet
                className="h-7 w-7 text-brand mb-2.5"
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-medium text-[var(--mm-ink)]">
                Belum ada mutasi pada periode {snapshot.label}
              </h2>
              <p className="mt-1 max-w-md text-[12.5px] text-[var(--mm-ink-muted)]">
                Catat pemasukan atau pengeluaran pertama Anda untuk melihat arus kas, porsi kategori, dan progres anggaran secara otomatis.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal("transaction")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-[12.5px] font-medium text-white transition-colors duration-150"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Catat Transaksi
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("ready")}
                  className="inline-flex items-center rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-4 py-2 text-[12.5px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                >
                  Tampilkan Data Contoh
                </button>
              </div>
            </section>
          )}

          {viewMode === "ready" && (
            <div className="h-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 xl:grid-rows-[224px_212px_276px] gap-3">
              {/* CARD 1: Total Saldo Aktif (Focal Point, col-span-4) */}
              <section
                aria-labelledby="card-total-saldo"
                className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Wallet
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-total-saldo"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Total saldo aktif
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink-muted)]">
                    {wallets.length} dompet
                  </span>
                </div>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[28px] leading-[32px] font-normal tabular-nums tracking-[-0.03em] text-[var(--mm-ink)]">
                      {formatCurrency(totalBalance)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center rounded-[6px] border border-income-border bg-income-bg px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-income">
                      {snapshot.totalDeltaLabel}
                    </p>
                  </div>

                  {/* Micro-matrix spark indicator (4 wallets x 6 intensity blocks) */}
                  <div
                    className="shrink-0 flex flex-col items-end gap-1"
                    title="Matriks intensitas distribusi saldo di 4 dompet"
                  >
                    <div className="flex flex-col gap-[3px]" aria-hidden="true">
                      {wallets.map((w) => (
                        <div key={w.id} className="flex items-center gap-[3px]">
                          {w.matrixLevels.map((lvl, idx) => (
                            <span
                              key={`${w.id}-${idx}`}
                              className={cn(
                                "h-[7px] w-[7px] rounded-[2px]",
                                MATRIX_COLORS[lvl] ?? MATRIX_COLORS[0]
                              )}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                    <span className="text-[10.5px] leading-3 text-[var(--mm-ink-muted)]">
                      Sebaran 4 dompet
                    </span>
                  </div>
                </div>

                {/* Specific MoneyMind Action Pill Triggers */}
                <div className="mt-auto pt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setActiveModal("transaction");
                    }}
                    className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center gap-1 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 text-[12px] font-medium text-white transition-colors duration-150"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Catat Transaksi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setActiveModal("transfer");
                    }}
                    className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center rounded-full bg-[var(--mm-cta-dark)] hover:bg-[var(--mm-cta-dark-hover)] px-3.5 text-[12px] font-medium text-[var(--mm-cta-dark-ink)] transition-colors duration-150"
                  >
                    Transfer Dompet
                  </button>
                  <Link
                    href="/budgets"
                    className="inline-flex min-h-[44px] xl:min-h-0 xl:h-8 items-center rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-3 text-[12px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                  >
                    Atur Anggaran
                  </Link>
                </div>
              </section>

              {/* CARD 2: Arus Kas Bulanan (col-span-5) */}
              <section
                aria-labelledby="card-arus-kas"
                className="xl:col-span-5 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ArrowUpDown
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-arus-kas"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Surplus arus kas 6 bulan terakhir
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--mm-ink-muted)]">
                    {activeCashFlowPoint.fullPeriod}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    +{formatCurrency(activeCashFlowPoint.surplus)}
                  </p>
                  <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                    Masuk {formatCompactCurrency(activeCashFlowPoint.income)} · Keluar{" "}
                    {formatCompactCurrency(activeCashFlowPoint.expense)}
                  </p>
                </div>

                {/* Diagonal-Hatched 6-Period Vertical Bar Chart */}
                <div className="relative mt-auto pt-2">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-6 bottom-5 flex flex-col justify-between"
                  >
                    <div className="border-b border-dashed border-[var(--mm-border)]" />
                    <div className="border-b border-dashed border-[var(--mm-border)]" />
                    <div className="border-b border-[var(--mm-border)]" />
                  </div>

                  <div className="relative z-10 grid grid-cols-6 gap-2.5 items-end h-[112px]">
                    {snapshot.cashFlowSeries.map((point, index) => {
                      const ratio = Math.max(0.28, point.surplus / maxSurplus);
                      const barHeightPx = Math.round(ratio * 72);
                      const isSelected = index === selectedFlowIndex;

                      return (
                        <button
                          key={point.period}
                          type="button"
                          onClick={() => setSelectedFlowIndex(index)}
                          aria-pressed={isSelected}
                          aria-label={`${point.fullPeriod}: surplus ${formatCurrency(point.surplus)}`}
                          className="group flex h-full flex-col items-center justify-end rounded-lg focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                        >
                          <span
                            className={cn(
                              "mb-1 text-[10.5px] leading-3 tabular-nums transition-colors duration-150",
                              isSelected
                                ? "font-medium text-[var(--mm-ink)]"
                                : "text-[var(--mm-ink-muted)] group-hover:text-[var(--mm-ink)]"
                            )}
                          >
                            {formatCompactAxis(point.surplus)}
                          </span>
                          <span
                            style={{ height: `${barHeightPx}px` }}
                            className={cn(
                              "w-full rounded-t-[7px] border-t-2 transition-opacity duration-150",
                              isSelected
                                ? "border-[#2563EB] mm-hatch-cobalt"
                                : "border-[#60A5FA] mm-hatch-cobalt-soft opacity-80 group-hover:opacity-100"
                            )}
                          />
                          <span
                            className={cn(
                              "mt-1 text-[11px] leading-3.5",
                              isSelected
                                ? "font-medium text-[var(--mm-ink)]"
                                : "text-[var(--mm-ink-muted)]"
                            )}
                          >
                            {point.period}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* CARD 3: Hutang & Piutang (col-span-3) */}
              <section
                aria-labelledby="card-hutang-piutang"
                className="md:col-span-2 xl:col-span-3 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Scale
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-hutang-piutang"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Posisi hutang & piutang
                    </h2>
                  </div>
                  <Link
                    href="/debts"
                    className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                  >
                    Kelola
                  </Link>
                </div>

                <div className="mt-1.5">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-income">
                    +{formatCurrency(debtNet)}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--mm-ink-muted)]">
                    Piutang lebih besar dari hutang
                  </p>
                </div>

                {/* Split Comparison Bar */}
                <div className="mt-auto pt-2 space-y-2.5">
                  <div
                    aria-label={`Rasio piutang ${receivablePct}% dibanding hutang ${100 - receivablePct}%`}
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)] gap-0.5"
                  >
                    <div
                      style={{ width: `${receivablePct}%` }}
                      className="h-full rounded-l-full bg-[#2563EB] mm-hatch-progress"
                    />
                    <div
                      style={{ width: `${100 - receivablePct}%` }}
                      className="h-full rounded-r-full bg-[#DC2626]"
                    />
                  </div>

                  <div className="space-y-1.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--mm-ink-2)]">
                        <span className="h-2 w-2 rounded-[2px] bg-[#2563EB]" aria-hidden="true" />
                        Piutang ({snapshot.receivableCount})
                      </span>
                      <span className="font-medium tabular-nums text-income">
                        {formatCurrency(snapshot.receivableTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--mm-ink-2)]">
                        <span className="h-2 w-2 rounded-[2px] bg-[#DC2626]" aria-hidden="true" />
                        Hutang ({snapshot.payableCount})
                      </span>
                      <span className="font-medium tabular-nums text-expense">
                        {formatCurrency(snapshot.payableTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* CARD 4: Porsi Pengeluaran Kategori (col-span-4) */}
              <section
                aria-labelledby="card-porsi-kategori"
                className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <PieChart
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-porsi-kategori"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Ke mana pengeluaran {snapshot.label}?
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink-muted)]">
                    4 kategori
                  </span>
                </div>

                <div className="mt-1.5">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    {formatCurrency(snapshot.cashFlowSummary.expense)}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-medium text-income">
                    {snapshot.expenseDeltaLabel}
                  </p>
                </div>

                {/* Vertical Segmented Capsule Meter (32 slim capsules) */}
                <div className="mt-auto pt-2 space-y-2.5">
                  <div
                    role="img"
                    aria-label="Meteran porsi pengeluaran: Makan & Harian 44%, Tagihan & Rumah 28%, Transportasi 16%, Lainnya 12%"
                    className="flex items-center justify-between gap-[3px]"
                  >
                    {snapshot.categories.flatMap((cat) =>
                      Array.from({ length: cat.capsules }).map((_, idx) => (
                        <span
                          key={`${cat.id}-${idx}`}
                          style={{ backgroundColor: cat.color }}
                          className={cn(
                            "h-[22px] flex-1 max-w-[7px] rounded-full transition-opacity duration-150",
                            selectedCategory && selectedCategory !== cat.name
                              ? "opacity-30"
                              : "opacity-100"
                          )}
                        />
                      ))
                    )}
                  </div>

                  {/* Interactive 2x2 Legend (filters Mutasi Terbaru by category) */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {snapshot.categories.map((cat) => {
                      const active = selectedCategory === cat.name;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setSelectedCategory(active ? null : cat.name)
                          }
                          aria-pressed={active}
                          className={cn(
                            "flex items-center justify-between gap-1.5 rounded-md px-1 py-0.5 text-left text-[11.5px] transition-colors duration-150",
                            active
                              ? "bg-brand-subtle text-[var(--mm-ink)] font-medium"
                              : "text-[var(--mm-ink-2)] hover:bg-[var(--mm-subtle)]"
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <span
                              style={{ backgroundColor: cat.color }}
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              aria-hidden="true"
                            />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                            {cat.sharePct}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* CARD 5: Anggaran Bulanan (col-span-4) */}
              <section
                aria-labelledby="card-anggaran-bulanan"
                className="xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CreditCard
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-anggaran-bulanan"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Seberapa aman anggaran bulanan?
                    </h2>
                  </div>
                  <Link
                    href="/budgets"
                    className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                  >
                    3 pos utama
                  </Link>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    {overallBudgetPct}% terpakai
                  </p>
                  <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                    Sisa {formatCurrency(overallBudgetRemaining)}
                  </p>
                </div>

                {/* 3 Hatched Horizontal Progress Bars */}
                <div className="mt-auto pt-2 space-y-2">
                  {snapshot.budgets.map((b) => {
                    const pct = Math.min(100, Math.round((b.spent / b.limit) * 100));
                    return (
                      <div key={b.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="truncate font-medium text-[var(--mm-ink-2)]">
                            {b.category}
                          </span>
                          <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                            {formatCompactCurrency(b.spent)} / {formatCompactCurrency(b.limit)} ({pct}%)
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={`${b.category} terpakai ${pct}%`}
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)]"
                        >
                          <div
                            style={{ width: `${pct}%` }}
                            className={cn("h-full rounded-full", getProgressFillClass(pct))}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* CARD 6: Target Tabungan (col-span-4) */}
              <section
                aria-labelledby="card-target-tabungan"
                className="md:col-span-2 xl:col-span-4 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Target
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-target-tabungan"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Progres target tabungan aktif
                    </h2>
                  </div>
                  <Link
                    href="/savings"
                    className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                  >
                    3 target
                  </Link>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    {formatCurrency(totalSavings)}
                  </p>
                  <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                    {savingsPct}% dari {formatCompactCurrency(totalSavingsTarget)}
                  </p>
                </div>

                {/* 3 Goal Rows with Hatched Meters */}
                <div className="mt-auto pt-2 space-y-2">
                  {snapshot.savings.map((goal) => {
                    const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
                    return (
                      <div key={goal.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="truncate font-medium text-[var(--mm-ink-2)]">
                            {goal.name}
                          </span>
                          <span className="shrink-0 tabular-nums text-[var(--mm-ink-muted)]">
                            {formatCompactCurrency(goal.current)} / {formatCompactCurrency(goal.target)} ({pct}%)
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={`${goal.name} tercapai ${pct}%`}
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-subtle)]"
                        >
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#2563EB] mm-hatch-progress"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* CARD 7: Pembagian Dompet Bebas (col-span-5) */}
              <section
                aria-labelledby="card-dompet-bebas"
                className="xl:col-span-5 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ArrowLeftRight
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-dompet-bebas"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Pembagian saldo dompet bebas
                    </h2>
                  </div>
                  <Link
                    href="/wallets"
                    className="shrink-0 rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-2 py-0.5 text-[11px] font-medium text-[var(--mm-ink)] transition-colors duration-150"
                  >
                    Kelola dompet
                  </Link>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    {wallets.length} dompet aktif
                  </p>
                  <p className="text-[11.5px] tabular-nums text-[var(--mm-ink-muted)]">
                    Rata-rata {formatCompactCurrency(Math.round(totalBalance / wallets.length))} / dompet
                  </p>
                </div>

                <div className="mt-auto pt-2 space-y-1.5">
                  {wallets.map((w) => {
                    const share = totalBalance > 0 ? Math.round((w.balance / totalBalance) * 100) : 0;
                    const active = selectedWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedWalletId(active ? null : w.id)}
                        aria-pressed={active}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-lg border px-2.5 py-1.5 text-left transition-colors duration-150",
                          active
                            ? "border-[#2563EB] bg-brand-subtle"
                            : "border-transparent bg-[var(--mm-row)] hover:bg-[var(--mm-subtle-hover)]"
                        )}
                      >
                        <div className="min-w-[116px]">
                          <p className="text-[12.5px] font-medium leading-4 text-[var(--mm-ink)]">
                            {w.name}
                          </p>
                          <p className="text-[10.5px] leading-3.5 text-[var(--mm-ink-muted)]">
                            {w.typeLabel}
                          </p>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mm-border)]">
                            <div
                              style={{ width: `${share}%` }}
                              className="h-full rounded-full bg-[#2563EB] mm-hatch-progress"
                            />
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-[12.5px] font-medium leading-4 tabular-nums text-[var(--mm-ink)]">
                            {formatCurrency(w.balance)}
                          </p>
                          <p className="text-[10.5px] leading-3.5 tabular-nums text-[var(--mm-ink-muted)]">
                            {share}%
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* CARD 8: Mutasi Terbaru (col-span-7, 4 visible rows, zero overflow) */}
              <section
                aria-labelledby="card-mutasi-terbaru"
                className="md:col-span-2 xl:col-span-7 flex flex-col rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ListFilter
                      className="h-[15px] w-[15px] shrink-0 text-[var(--mm-ink-muted)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="card-mutasi-terbaru"
                      className="truncate text-[13px] font-medium tracking-[-0.01em] text-[var(--mm-ink-2)]"
                    >
                      Mutasi terbaru lintas dompet
                    </h2>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--mm-border-strong)] bg-[var(--mm-subtle)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--mm-ink)] hover:bg-[var(--mm-subtle-hover)]"
                      >
                        Reset filter
                      </button>
                    )}
                  </div>

                  {/* Inline Type Filter Chips */}
                  <div
                    role="group"
                    aria-label="Filter jenis mutasi"
                    className="inline-flex items-center rounded-lg border border-[var(--mm-border)] bg-[var(--mm-subtle)] p-0.5"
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
                            "rounded-[6px] px-2 py-0.5 text-[11px] font-medium transition-colors duration-150",
                            active
                              ? "bg-[var(--mm-card)] text-[var(--mm-ink)] border border-[var(--mm-border)]"
                              : "text-[var(--mm-ink-muted)] hover:text-[var(--mm-ink)]"
                          )}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-[22px] leading-[26px] font-normal tabular-nums tracking-[-0.025em] text-[var(--mm-ink)]">
                    {filteredTransactions.length} mutasi
                  </p>
                  <Link
                    href="/transactions"
                    className="text-[11.5px] font-medium text-brand hover:underline"
                  >
                    Lihat semua mutasi
                  </Link>
                </div>

                {/* Scannable 4-Row Compact Table or Filtered-Empty State */}
                <div className="mt-auto pt-2">
                  {visibleTransactions.length === 0 ? (
                    <div className="flex h-[158px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-4 text-center">
                      <p className="text-[12.5px] font-medium text-[var(--mm-ink)]">
                        Tidak ada mutasi yang cocok dengan filter
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[var(--mm-ink-muted)]">
                        Ubah kata kunci pencarian atau reset filter kategori dan dompet.
                      </p>
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="mt-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3 py-1 text-[11.5px] font-medium text-white transition-colors duration-150"
                      >
                        Reset Filter
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="h-[26px] bg-[var(--mm-row)] text-[11px] font-medium text-[var(--mm-ink-muted)]">
                            <th scope="col" className="rounded-l-lg pl-2.5 pr-2 font-medium">
                              Keterangan
                            </th>
                            <th scope="col" className="px-2 font-medium">
                              Dompet
                            </th>
                            <th scope="col" className="px-2 font-medium">
                              Kategori
                            </th>
                            <th scope="col" className="px-2 text-right font-medium">
                              Nominal
                            </th>
                            <th scope="col" className="rounded-r-lg pl-2 pr-2.5 text-right font-medium">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--mm-border)] text-[12px]">
                          {visibleTransactions.map((tx) => (
                            <tr
                              key={tx.id}
                              className="h-[33px] transition-colors duration-150 hover:bg-[var(--mm-row)]"
                            >
                              <td className="pl-2.5 pr-2 font-medium text-[var(--mm-ink)] whitespace-nowrap">
                                {tx.description}
                              </td>
                              <td className="px-2 text-[var(--mm-ink-muted)] whitespace-nowrap">
                                {tx.walletName}
                              </td>
                              <td className="px-2 text-[var(--mm-ink-muted)] whitespace-nowrap">
                                {tx.category}
                              </td>
                              <td
                                className={cn(
                                  "px-2 text-right font-medium tabular-nums whitespace-nowrap",
                                  tx.type === "income"
                                    ? "text-income"
                                    : tx.type === "transfer"
                                    ? "text-brand"
                                    : "text-[var(--mm-ink)]"
                                )}
                              >
                                {tx.type === "income"
                                  ? `+${formatCurrency(tx.amount)}`
                                  : tx.type === "expense"
                                  ? `-${formatCurrency(tx.amount)}`
                                  : formatCurrency(tx.amount)}
                              </td>
                              <td className="pl-2 pr-2.5 text-right whitespace-nowrap">
                                <span
                                  className={cn(
                                    "inline-flex items-center rounded-[6px] border px-1.5 py-0.5 text-[10.5px] font-medium",
                                    tx.status === "Selesai"
                                      ? "bg-income-bg text-income border-income-border"
                                      : "bg-warning-bg text-warning border-warning-border"
                                  )}
                                >
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* Interactive Modal: Catat Transaksi / Transfer Dompet */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => {
            setActiveModal(null);
            setFormError(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-card)] p-5 text-[var(--mm-ink)] shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="modal-title" className="text-[16px] font-medium">
                {activeModal === "transaction"
                  ? "Catat Transaksi Simulasi"
                  : "Transfer Antar Dompet"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setFormError(null);
                }}
                aria-label="Tutup dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--mm-ink-muted)] hover:bg-[var(--mm-subtle)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[12px] text-[var(--mm-ink-muted)]">
              Perubahan langsung memperbarui ringkasan Data contoh di layar ini.
            </p>

            {formError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-expense-border bg-expense-bg px-3 py-2 text-[12px] text-expense"
              >
                {formError}
              </p>
            )}

            {activeModal === "transaction" ? (
              <form onSubmit={handleSubmitTransaction} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTxFormType("expense")}
                    aria-pressed={txFormType === "expense"}
                    className={cn(
                      "rounded-lg border py-1.5 text-[12.5px] font-medium transition-colors duration-150",
                      txFormType === "expense"
                        ? "border-[#2563EB] bg-brand-subtle text-brand"
                        : "border-[var(--mm-border)] text-[var(--mm-ink-muted)]"
                    )}
                  >
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxFormType("income")}
                    aria-pressed={txFormType === "income"}
                    className={cn(
                      "rounded-lg border py-1.5 text-[12.5px] font-medium transition-colors duration-150",
                      txFormType === "income"
                        ? "border-[#2563EB] bg-brand-subtle text-brand"
                        : "border-[var(--mm-border)] text-[var(--mm-ink-muted)]"
                    )}
                  >
                    Pemasukan
                  </button>
                </div>

                <div>
                  <label htmlFor="tx-desc" className="block text-[12px] font-medium mb-1">
                    Keterangan
                  </label>
                  <input
                    ref={modalInputRef}
                    id="tx-desc"
                    type="text"
                    value={txFormDesc}
                    onChange={(e) => setTxFormDesc(e.target.value)}
                    placeholder="Contoh: Belanja mingguan"
                    className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tx-amount" className="block text-[12px] font-medium mb-1">
                      Nominal (Rp)
                    </label>
                    <input
                      id="tx-amount"
                      type="number"
                      min={1}
                      value={txFormAmount}
                      onChange={(e) => setTxFormAmount(e.target.value)}
                      placeholder="150000"
                      className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-wallet" className="block text-[12px] font-medium mb-1">
                      Dompet
                    </label>
                    <select
                      id="tx-wallet"
                      value={txFormWallet}
                      onChange={(e) => setTxFormWallet(e.target.value)}
                      className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)]"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {txFormType === "expense" && (
                  <div>
                    <label htmlFor="tx-cat" className="block text-[12px] font-medium mb-1">
                      Kategori
                    </label>
                    <select
                      id="tx-cat"
                      value={txFormCategory}
                      onChange={(e) => setTxFormCategory(e.target.value)}
                      className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)]"
                    >
                      <option value="Makan & Harian">Makan & Harian</option>
                      <option value="Tagihan & Rumah">Tagihan & Rumah</option>
                      <option value="Transportasi">Transportasi</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      setFormError(null);
                    }}
                    className="rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-4 py-2 text-[12.5px] font-medium text-[var(--mm-ink)]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-[12.5px] font-medium text-white"
                  >
                    Simpan Transaksi
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitTransfer} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="trf-from" className="block text-[12px] font-medium mb-1">
                      Dari Dompet
                    </label>
                    <select
                      id="trf-from"
                      value={transferFrom}
                      onChange={(e) => setTransferFrom(e.target.value)}
                      className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)]"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="trf-to" className="block text-[12px] font-medium mb-1">
                      Ke Dompet
                    </label>
                    <select
                      id="trf-to"
                      value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)}
                      className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)]"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="trf-amount" className="block text-[12px] font-medium mb-1">
                    Nominal Transfer (Rp)
                  </label>
                  <input
                    ref={modalInputRef}
                    id="trf-amount"
                    type="number"
                    min={1}
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="500000"
                    className="w-full rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-row)] px-3 py-2 text-[13px] text-[var(--mm-ink)] tabular-nums"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      setFormError(null);
                    }}
                    className="rounded-full bg-[var(--mm-subtle)] hover:bg-[var(--mm-subtle-hover)] px-4 py-2 text-[12.5px] font-medium text-[var(--mm-ink)]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-[12.5px] font-medium text-white"
                  >
                    Jalankan Transfer
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
