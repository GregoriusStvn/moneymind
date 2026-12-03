"use client";

import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText, Table as TableIcon } from "lucide-react";
import { toast } from "sonner";
import type { Transaction, TransactionType, Wallet } from "@/types/database";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

interface ReportsClientProps {
  transactions: Transaction[];
  wallets: Wallet[];
  userName: string;
}

function getMonthRange(offsetMonths = 0): { start: string; end: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + offsetMonths;
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start: fmt(first), end: fmt(last) };
}

function typeLabel(type: TransactionType): string {
  if (type === "income") return "Pemasukan";
  if (type === "expense") return "Pengeluaran";
  return "Transfer";
}

export function ReportsClient({ transactions, wallets, userName }: ReportsClientProps) {
  const initialRange = useMemo(() => getMonthRange(0), []);
  const [startDate, setStartDate] = useState(initialRange.start);
  const [endDate, setEndDate] = useState(initialRange.end);
  const [walletId, setWalletId] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [exporting, setExporting] = useState<string | null>(null);

  const applyPreset = (preset: "this-month" | "last-month" | "last-3" | "this-year" | "all") => {
    const now = new Date();
    if (preset === "this-month") {
      const r = getMonthRange(0);
      setStartDate(r.start);
      setEndDate(r.end);
    } else if (preset === "last-month") {
      const r = getMonthRange(-1);
      setStartDate(r.start);
      setEndDate(r.end);
    } else if (preset === "last-3") {
      const first = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const r = getMonthRange(0);
      setStartDate(
        `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-01`
      );
      setEndDate(r.end);
    } else if (preset === "this-year") {
      setStartDate(`${now.getFullYear()}-01-01`);
      setEndDate(`${now.getFullYear()}-12-31`);
    } else {
      setStartDate("");
      setEndDate("");
    }
  };

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (startDate && tx.transaction_date < startDate) return false;
      if (endDate && tx.transaction_date > endDate) return false;
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (walletId !== "all" && tx.wallet_id !== walletId && tx.to_wallet_id !== walletId) {
        return false;
      }
      return true;
    });
  }, [transactions, startDate, endDate, walletId, typeFilter]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let transfer = 0;
    for (const tx of filtered) {
      const amt = Number(tx.amount);
      if (tx.type === "income") income += amt;
      else if (tx.type === "expense") expense += amt;
      else transfer += amt;
    }
    return { income, expense, transfer, net: income - expense };
  }, [filtered]);

  const periodSlug = `${startDate || "awal"}_${endDate || "akhir"}`;

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      toast.error("Tidak ada data untuk diexport.");
      return;
    }
    setExporting("csv");
    try {
      const headers = ["Tanggal", "Tipe", "Kategori", "Dompet", "Tujuan Transfer", "Nominal (IDR)", "Catatan"];
      const escapeCell = (val: string | number) => {
        if (typeof val === "number") return String(val);
        let str = String(val ?? "");
        // Prevent CSV formula injection when opened in Excel/Sheets
        if (/^[=+\-@\t\r]/.test(str)) {
          str = `'${str}`;
        }
        return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };
      const rows = filtered.map((tx) => [
        tx.transaction_date,
        typeLabel(tx.type),
        tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "Tanpa Kategori"),
        tx.wallet?.name ?? "-",
        tx.to_wallet?.name ?? "-",
        Number(tx.amount),
        tx.note ?? "",
      ]);

      const csv =
        "\uFEFF" +
        [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `moneymind-laporan-${periodSlug}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Laporan CSV berhasil diunduh.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportExcel = async () => {
    if (filtered.length === 0) {
      toast.error("Tidak ada data untuk diexport.");
      return;
    }
    setExporting("xlsx");
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();

      const summaryRows = [
        ["Laporan Keuangan MoneyMind", ""],
        ["Pemilik Akun", userName],
        ["Periode", `${startDate || "Awal"} s/d ${endDate || "Sekarang"}`],
        ["Jumlah Transaksi", filtered.length],
        ["Total Pemasukan", summary.income],
        ["Total Pengeluaran", summary.expense],
        ["Selisih Bersih", summary.net],
        ["Total Transfer", summary.transfer],
        ["", ""],
        ["Ringkasan Saldo Dompet Aktif", "Saldo (IDR)"],
        ...wallets
          .filter((w) => !w.is_archived)
          .map((w) => [w.name, Number(w.balance)]),
      ];

      const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
      wsSummary["!cols"] = [{ wch: 28 }, { wch: 24 }];
      XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");

      const txRows = filtered.map((tx) => ({
        Tanggal: tx.transaction_date,
        Tipe: typeLabel(tx.type),
        Kategori: tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "Tanpa Kategori"),
        Dompet: tx.wallet?.name ?? "-",
        "Tujuan Transfer": tx.to_wallet?.name ?? "-",
        "Nominal (IDR)": Number(tx.amount),
        Catatan: tx.note ?? "",
      }));

      const wsTx = XLSX.utils.json_to_sheet(txRows);
      wsTx["!cols"] = [
        { wch: 13 },
        { wch: 14 },
        { wch: 20 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 32 },
      ];
      XLSX.utils.book_append_sheet(wb, wsTx, "Rincian Transaksi");

      XLSX.writeFile(wb, `moneymind-laporan-${periodSlug}.xlsx`);
      toast.success("Laporan Excel (.xlsx) berhasil diunduh.");
    } catch {
      toast.error("Gagal membuat file Excel.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportPDF = async () => {
    if (filtered.length === 0) {
      toast.error("Tidak ada data untuk diexport.");
      return;
    }
    setExporting("pdf");
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      doc.setFontSize(16);
      doc.setTextColor(9, 9, 11);
      doc.text("Laporan Keuangan MoneyMind", 14, 18);

      doc.setFontSize(9.5);
      doc.setTextColor(113, 113, 122);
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
            String(filtered.length),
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
        body: filtered.map((tx) => [
          formatDate(tx.transaction_date),
          typeLabel(tx.type),
          tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "-"),
          tx.type === "transfer"
            ? `${tx.wallet?.name ?? "-"} -> ${tx.to_wallet?.name ?? "-"}`
            : (tx.wallet?.name ?? "-"),
          tx.note ?? "-",
          `${tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}${formatCurrency(Number(tx.amount))}`,
        ]),
        theme: "striped",
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        columnStyles: { 5: { halign: "right" } },
      });

      doc.save(`moneymind-laporan-${periodSlug}.pdf`);
      toast.success("Laporan PDF berhasil diunduh.");
    } catch {
      toast.error("Gagal membuat file PDF.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Laporan & Export
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter periode transaksi lalu unduh laporan bersih dalam format CSV, Excel, atau PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportCSV}
            loading={exporting === "csv"}
          >
            <TableIcon className="h-4 w-4" />
            <span>CSV</span>
          </Button>
          <Button
            variant="outline"
            onClick={handleExportExcel}
            loading={exporting === "xlsx"}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Excel</span>
          </Button>
          <Button onClick={handleExportPDF} loading={exporting === "pdf"}>
            <FileText className="h-4 w-4" />
            <span>Unduh PDF</span>
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["this-month", "Bulan Ini"],
                ["last-month", "Bulan Lalu"],
                ["last-3", "3 Bulan Terakhir"],
                ["this-year", "Tahun Ini"],
                ["all", "Semua Waktu"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-border bg-surface-subtle px-3 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="rep-start">Dari Tanggal</Label>
              <Input
                id="rep-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rep-end">Sampai Tanggal</Label>
              <Input
                id="rep-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rep-wallet">Dompet</Label>
              <Select
                id="rep-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
              >
                <option value="all">Semua Dompet</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="rep-type">Tipe Transaksi</Label>
              <Select
                id="rep-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
              >
                <option value="all">Semua Tipe</option>
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
                <option value="transfer">Transfer</option>
              </Select>
            </div>
          </div>

          {startDate && endDate && startDate > endDate && (
            <p role="alert" className="text-xs font-medium text-expense">
              Rentang tanggal tidak valid: &quot;Dari Tanggal&quot; lebih besar dari &quot;Sampai Tanggal&quot;.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Pemasukan</p>
            <p className="mt-1 text-lg font-semibold text-income tabular-nums">
              +{formatCurrency(summary.income)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Pengeluaran</p>
            <p className="mt-1 text-lg font-semibold text-expense tabular-nums">
              -{formatCurrency(summary.expense)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Arus Kas Bersih</p>
            <p
              className={cn(
                "mt-1 text-lg font-semibold tabular-nums",
                summary.net >= 0 ? "text-foreground" : "text-expense"
              )}
            >
              {summary.net >= 0 ? "+" : ""}
              {formatCurrency(summary.net)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Jumlah Baris</p>
            <p className="mt-1 text-lg font-semibold text-foreground tabular-nums">
              {filtered.length} transaksi
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Preview Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Download}
          title="Belum ada transaksi di periode ini"
          description="Ubah rentang tanggal atau filter di atas untuk menampilkan data yang siap diexport."
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-label="Pratinjau laporan transaksi"
            className="max-h-[55vh] overflow-auto"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-xs font-medium text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Tanggal
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Tipe
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Kategori
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Dompet
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Catatan
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Nominal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">
                      {formatDate(tx.transaction_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge
                        variant={
                          tx.type === "income"
                            ? "income"
                            : tx.type === "expense"
                              ? "expense"
                              : "transfer"
                        }
                      >
                        {typeLabel(tx.type)}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                      {tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? "-")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-foreground-secondary">
                      {tx.type === "transfer"
                        ? `${tx.wallet?.name ?? "-"} → ${tx.to_wallet?.name ?? "-"}`
                        : (tx.wallet?.name ?? "-")}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-muted-foreground">
                      {tx.note || "-"}
                    </td>
                    <td
                      className={cn(
                        "whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums",
                        tx.type === "income"
                          ? "text-income"
                          : tx.type === "expense"
                            ? "text-expense"
                            : "text-transfer"
                      )}
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                      {formatCurrency(Number(tx.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
