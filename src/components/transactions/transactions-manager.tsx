"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Transaction, TransactionType, Wallet } from "@/types/database";
import { deleteTransactionAction } from "@/app/actions/transactions";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { DynamicIcon } from "@/components/ui/icon-map";
import { TransactionModal } from "@/components/transactions/transaction-modal";

interface TransactionsManagerProps {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
}

export function TransactionsManager({
  transactions,
  wallets,
  categories,
}: TransactionsManagerProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [walletFilter, setWalletFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<TransactionType>("expense");
  const [editing, setEditing] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (
        walletFilter !== "all" &&
        tx.wallet_id !== walletFilter &&
        tx.to_wallet_id !== walletFilter
      ) {
        return false;
      }
      if (categoryFilter !== "all" && tx.category_id !== categoryFilter) return false;
      if (startDate && tx.transaction_date < startDate) return false;
      if (endDate && tx.transaction_date > endDate) return false;
      if (q) {
        const haystack = [
          tx.note,
          tx.category?.name,
          tx.wallet?.name,
          tx.to_wallet?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, search, typeFilter, walletFilter, categoryFilter, startDate, endDate]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === "income") income += Number(tx.amount);
      else if (tx.type === "expense") expense += Number(tx.amount);
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const hasInvalidDateRange = Boolean(startDate && endDate && startDate > endDate);

  const hasFilters =
    search ||
    typeFilter !== "all" ||
    walletFilter !== "all" ||
    categoryFilter !== "all" ||
    startDate ||
    endDate;

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setWalletFilter("all");
    setCategoryFilter("all");
    setStartDate("");
    setEndDate("");
  };

  const openCreate = (nextType: TransactionType = "expense") => {
    setEditing(null);
    setDefaultType(nextType);
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setModalOpen(true);
  };

  const handleDelete = async (tx: Transaction) => {
    if (!window.confirm("Hapus transaksi ini? Saldo dompet akan otomatis dikembalikan.")) {
      return;
    }
    const res = await deleteTransactionAction(tx.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Transaksi dihapus dan saldo disesuaikan.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Transaksi</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Riwayat lengkap uang masuk, uang keluar, dan transfer antar dompet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => openCreate("transfer")}>
            <ArrowLeftRight className="h-4 w-4" />
            <span>Transfer</span>
          </Button>
          <Button onClick={() => openCreate("expense")}>
            <Plus className="h-4 w-4" />
            <span>Catat Transaksi</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Pemasukan (Terfilter)</p>
            <p className="mt-1 text-lg font-semibold text-income tabular-nums">
              +{formatCurrency(summary.income)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Pengeluaran (Terfilter)</p>
            <p className="mt-1 text-lg font-semibold text-expense tabular-nums">
              -{formatCurrency(summary.expense)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Selisih Bersih</p>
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
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                enterKeyHint="search"
                aria-label="Cari transaksi"
                placeholder="Cari catatan, kategori, dompet..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              aria-label="Filter tipe transaksi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
            >
              <option value="all">Semua Tipe</option>
              <option value="expense">Uang Keluar</option>
              <option value="income">Uang Masuk</option>
              <option value="transfer">Transfer</option>
            </Select>

            <Select
              aria-label="Filter dompet"
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
            >
              <option value="all">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>

            <Input
              type="date"
              aria-label="Dari tanggal"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <Input
              type="date"
              aria-label="Sampai tanggal"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {hasInvalidDateRange && (
            <p role="alert" className="mt-3 text-xs font-medium text-expense">
              Rentang tanggal tidak valid: &quot;Dari tanggal&quot; lebih besar dari &quot;Sampai tanggal&quot;.
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Select
                aria-label="Filter kategori"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[38px] h-9 w-auto text-xs"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type === "income" ? "Masuk" : "Keluar"})
                  </option>
                ))}
              </Select>
              <span className="text-xs text-muted-foreground">
                {filtered.length} transaksi ditampilkan
              </span>
            </div>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filter</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Transactions List / Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={hasFilters ? "Tidak ada transaksi yang cocok" : "Belum ada transaksi"}
          description={
            hasFilters
              ? "Coba ubah atau reset filter pencarian kamu."
              : "Mulai catat pemasukan, pengeluaran, atau transfer pertamamu."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filter
              </Button>
            ) : (
              <Button onClick={() => openCreate("expense")}>
                <Plus className="h-4 w-4" />
                Catat Transaksi
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Semantic Accessible Table */}
          <Card className="hidden overflow-hidden md:block">
            <div
              tabIndex={0}
              role="region"
              aria-label="Daftar riwayat transaksi"
              className="max-h-[65vh] overflow-auto"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-xs font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Tanggal
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Kategori & Catatan
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Dompet
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Tipe
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Nominal
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {filtered.map((tx) => (
                    <tr key={tx.id} className="transition-colors hover:bg-surface-hover">
                      <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground tabular-nums">
                        {formatDate(tx.transaction_date)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle"
                            style={{
                              color:
                                tx.type === "transfer"
                                  ? "var(--transfer)"
                                  : tx.category?.color || "var(--muted-foreground)",
                            }}
                          >
                            {tx.type === "transfer" ? (
                              <ArrowLeftRight className="h-4 w-4" />
                            ) : (
                              <DynamicIcon name={tx.category?.icon} className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {tx.type === "transfer"
                                ? "Transfer Antar Dompet"
                                : tx.category?.name || "Tanpa Kategori"}
                            </p>
                            {tx.note && (
                              <p className="max-w-xs truncate text-xs text-muted-foreground">
                                {tx.note}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-foreground-secondary">
                        {tx.type === "transfer" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                            <span>{tx.wallet?.name ?? "-"}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{tx.to_wallet?.name ?? "-"}</span>
                          </span>
                        ) : (
                          tx.wallet?.name ?? "-"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Badge
                          variant={
                            tx.type === "income"
                              ? "income"
                              : tx.type === "expense"
                                ? "expense"
                                : "transfer"
                          }
                        >
                          {tx.type === "income"
                            ? "Masuk"
                            : tx.type === "expense"
                              ? "Keluar"
                              : "Transfer"}
                        </Badge>
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums",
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
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(tx)}
                            aria-label="Edit transaksi"
                            className="min-h-[36px] min-w-[36px] h-9 w-9"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(tx)}
                            aria-label="Hapus transaksi"
                            className="min-h-[36px] min-w-[36px] h-9 w-9 text-expense hover:text-expense"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards */}
          <div className="space-y-2.5 md:hidden">
            {filtered.map((tx) => (
              <Card key={tx.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          tx.type === "income"
                            ? "border-income-border bg-income-bg text-income"
                            : tx.type === "expense"
                              ? "border-expense-border bg-expense-bg text-expense"
                              : "border-transfer-border bg-transfer-bg text-transfer"
                        )}
                      >
                        {tx.type === "income" ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : tx.type === "expense" ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowLeftRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {tx.type === "transfer"
                            ? `${tx.wallet?.name ?? "-"} → ${tx.to_wallet?.name ?? "-"}`
                            : tx.category?.name || "Tanpa Kategori"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(tx.transaction_date)}
                          {tx.type !== "transfer" && tx.wallet?.name ? ` · ${tx.wallet.name}` : ""}
                        </p>
                      </div>
                    </div>

                    <p
                      className={cn(
                        "shrink-0 text-sm font-semibold tabular-nums",
                        tx.type === "income"
                          ? "text-income"
                          : tx.type === "expense"
                            ? "text-expense"
                            : "text-transfer"
                      )}
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                      {formatCurrency(Number(tx.amount))}
                    </p>
                  </div>

                  {tx.note && (
                    <p className="mt-2.5 text-xs text-foreground-secondary">{tx.note}</p>
                  )}

                  <div className="mt-3 flex justify-end gap-1 border-t border-border pt-2">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(tx)}>
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(tx)}
                      className="text-expense hover:text-expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wallets={wallets}
        categories={categories}
        editing={editing}
        defaultType={defaultType}
      />
    </div>
  );
}
