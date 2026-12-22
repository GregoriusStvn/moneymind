import type { FileContent, Row, Sheet } from "write-excel-file/browser";
import type { Transaction, TransactionType, Wallet } from "@/types/database";
import { formatCurrency, formatDate } from "@/lib/format";

export type ReportPreset =
  | "this-month"
  | "last-month"
  | "last-3"
  | "this-year"
  | "all";

export interface ReportFilters {
  startDate: string;
  endDate: string;
  walletId: string;
  typeFilter: "all" | TransactionType;
}

export interface ReportSummary {
  income: number;
  expense: number;
  transfer: number;
  net: number;
}

export interface ReportExportContext {
  transactions: Transaction[];
  wallets: Wallet[];
  userName: string;
  startDate: string;
  endDate: string;
  summary: ReportSummary;
  periodSlug: string;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMonthRange(
  offsetMonths = 0,
  now: Date = new Date()
): { start: string; end: string } {
  const year = now.getFullYear();
  const month = now.getMonth() + offsetMonths;
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return { start: formatLocalDate(first), end: formatLocalDate(last) };
}

export function getPresetDateRange(
  preset: ReportPreset,
  now: Date = new Date()
): { start: string; end: string } {
  if (preset === "this-month") return getMonthRange(0, now);
  if (preset === "last-month") return getMonthRange(-1, now);
  if (preset === "last-3") {
    const first = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const current = getMonthRange(0, now);
    return { start: formatLocalDate(first), end: current.end };
  }
  if (preset === "this-year") {
    const year = now.getFullYear();
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
  return { start: "", end: "" };
}

export function getTransactionTypeLabel(type: TransactionType): string {
  if (type === "income") return "Pemasukan";
  if (type === "expense") return "Pengeluaran";
  return "Transfer";
}

export function filterReportTransactions(
  transactions: Transaction[],
  filters: ReportFilters
): Transaction[] {
  return transactions.filter((tx) => {
    if (filters.startDate && tx.transaction_date < filters.startDate) return false;
    if (filters.endDate && tx.transaction_date > filters.endDate) return false;
    if (filters.typeFilter !== "all" && tx.type !== filters.typeFilter) return false;
    if (
      filters.walletId !== "all" &&
      tx.wallet_id !== filters.walletId &&
      tx.to_wallet_id !== filters.walletId
    ) {
      return false;
    }
    return true;
  });
}

export function summarizeReportTransactions(
  transactions: Transaction[]
): ReportSummary {
  let income = 0;
  let expense = 0;
  let transfer = 0;

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (tx.type === "income") income += amount;
    else if (tx.type === "expense") expense += amount;
    else transfer += amount;
  }

  return { income, expense, transfer, net: income - expense };
}

export function escapeCsvCell(val: string | number): string {
  if (typeof val === "number") return String(val);
  let str = String(val ?? "");
  // Prevent spreadsheet formula injection when opened in Excel or Google Sheets.
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function buildReportCsv(transactions: Transaction[]): string {
  const headers = [
    "Tanggal",
    "Tipe",
    "Kategori",
    "Dompet",
    "Tujuan Transfer",
    "Nominal (IDR)",
    "Catatan",
  ];

  const rows = transactions.map((tx) => [
    tx.transaction_date,
    getTransactionTypeLabel(tx.type),
    tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "Tanpa Kategori"),
    tx.wallet?.name ?? "-",
    tx.to_wallet?.name ?? "-",
    Number(tx.amount),
    tx.note ?? "",
  ]);

  return (
    "\uFEFF" +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n")
  );
}

export function buildExcelSheets(
  params: Omit<ReportExportContext, "periodSlug">
): Sheet<FileContent>[] {
  const { transactions, wallets, userName, startDate, endDate, summary } = params;
  const periodLabel = `${startDate || "Awal"} s/d ${endDate || "Sekarang"}`;

  const summaryRows: Row[] = [
    [{ value: "Laporan Keuangan MoneyMind", type: String, fontWeight: "bold" }, null],
    [{ value: "Pemilik Akun", type: String }, { value: userName, type: String }],
    [{ value: "Periode", type: String }, { value: periodLabel, type: String }],
    [
      { value: "Jumlah Transaksi", type: String },
      { value: transactions.length, type: Number, format: "#,##0" },
    ],
    [
      { value: "Total Pemasukan", type: String },
      { value: summary.income, type: Number, format: "#,##0" },
    ],
    [
      { value: "Total Pengeluaran", type: String },
      { value: summary.expense, type: Number, format: "#,##0" },
    ],
    [
      { value: "Selisih Bersih", type: String },
      { value: summary.net, type: Number, format: "#,##0" },
    ],
    [
      { value: "Total Transfer", type: String },
      { value: summary.transfer, type: Number, format: "#,##0" },
    ],
    [null, null],
    [
      { value: "Ringkasan Saldo Dompet Aktif", type: String, fontWeight: "bold" },
      { value: "Saldo (IDR)", type: String, fontWeight: "bold" },
    ],
    ...wallets
      .filter((wallet) => !wallet.is_archived)
      .map<Row>((wallet) => [
        { value: wallet.name, type: String },
        { value: Number(wallet.balance), type: Number, format: "#,##0" },
      ]),
  ];

  const txHeaderRow: Row = [
    { value: "Tanggal", type: String, fontWeight: "bold" },
    { value: "Tipe", type: String, fontWeight: "bold" },
    { value: "Kategori", type: String, fontWeight: "bold" },
    { value: "Dompet", type: String, fontWeight: "bold" },
    { value: "Tujuan Transfer", type: String, fontWeight: "bold" },
    { value: "Nominal (IDR)", type: String, fontWeight: "bold" },
    { value: "Catatan", type: String, fontWeight: "bold" },
  ];

  const txRows: Row[] = [
    txHeaderRow,
    ...transactions.map<Row>((tx) => [
      { value: tx.transaction_date, type: String },
      { value: getTransactionTypeLabel(tx.type), type: String },
      {
        value:
          tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "Tanpa Kategori"),
        type: String,
      },
      { value: tx.wallet?.name ?? "-", type: String },
      { value: tx.to_wallet?.name ?? "-", type: String },
      { value: Number(tx.amount), type: Number, format: "#,##0" },
      { value: tx.note ?? "", type: String },
    ]),
  ];

