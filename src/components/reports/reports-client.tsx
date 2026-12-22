"use client";

import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText, Table as TableIcon } from "lucide-react";
import { toast } from "sonner";
import type { Transaction, TransactionType, Wallet } from "@/types/database";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  downloadReportCsv,
  downloadReportExcel,
  downloadReportPdf,
  filterReportTransactions,
  getMonthRange,
  getPresetDateRange,
  getTransactionTypeLabel,
  summarizeReportTransactions,
  type ReportPreset,
} from "@/lib/reports/export";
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

const PRESETS: ReadonlyArray<readonly [ReportPreset, string]> = [
  ["this-month", "Bulan Ini"],
  ["last-month", "Bulan Lalu"],
  ["last-3", "3 Bulan Terakhir"],
  ["this-year", "Tahun Ini"],
  ["all", "Semua Waktu"],
];

export function ReportsClient({ transactions, wallets, userName }: ReportsClientProps) {
  const initialRange = useMemo(() => getMonthRange(0), []);
  const [startDate, setStartDate] = useState(initialRange.start);
  const [endDate, setEndDate] = useState(initialRange.end);
  const [walletId, setWalletId] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [exporting, setExporting] = useState<string | null>(null);

  const applyPreset = (preset: ReportPreset) => {
    const range = getPresetDateRange(preset);
    setStartDate(range.start);
    setEndDate(range.end);
  };

  const filtered = useMemo(
    () =>
      filterReportTransactions(transactions, {
        startDate,
        endDate,
        walletId,
        typeFilter,
      }),
    [transactions, startDate, endDate, walletId, typeFilter]
  );

  const summary = useMemo(() => summarizeReportTransactions(filtered), [filtered]);
  const periodSlug = `${startDate || "awal"}_${endDate || "akhir"}`;

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      toast.error("Tidak ada data untuk diexport.");
      return;
    }
    setExporting("csv");
    try {
      downloadReportCsv(filtered, periodSlug);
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
      await downloadReportExcel({
        transactions: filtered,
        wallets,
        userName,
        startDate,
        endDate,
        summary,
        periodSlug,
      });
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
      await downloadReportPdf({
        transactions: filtered,
        userName,
        startDate,
        endDate,
        summary,
        periodSlug,
      });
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
          <Button variant="outline" onClick={handleExportCSV} loading={exporting === "csv"}>
            <TableIcon className="h-4 w-4" />
            <span>CSV</span>
          </Button>
          <Button variant="outline" onClick={handleExportExcel} loading={exporting === "xlsx"}>
            <FileSpreadsheet className="h-4 w-4" />
            <span>Excel</span>
          </Button>
          <Button onClick={handleExportPDF} loading={exporting === "pdf"}>
            <FileText className="h-4 w-4" />
            <span>Unduh PDF</span>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map(([key, label]) => (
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
                  <th scope="col" className="px-4 py-3">Tanggal</th>
                  <th scope="col" className="px-4 py-3">Tipe</th>
                  <th scope="col" className="px-4 py-3">Kategori</th>
                  <th scope="col" className="px-4 py-3">Dompet</th>
                  <th scope="col" className="px-4 py-3">Catatan</th>
                  <th scope="col" className="px-4 py-3 text-right">Nominal</th>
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
                        {getTransactionTypeLabel(tx.type)}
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
