"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, Plus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import type { Category, Transaction, TransactionType, Wallet } from "@/types/database";
import { deleteTransactionAction } from "@/app/actions/transactions";
import { formatCurrency } from "@/lib/format";
import { filterTransactions, summarizeTransactions } from "@/lib/transactions/filters";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { TransactionsTable } from "./transactions-table";
import { TransactionsMobileList } from "./transactions-mobile-list";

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

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        search,
        typeFilter,
        walletFilter,
        categoryFilter,
        startDate,
        endDate,
      }),
    [transactions, search, typeFilter, walletFilter, categoryFilter, startDate, endDate]
  );

  const summary = useMemo(() => summarizeTransactions(filtered), [filtered]);
  const hasInvalidDateRange = Boolean(startDate && endDate && startDate > endDate);

  const hasFilters = Boolean(
    search ||
      typeFilter !== "all" ||
      walletFilter !== "all" ||
      categoryFilter !== "all" ||
      startDate ||
      endDate
  );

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
          <TransactionsTable
            transactions={filtered}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
          <TransactionsMobileList
            transactions={filtered}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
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
