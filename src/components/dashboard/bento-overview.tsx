"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type PeriodKey = "mei-2026" | "apr-2026";
type TxType = "income" | "expense" | "transfer";
type ViewMode = "ready" | "loading" | "error" | "empty";

interface WalletItem {
  id: string;
  abbr: string;
  name: string;
  shortName: string;
  typeLabel: string;
  balance: number;
  accent: string;
}

interface CashFlowPoint {
  period: string;
  fullPeriod: string;
  income: number;
  expense: number;
  surplus: number;
}

interface MeterItem {
  id: string;
  label: string;
  ratioText: string;
  pct: number;
  barClass: string;
}

interface TransactionItem {
  id: string;
  monogram: string;
  description: string;
  walletId: string;
  walletName: string;
  category: string;
  amount: number;
  type: TxType;
  dateLabel: string;
}

interface PeriodSnapshot {
  label: string;
  deltaLabel: string;
  incomeTotal: number;
  expenseTotal: number;
  surplusTotal: number;
  savingsRatePct: number;
  expenseDeltaLabel: string;
  receivableTotal: number;
  payableTotal: number;
  wallets: WalletItem[];
  cashFlowSeries: CashFlowPoint[];
  meters: MeterItem[];
  transactions: TransactionItem[];
}

const PERIOD_DATA: Record<PeriodKey, PeriodSnapshot> = {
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
      { period: "Des", fullPeriod: "Des 2025", income: 12_800_000, expense: 9_100_000, surplus: 3_700_000 },
      { period: "Jan", fullPeriod: "Jan 2026", income: 13_600_000, expense: 9_650_000, surplus: 3_950_000 },
      { period: "Feb", fullPeriod: "Feb 2026", income: 12_500_000, expense: 9_250_000, surplus: 3_250_000 },
      { period: "Mar", fullPeriod: "Mar 2026", income: 14_300_000, expense: 9_600_000, surplus: 4_700_000 },
      { period: "Apr", fullPeriod: "Apr 2026", income: 14_000_000, expense: 9_800_000, surplus: 4_200_000 },
      { period: "Mei", fullPeriod: "Mei 2026", income: 14_800_000, expense: 9_380_000, surplus: 5_420_000 },
    ],
    meters: [
      {
        id: "m-makan",
        label: "Makan & Harian (89%)",
        ratioText: "Rp 3,1 jt / 3,5 jt",
        pct: 89,
        barClass: "bg-[#D97706]",
      },
      {
        id: "m-tagihan",
        label: "Tagihan & Rumah (74%)",
        ratioText: "Rp 2,6 jt / 3,5 jt",
        pct: 74,
        barClass: "bg-[#0F3D32] dark:bg-[#22C58E]",
      },
      {
        id: "m-darurat",
        label: "Target Dana Darurat (75%)",
        ratioText: "Rp 18 jt / 24 jt",
        pct: 75,
        barClass: "bg-[#0D6E55] dark:bg-[#34D399]",
      },
      {
        id: "m-laptop",
        label: "Target Laptop Kerja (56%)",
        ratioText: "Rp 5,6 jt / 10 jt",
        pct: 56,
        barClass: "bg-[#1D4ED8] dark:bg-[#60A5FA]",
      },
    ],
    transactions: [
      {
        id: "t1",
        monogram: "GJ",
        description: "Gaji Bulanan",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Pemasukan",
        amount: 12_500_000,
        type: "income",
        dateLabel: "Hari ini",
      },
      {
        id: "t2",
        monogram: "BD",
        description: "Belanja Bahan Dapur",
        walletId: "gopay",
        walletName: "QRIS GoPay",
        category: "Makan",
        amount: 285_000,
        type: "expense",
        dateLabel: "Kemarin",
      },
      {
        id: "t3",
        monogram: "TF",
        description: "Top Up QRIS dari BCA",
        walletId: "bca",
        walletName: "BCA -> QRIS",
        category: "Transfer",
        amount: 1_500_000,
        type: "transfer",
        dateLabel: "2 hari lalu",
      },
      {
        id: "t4",
        monogram: "LI",
        description: "Listrik & Internet",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Tagihan",
        amount: 840_000,
        type: "expense",
        dateLabel: "3 hari lalu",
      },
      {
        id: "t5",
        monogram: "KM",
        description: "Kopi & Makan Siang",
        walletId: "cash",
        walletName: "Cash Harian",
        category: "Makan",
        amount: 68_000,
        type: "expense",
        dateLabel: "4 hari lalu",
      },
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
      {
        id: "bca",
        abbr: "BC",
        name: "Bank BCA",
        shortName: "BCA",
        typeLabel: "Rekening utama",
        balance: 16_950_000,
        accent: "#0F3D32",
      },
      {
        id: "darurat",
        abbr: "DD",
        name: "Dana Darurat",
        shortName: "Darurat",
        typeLabel: "Simpanan aman",
        balance: 16_500_000,
        accent: "#0D6E55",
      },
      {
        id: "gopay",
        abbr: "QR",
        name: "QRIS GoPay",
        shortName: "QRIS",
        typeLabel: "Belanja harian",
        balance: 3_600_000,
        accent: "#1D4ED8",
      },
      {
        id: "cash",
        abbr: "CH",
        name: "Cash Harian",
        shortName: "Cash",
        typeLabel: "Uang tunai",
        balance: 1_600_000,
        accent: "#B45309",
      },
    ],
    cashFlowSeries: [
      { period: "Nov", fullPeriod: "Nov 2025", income: 12_400_000, expense: 9_200_000, surplus: 3_200_000 },
      { period: "Des", fullPeriod: "Des 2025", income: 12_800_000, expense: 9_100_000, surplus: 3_700_000 },
      { period: "Jan", fullPeriod: "Jan 2026", income: 13_600_000, expense: 9_650_000, surplus: 3_950_000 },
      { period: "Feb", fullPeriod: "Feb 2026", income: 12_500_000, expense: 9_250_000, surplus: 3_250_000 },
      { period: "Mar", fullPeriod: "Mar 2026", income: 14_300_000, expense: 9_600_000, surplus: 4_700_000 },
      { period: "Apr", fullPeriod: "Apr 2026", income: 14_000_000, expense: 9_800_000, surplus: 4_200_000 },
    ],
    meters: [
      {
        id: "m-makan",
        label: "Makan & Harian (97%)",
        ratioText: "Rp 3,4 jt / 3,5 jt",
        pct: 97,
        barClass: "bg-[#D97706]",
      },
      {
        id: "m-tagihan",
        label: "Tagihan & Rumah (78%)",
        ratioText: "Rp 2,7 jt / 3,5 jt",
        pct: 78,
        barClass: "bg-[#0F3D32] dark:bg-[#22C58E]",
      },
      {
        id: "m-darurat",
        label: "Target Dana Darurat (69%)",
        ratioText: "Rp 16,5 jt / 24 jt",
        pct: 69,
        barClass: "bg-[#0D6E55] dark:bg-[#34D399]",
      },
      {
        id: "m-laptop",
        label: "Target Laptop Kerja (48%)",
        ratioText: "Rp 4,8 jt / 10 jt",
        pct: 48,
        barClass: "bg-[#1D4ED8] dark:bg-[#60A5FA]",
      },
    ],
    transactions: [
      {
        id: "a1",
        monogram: "GJ",
        description: "Gaji Bulanan",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Pemasukan",
        amount: 12_500_000,
        type: "income",
        dateLabel: "25 Apr",
      },
      {
        id: "a2",
        monogram: "SK",
        description: "Sewa & Kebersihan",
        walletId: "bca",
        walletName: "Bank BCA",
        category: "Tagihan",
        amount: 1_850_000,
        type: "expense",
        dateLabel: "27 Apr",
      },
      {
        id: "a3",
        monogram: "TF",
        description: "Isi Saldo QRIS",
        walletId: "bca",
        walletName: "BCA -> QRIS",
        category: "Transfer",
        amount: 1_200_000,
        type: "transfer",
        dateLabel: "28 Apr",
      },
      {
        id: "a4",
        monogram: "MK",
        description: "Makan Siang & Kopi",
        walletId: "gopay",
        walletName: "QRIS GoPay",
        category: "Makan",
        amount: 175_000,
        type: "expense",
        dateLabel: "29 Apr",
      },
      {
        id: "a5",
        monogram: "TR",
        description: "Komuter & Parkir",
        walletId: "cash",
        walletName: "Cash Harian",
        category: "Transport",
        amount: 95_000,
        type: "expense",
        dateLabel: "30 Apr",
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
  { label: "Hutang", href: "/debts", active: false },
  { label: "Laporan", href: "/reports", active: false },
];

export function BentoOverview() {
  const { resolvedTheme, setTheme, toggleTheme } = useTheme();

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("theme");
    if (param === "light" || param === "dark") {
      setTheme(param);
    }
  }, [setTheme]);

  const [period, setPeriod] = useState<PeriodKey>("mei-2026");
  const [viewMode, setViewMode] = useState<ViewMode>("ready");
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
    const timer = window.setTimeout(() => modalInputRef.current?.focus(), 10);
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

  const debtNet = snapshot.receivableTotal - snapshot.payableTotal;
  const debtSum = snapshot.receivableTotal + snapshot.payableTotal;
  const receivablePct = debtSum > 0 ? Math.round((snapshot.receivableTotal / debtSum) * 100) : 50;

  const activeCashFlowPoint =
    snapshot.cashFlowSeries[selectedFlowIndex] ??
    snapshot.cashFlowSeries[snapshot.cashFlowSeries.length - 1];

  const maxBarAmount = useMemo(
    () => Math.max(...snapshot.cashFlowSeries.flatMap((p) => [p.income, p.expense]), 1),
    [snapshot.cashFlowSeries]
  );

  const avgSurplus = useMemo(() => {
    const total = snapshot.cashFlowSeries.reduce((sum, p) => sum + p.surplus, 0);
    return Math.round(total / snapshot.cashFlowSeries.length);
  }, [snapshot.cashFlowSeries]);

  const visibleTransactions = useMemo(() => {
    const filtered = selectedWalletId
      ? transactions.filter((tx) => tx.walletId === selectedWalletId)
      : transactions;
    return filtered.slice(0, 5);
  }, [transactions, selectedWalletId]);

  function handlePeriodSwitch(next: PeriodKey) {
    setPeriod(next);
    setSelectedFlowIndex(5);
    setSelectedWalletId(null);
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
      monogram: cleanDesc.slice(0, 2).toUpperCase(),
      description: cleanDesc,
      walletId: targetWallet.id,
      walletName: targetWallet.name,
      category: txFormType === "income" ? "Pemasukan" : txFormCategory,
      amount: numericAmount,
      type: txFormType,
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
    setFeedbackNotice(`Transaksi "${cleanDesc}" tercatat di data contoh.`);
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
      monogram: "TF",
      description: `Transfer ke ${toWallet.shortName}`,
      walletId: fromWallet.id,
      walletName: `${fromWallet.shortName} -> ${toWallet.shortName}`,
      category: "Transfer",
      amount: numericAmount,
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
        if (w.id === fromWallet.id) return { ...w, balance: w.balance - numericAmount };
        if (w.id === toWallet.id) return { ...w, balance: w.balance + numericAmount };
        return w;
      }),
    }));

    setActiveModal(null);
    setTransferAmount("");
    setFormError(null);
    setViewMode("ready");
    setFeedbackNotice(`Transfer ${formatCurrency(numericAmount)} selesai.`);
  }

  return (
    <div className="mm-workspace min-h-dvh xl:h-[900px] xl:overflow-hidden overflow-x-clip flex flex-col bg-background text-foreground">
      {/* Desktop Floating Pill Header (lg+) */}
      <header className="hidden lg:block shrink-0">
        <div className="mx-auto max-w-[1440px] px-7 pt-5">
          <div className="flex h-[60px] items-center justify-between gap-3 rounded-[18px] border border-border bg-surface px-5">
            <div className="flex items-center gap-2.5">
              <Link
                href="/preview"
                className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0F3D32] text-[#A7F3D0]"
                >
                  <Wallet className="h-4 w-4" />
                </span>
                <span className="text-[16px] font-bold tracking-tight text-foreground">
                  MoneyMind
                </span>
              </Link>
              <span
                title="Seluruh nominal Rupiah pada halaman pratinjau ini adalah data ilustratif."
                className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                Data contoh
              </span>
              {feedbackNotice && (
                <span
                  role="status"
                  className="inline-flex items-center rounded-full border border-income-border bg-income-bg px-2.5 py-0.5 text-[11px] font-medium text-income"
                >
                  {feedbackNotice}
                </span>
              )}
            </div>

            <nav
              aria-label="Navigasi pratinjau MoneyMind"
              className="flex items-center gap-1 rounded-xl border border-border/70 bg-background p-1"
            >
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-[9px] px-3 text-[12px] transition-colors duration-150",
                    item.active
                      ? "border border-border bg-surface font-semibold text-brand shadow-2xs"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Pilih periode"
                className="inline-flex items-center rounded-[10px] border border-border bg-background p-0.5"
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
                        "rounded-[7px] px-2.5 py-1 text-[11.5px] transition-colors duration-150",
                        active
                          ? "bg-surface font-semibold text-foreground border border-border"
                          : "font-medium text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {PERIOD_DATA[key].label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  resolvedTheme === "dark" ? "Ubah ke tema terang" : "Ubah ke tema gelap"
                }
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-[10px] border border-border bg-background text-muted-foreground transition-colors duration-150 hover:bg-surface-subtle hover:text-foreground"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setActiveModal("transaction");
                }}
                className="inline-flex h-8.5 items-center gap-1 rounded-[10px] bg-brand hover:bg-brand-hover px-3.5 text-[12px] font-semibold text-brand-foreground transition-colors duration-150"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Catat Transaksi</span>
              </button>

              <Link
                href="/login"
                title="Masuk ke akun MoneyMind"
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#A7F3D0]/80 bg-[#D1FAE5] text-[11.5px] font-bold text-[#0F3D32] dark:border-[#236354] dark:bg-[#134B3D] dark:text-[#A7F3D0]"
              >
                GS
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Compact Nordic Pocket Header (< lg) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#0F3D32] text-[#A7F3D0]"
          >
            <Wallet className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[15px] font-bold tracking-tight text-foreground">
            MoneyMind
          </span>
          <span className="hidden min-[380px]:inline-flex shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            Data contoh
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => handlePeriodSwitch(period === "mei-2026" ? "apr-2026" : "mei-2026")}
            className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground"
          >
            {snapshot.label}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === "dark" ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#D1FAE5] text-[10px] font-bold text-[#0F3D32]">
            GS
          </span>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 min-h-0 px-4 pb-24 pt-3.5 sm:px-6 lg:px-7 lg:pb-5 lg:pt-4 flex flex-col gap-4">
        {viewMode === "loading" ? (
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-[292px] animate-pulse rounded-[22px] bg-[#0F3D32]/20 lg:col-span-5" />
            <div className="h-[292px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-7" />
            <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
            <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
            <div className="h-[460px] animate-pulse rounded-[22px] border border-border bg-surface lg:col-span-4" />
          </div>
        ) : viewMode === "error" ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="max-w-md rounded-[22px] border border-expense-border bg-surface p-6 text-center">
              <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-expense-bg text-expense">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-base font-semibold text-foreground">
                Gagal memuat pratinjau ringkasan
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Simulasi gangguan koneksi data contoh. Klik coba lagi untuk memuat ulang.
              </p>
              <button
                type="button"
                onClick={() => setViewMode("ready")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-hover px-4 py-2 text-xs font-semibold text-brand-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Muat Ulang Data</span>
              </button>
            </div>
          </div>
        ) : viewMode === "empty" ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="max-w-lg rounded-[22px] border border-border bg-surface p-7 text-center">
              <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-base font-semibold text-foreground">
                Belum ada dompet bebas atau transaksi
              </h1>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Akun MoneyMind baru dimulai dari kosong agar kamu bebas membagi dompet sesuai
                kebutuhan.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("ready");
                    setActiveModal("transaction");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-hover px-4 py-2 text-xs font-semibold text-brand-foreground"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Catat Transaksi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("ready")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-foreground"
                >
                  Kembali ke Data Contoh
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* HERO ROW */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 xl:h-[292px] shrink-0">
              {/* Left Forest Pine Hero Balance Card */}
              <section
                aria-labelledby="preview-saldo-title"
                className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-[var(--hero-border)] bg-[var(--hero-bg)] p-4 text-white sm:p-5 xl:p-[22px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    id="preview-saldo-title"
                    className="text-[13px] font-medium text-[var(--hero-sage)]"
                  >
                    Total saldo aktif
                  </span>
                  <span className="rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--hero-muted)]">
                    {wallets.length} dompet bebas · Sync Cloud
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.03em] tabular-nums text-white sm:text-[36px] sm:leading-10">
                      {formatCurrency(totalBalance)}
                    </h1>
                    <span className="rounded-full border border-[var(--hero-border)] bg-[var(--hero-pill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hero-sage)]">
                      {snapshot.deltaLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--hero-muted)] tabular-nums">
                    Surplus bersih {snapshot.label.split(" ")[0]}: +
                    {formatCurrency(snapshot.surplusTotal)} (rasio tabungan{" "}
                    {snapshot.savingsRatePct}%)
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3">
                      <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
                        Pemasukan {snapshot.label.split(" ")[0]}
                      </p>
                      <p className="mt-0.5 truncate text-[13.5px] sm:text-[15px] font-semibold tabular-nums text-[var(--hero-sage)]">
                        +{formatCurrency(snapshot.incomeTotal)}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-2 sm:px-3">
                      <p className="truncate text-[10.5px] sm:text-[11px] text-[var(--hero-muted)]">
                        Pengeluaran {snapshot.label.split(" ")[0]}
                      </p>
                      <p className="mt-0.5 truncate text-[13.5px] sm:text-[15px] font-semibold tabular-nums text-[#FCA5A5]">
                        -{formatCurrency(snapshot.expenseTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:grid sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setActiveModal("transfer");
                      }}
                      className="inline-flex h-9 flex-1 min-w-[112px] sm:min-w-0 items-center justify-center rounded-[10px] bg-[#A7F3D0] hover:bg-[#86EFAC] px-2 text-[11.5px] sm:text-[12px] font-semibold text-[#0F3D32] transition-colors duration-150"
                    >
                      Transfer Dompet
                    </button>
                    <Link
                      href="/wallets"
                      className="inline-flex h-9 flex-1 min-w-[92px] sm:min-w-0 items-center justify-center rounded-[10px] border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] px-2 text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150"
                    >
                      Bagi Saldo
                    </Link>
                    <Link
                      href="/reports"
                      className="inline-flex h-9 flex-1 min-w-[106px] sm:min-w-0 items-center justify-center rounded-[10px] border border-[var(--hero-border)] bg-[var(--hero-pill)] hover:bg-[#1D6352] px-2 text-[11.5px] sm:text-[12px] font-medium text-white transition-colors duration-150"
                    >
                      Export Laporan
                    </Link>
                  </div>
                </div>
              </section>

              {/* Right: Dompet Bebas Kamu 2x2 Tactile Grid */}
              <section
                aria-labelledby="preview-dompet-title"
                className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2
                      id="preview-dompet-title"
                      className="text-[16px] font-semibold tracking-tight text-foreground"
                    >
                      Dompet bebas kamu
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      Bebas buat nama dompet apa saja &amp; bagi saldo sesuai kebutuhan (mulai
                      kosong untuk akun baru)
                    </p>
                  </div>
                  <Link
                    href="/wallets"
                    className="inline-flex items-center gap-1 rounded-[10px] border border-border bg-surface-subtle hover:bg-surface-hover px-3 py-1.5 text-[12px] font-semibold text-brand transition-colors duration-150"
                  >
                    + Tambah Dompet
                  </Link>
                </div>

                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                  {wallets.map((w) => {
                    const share =
                      totalBalance > 0 ? Math.round((w.balance / totalBalance) * 100) : 0;
                    const active = selectedWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedWalletId(active ? null : w.id)}
                        aria-pressed={active}
                        className={cn(
                          "flex flex-col justify-between gap-2 rounded-2xl border p-3 text-left transition-colors duration-150",
                          active
                            ? "border-brand bg-brand-subtle"
                            : "border-border bg-background/85 hover:bg-surface-subtle"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              style={{ backgroundColor: w.accent }}
                              className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold text-white"
                            >
                              {w.abbr}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-foreground">
                                {w.name}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {w.typeLabel}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground-secondary">
                            {share}%
                          </span>
                        </div>

                        <p className="text-[17px] font-semibold tabular-nums text-foreground">
                          {formatCurrency(w.balance)}
                        </p>

                        <div className="h-[5px] w-full overflow-hidden rounded-full bg-border">
                          <div
                            style={{ width: `${Math.min(100, share)}%`, backgroundColor: w.accent }}
                            className="h-full rounded-full"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* LOWER 3-COLUMN ROW */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 xl:flex-1 xl:min-h-0">
              {/* Col 1: Arus Kas 6 Bulan */}
              <section
                aria-labelledby="preview-arus-kas-title"
                className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5 xl:h-full"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2
                        id="preview-arus-kas-title"
                        className="text-[16px] font-semibold tracking-tight text-foreground"
                      >
                        Arus kas 6 bulan
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Perbandingan pemasukan dan pengeluaran
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]">
                      {activeCashFlowPoint.period} +
                      {formatCompactCurrency(activeCashFlowPoint.surplus)}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#0F3D32] dark:bg-[#34D399]" />
                      Pemasukan
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#CBD5CF] dark:bg-[#2E473E]" />
                      Pengeluaran
                    </span>
                  </div>
                </div>

                <div className="grid flex-1 min-h-[190px] grid-cols-6 items-end gap-2 pt-2">
                  {snapshot.cashFlowSeries.map((point, index) => {
                    const isSelected = index === selectedFlowIndex;
                    const incH = Math.round((point.income / maxBarAmount) * 168);
                    const expH = Math.round((point.expense / maxBarAmount) * 168);
                    return (
                      <button
                        key={point.period}
                        type="button"
                        onClick={() => setSelectedFlowIndex(index)}
                        aria-pressed={isSelected}
                        aria-label={`${point.fullPeriod}: surplus ${formatCurrency(point.surplus)}`}
                        className="group flex h-full flex-col items-center justify-end gap-2 rounded-xl py-1"
                      >
                        <div className="flex items-end gap-1.5">
                          <span
                            style={{ height: `${incH}px` }}
                            className={cn(
                              "w-3.5 rounded-t-[5px] transition-colors duration-150",
                              isSelected
                                ? "bg-[#0F3D32] dark:bg-[#34D399]"
                                : "bg-[#4C7A6D] group-hover:bg-[#0F3D32] dark:bg-[#1D6F57]"
                            )}
                          />
                          <span
                            style={{ height: `${expH}px` }}
                            className="w-3.5 rounded-t-[5px] bg-[#CBD5CF] dark:bg-[#2E473E]"
                          />
                        </div>
                        <span
                          className={cn(
                            "text-[11px]",
                            isSelected
                              ? "font-bold text-brand"
                              : "font-medium text-muted-foreground"
                          )}
                        >
                          {point.period}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-[12px]">
                  <span className="font-medium text-muted-foreground">Rata-rata surplus bulanan</span>
                  <span className="font-semibold tabular-nums text-income">
                    {formatCurrency(avgSurplus)} · {snapshot.expenseDeltaLabel}
                  </span>
                </div>
              </section>

              {/* Col 2: Anggaran & Target + Hutang & Piutang */}
              <div className="lg:col-span-4 min-w-0 flex flex-col gap-3.5 xl:h-full">
                <section
                  aria-labelledby="preview-anggaran-title"
                  className="flex-1 flex flex-col justify-between gap-2.5 rounded-[22px] border border-border bg-surface p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="preview-anggaran-title"
                      className="text-[16px] font-semibold tracking-tight text-foreground"
                    >
                      Anggaran &amp; target
                    </h2>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                      {snapshot.meters.length} aktif
                    </span>
                  </div>

                  <div className="space-y-3">
                    {snapshot.meters.map((m) => (
                      <div key={m.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="truncate font-medium text-foreground">{m.label}</span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            {m.ratioText}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            style={{ width: `${m.pct}%` }}
                            className={cn("h-full rounded-full", m.barClass)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section
                  aria-labelledby="preview-debts-title"
                  className="shrink-0 flex flex-col justify-between gap-2.5 rounded-[22px] border border-border bg-surface p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="preview-debts-title"
                      className="text-[15px] font-semibold tracking-tight text-foreground"
                    >
                      Hutang &amp; piutang
                    </h2>
                    <span className="text-[14px] font-bold tabular-nums text-income">
                      Bersih +{formatCurrency(debtNet)}
                    </span>
                  </div>

                  <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      style={{ width: `${receivablePct}%` }}
                      className="h-full rounded-full bg-[#0D6E55] dark:bg-[#34D399]"
                    />
                    <div
                      style={{ width: `${100 - receivablePct}%` }}
                      className="h-full rounded-full bg-[#DC2626] dark:bg-[#F87171]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <div className="flex flex-1 min-w-[140px] items-center justify-between gap-2 rounded-xl border border-income-border bg-income-bg px-3 py-2">
                      <span className="text-[11px] font-medium text-muted-foreground">Piutang</span>
                      <span className="text-[12px] font-semibold tabular-nums text-income">
                        {formatCurrency(snapshot.receivableTotal)}
                      </span>
                    </div>
                    <div className="flex flex-1 min-w-[140px] items-center justify-between gap-2 rounded-xl border border-expense-border bg-expense-bg px-3 py-2">
                      <span className="text-[11px] font-medium text-muted-foreground">Hutang</span>
                      <span className="text-[12px] font-semibold tabular-nums text-expense">
                        {formatCurrency(snapshot.payableTotal)}
                      </span>
                    </div>
                  </div>
                </section>
              </div>

              {/* Col 3: Aktivitas Terbaru */}
              <section
                aria-labelledby="preview-aktivitas-title"
                className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5 xl:h-full"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2
                      id="preview-aktivitas-title"
                      className="text-[16px] font-semibold tracking-tight text-foreground"
                    >
                      Aktivitas terbaru
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      {selectedWalletId
                        ? "Filter dompet aktif"
                        : `${visibleTransactions.length} mutasi terakhir tersinkron`}
                    </p>
                  </div>
                  {selectedWalletId ? (
                    <button
                      type="button"
                      onClick={() => setSelectedWalletId(null)}
                      className="text-[12px] font-semibold text-brand hover:underline"
                    >
                      Reset
                    </button>
                  ) : (
                    <Link
                      href="/transactions"
                      className="text-[12px] font-semibold text-brand hover:underline"
                    >
                      Lihat semua
                    </Link>
                  )}
                </div>

                <ul className="flex-1 flex flex-col justify-between gap-2">
                  {visibleTransactions.map((tx) => {
                    const monoTone =
                      tx.type === "income"
                        ? "bg-[#D1FAE5] text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]"
                        : tx.type === "transfer"
                        ? "bg-transfer-bg text-transfer"
                        : tx.monogram === "LI"
                        ? "bg-expense-bg text-expense"
                        : tx.monogram === "BD"
                        ? "bg-warning-bg text-warning"
                        : "bg-surface-subtle text-muted-foreground";

                    const amtTone =
                      tx.type === "income"
                        ? "text-income"
                        : tx.type === "transfer"
                        ? "text-transfer"
                        : "text-foreground";

                    return (
                      <li
                        key={tx.id}
                        className="flex items-center justify-between gap-3 rounded-[14px] border border-border/80 bg-background/80 px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                              monoTone
                            )}
                          >
                            {tx.monogram}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                              {tx.description}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {tx.walletName} · {tx.category} · {tx.dateLabel}
                            </p>
                          </div>
                        </div>
                        <span
                          className={cn("shrink-0 text-[13px] font-semibold tabular-nums", amtTone)}
                        >
                          {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                          {formatCurrency(tx.amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Dock (< lg) */}
      <nav
        aria-label="Navigasi bawah pratinjau"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-safe pt-1.5 backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2">
          <Link
            href="/preview"
            aria-current="page"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand"
          >
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/transactions"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
            <span>Mutasi</span>
          </Link>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setActiveModal("transaction");
              }}
              aria-label="Catat transaksi contoh"
              className="flex h-11 w-11 -mt-1.5 items-center justify-center rounded-[14px] bg-[#0F3D32] text-white shadow-sm dark:bg-[#34D399] dark:text-[#05221A]"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <Link
            href="/wallets"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <Wallet className="h-5 w-5" aria-hidden="true" />
            <span>Dompet</span>
          </Link>
          <Link
            href="/login"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>Masuk</span>
          </Link>
        </div>
      </nav>

      {/* Interactive Simulation Modals */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveModal(null);
              setFormError(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-[22px] border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="preview-modal-title" className="text-base font-semibold text-foreground">
                  {activeModal === "transaction"
                    ? "Catat Transaksi (Data Contoh)"
                    : "Transfer Antar Dompet (Data Contoh)"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Perubahan hanya berlaku di sesi pratinjau ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  setFormError(null);
                }}
                aria-label="Tutup dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-expense-border bg-expense-bg px-3 py-2 text-xs text-expense"
              >
                {formError}
              </div>
            )}

            {activeModal === "transaction" ? (
              <form onSubmit={handleSubmitTransaction} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: "expense", label: "Uang Keluar" },
                      { key: "income", label: "Uang Masuk" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTxFormType(opt.key)}
                      aria-pressed={txFormType === opt.key}
                      className={cn(
                        "h-9 rounded-xl border text-xs font-semibold transition-colors duration-150",
                        txFormType === opt.key
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-border bg-surface-subtle text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="pv-desc" className="mb-1 block text-xs font-medium text-foreground">
                    Keterangan
                  </label>
                  <input
                    ref={modalInputRef}
                    id="pv-desc"
                    type="text"
                    value={txFormDesc}
                    onChange={(e) => setTxFormDesc(e.target.value)}
                    placeholder="Misal: Kopi Susu / Bonus Proyek"
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="pv-amt" className="mb-1 block text-xs font-medium text-foreground">
                      Nominal (Rp)
                    </label>
                    <input
                      id="pv-amt"
                      type="text"
                      inputMode="numeric"
                      value={txFormAmount}
                      onChange={(e) => setTxFormAmount(e.target.value)}
                      placeholder="45000"
                      className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm tabular-nums text-foreground focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pv-wallet" className="mb-1 block text-xs font-medium text-foreground">
                      Dompet
                    </label>
                    <select
                      id="pv-wallet"
                      value={txFormWallet}
                      onChange={(e) => setTxFormWallet(e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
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
                    <label htmlFor="pv-cat" className="mb-1 block text-xs font-medium text-foreground">
                      Kategori
                    </label>
                    <select
                      id="pv-cat"
                      value={txFormCategory}
                      onChange={(e) => setTxFormCategory(e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                    >
                      <option value="Makan & Harian">Makan &amp; Harian</option>
                      <option value="Tagihan & Rumah">Tagihan &amp; Rumah</option>
                      <option value="Transportasi">Transportasi</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      setFormError(null);
                    }}
                    className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-brand-foreground"
                  >
                    Simpan ke Pratinjau
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitTransfer} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="pv-from" className="mb-1 block text-xs font-medium text-foreground">
                      Dari Dompet
                    </label>
                    <select
                      id="pv-from"
                      value={transferFrom}
                      onChange={(e) => setTransferFrom(e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pv-to" className="mb-1 block text-xs font-medium text-foreground">
                      Ke Dompet
                    </label>
                    <select
                      id="pv-to"
                      value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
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
                  <label htmlFor="pv-trf-amt" className="mb-1 block text-xs font-medium text-foreground">
                    Nominal Transfer (Rp)
                  </label>
                  <input
                    ref={modalInputRef}
                    id="pv-trf-amt"
                    type="text"
                    inputMode="numeric"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="250000"
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm tabular-nums text-foreground focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      setFormError(null);
                    }}
                    className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-brand-foreground"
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