  return [
    {
      sheet: "Ringkasan",
      data: summaryRows,
      columns: [{ width: 30 }, { width: 24 }],
    },
    {
      sheet: "Rincian Transaksi",
      data: txRows,
      columns: [
        { width: 13 },
        { width: 14 },
        { width: 20 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 32 },
      ],
    },
  ];
}

export function downloadReportCsv(
  transactions: Transaction[],
  periodSlug: string
): void {
  const csv = buildReportCsv(transactions);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `moneymind-laporan-${periodSlug}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadReportExcel(
  context: ReportExportContext
): Promise<void> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const sheets = buildExcelSheets(context);
  await writeXlsxFile(sheets, { worker: false }).toFile(
    `moneymind-laporan-${context.periodSlug}.xlsx`
  );
}

export async function downloadReportPdf(
  context: Omit<ReportExportContext, "wallets">
): Promise<void> {
  const { transactions, userName, startDate, endDate, summary, periodSlug } = context;
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text("Laporan Keuangan MoneyMind", 14, 18);

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Akun: ${userName}   |   Periode: ${startDate || "Awal"} s/d ${endDate || "Sekarang"}`,
    14,
    24
  );

  autoTable(doc, {
    startY: 30,
    head: [["Pemasukan", "Pengeluaran", "Selisih Bersih", "Jumlah Transaksi"]],
    body: [
      [
        formatCurrency(summary.income),
        formatCurrency(summary.expense),
        formatCurrency(summary.net),
        String(transactions.length),
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [24, 24, 27], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9.5, fontStyle: "bold" },
  });

  const lastTableY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 52;

  autoTable(doc, {
    startY: lastTableY + 8,
    head: [["Tanggal", "Tipe", "Kategori", "Dompet", "Catatan", "Nominal"]],
    body: transactions.map((tx) => [
      formatDate(tx.transaction_date),
      getTransactionTypeLabel(tx.type),
      tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "-"),
      tx.type === "transfer"
        ? `${tx.wallet?.name ?? "-"} -> ${tx.to_wallet?.name ?? "-"}`
        : (tx.wallet?.name ?? "-"),
      tx.note ?? "-",
      `${tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}${formatCurrency(Number(tx.amount))}`,
    ]),
    theme: "striped",
    headStyles: { fillColor: [15, 61, 50], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    columnStyles: { 5: { halign: "right" } },
  });

  doc.save(`moneymind-laporan-${periodSlug}.pdf`);
}
