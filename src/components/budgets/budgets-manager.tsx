"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Budget, Category } from "@/types/database";
import { deleteBudgetAction, upsertBudgetAction } from "@/app/actions/budgets";
import { formatCurrency, formatMonthYear } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { DynamicIcon } from "@/components/ui/icon-map";

interface BudgetsManagerProps {
  month: number;
  year: number;
  budgets: Budget[];
  expenseCategories: Category[];
  spentByCategory: Record<string, number>;
}

export function BudgetsManager({
  month,
  year,
  budgets,
  expenseCategories,
  spentByCategory,
}: BudgetsManagerProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [amountLimit, setAmountLimit] = useState(0);
  const [saving, setSaving] = useState(false);

  const navigateMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    router.push(`/budgets?month=${d.getMonth() + 1}&year=${d.getFullYear()}`);
  };

  const totals = useMemo(() => {
    const limit = budgets.reduce((acc, b) => acc + Number(b.amount_limit), 0);
    const spent = budgets.reduce((acc, b) => acc + (spentByCategory[b.category_id] ?? 0), 0);
    return { limit, spent, remaining: limit - spent };
  }, [budgets, spentByCategory]);

  const openCreate = () => {
    const budgetedIds = new Set(budgets.map((b) => b.category_id));
    const firstAvailable =
      expenseCategories.find((c) => !budgetedIds.has(c.id)) ?? expenseCategories[0];
    setCategoryId(firstAvailable?.id ?? "");
    setAmountLimit(0);
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setCategoryId(b.category_id);
    setAmountLimit(Number(b.amount_limit));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || amountLimit <= 0) {
      toast.error("Pilih kategori dan masukkan nominal batas anggaran.");
      return;
    }
    setSaving(true);
    const res = await upsertBudgetAction({ categoryId, amountLimit, month, year });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Anggaran berhasil disimpan.");
    setModalOpen(false);
  };

  const handleDelete = async (b: Budget) => {
    if (!window.confirm(`Hapus anggaran untuk kategori "${b.category?.name ?? "ini"}"?`)) {
      return;
    }
    const res = await deleteBudgetAction(b.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Anggaran dihapus.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Anggaran Bulanan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Batasi pengeluaran per kategori agar keuangan tetap terkendali setiap bulan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => navigateMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[132px] px-2 text-center text-sm font-medium text-foreground">
              {formatMonthYear(month, year)}
            </span>
            <button
              type="button"
              onClick={() => navigateMonth(1)}
              aria-label="Bulan berikutnya"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Atur Anggaran</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Limit Anggaran</p>
            <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
              {formatCurrency(totals.limit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Terpakai Bulan Ini</p>
            <p className="mt-1 text-xl font-semibold text-expense tabular-nums">
              {formatCurrency(totals.spent)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Sisa Anggaran</p>
            <p
              className={cn(
                "mt-1 text-xl font-semibold tabular-nums",
                totals.remaining < 0 ? "text-expense" : "text-income"
              )}
            >
              {formatCurrency(totals.remaining)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Budget List */}
      {budgets.length === 0 ? (
        <EmptyState
          icon={Target}
          title={`Belum ada anggaran untuk ${formatMonthYear(month, year)}`}
          description="Tetapkan batas bulanan pada kategori seperti Makan & Minum atau Belanja untuk memantau realisasinya."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Buat Anggaran Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const spent = spentByCategory[b.category_id] ?? 0;
            const limit = Number(b.amount_limit);
            const rawPct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const barPct = Math.min(100, rawPct);
            const isOver = spent > limit;
            const isWarn = !isOver && rawPct >= 80;

            return (
              <Card key={b.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                        style={{ color: b.category?.color || "var(--brand)" }}
                      >
                        <DynamicIcon name={b.category?.icon} className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          {b.category?.name ?? "Kategori"}
                        </h3>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Terpakai {formatCurrency(spent)} dari {formatCurrency(limit)}
                        </p>
                      </div>
                    </div>

                    <Badge variant={isOver ? "expense" : isWarn ? "warning" : "income"}>
                      {isOver ? "Melebihi Batas" : isWarn ? "Waspada" : "Aman"} · {rawPct}%
                    </Badge>
                  </div>

                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        isOver ? "bg-expense" : isWarn ? "bg-warning" : "bg-brand"
                      )}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        isOver ? "text-expense" : "text-muted-foreground"
                      )}
                    >
                      {isOver
                        ? `Lebih ${formatCurrency(spent - limit)}`
                        : `Sisa ${formatCurrency(limit - spent)}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(b)}>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Ubah</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(b)}
                        className="text-expense hover:text-expense"
                        aria-label="Hapus anggaran"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Atur Batas Anggaran"
        description={`Periode ${formatMonthYear(month, year)}`}
      >
        {expenseCategories.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Belum ada kategori pengeluaran. Tambahkan minimal satu kategori pengeluaran terlebih dahulu sebelum mengatur anggaran bulanan.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Tutup
              </Button>
              <Link
                href="/categories"
                onClick={() => setModalOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition-colors hover:bg-brand-hover"
              >
                Kelola Kategori
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="budget-category">Kategori Pengeluaran</Label>
              <Select
                id="budget-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="budget-limit">Batas Maksimal Bulan Ini</Label>
              <CurrencyInput
                id="budget-limit"
                value={amountLimit}
                onChange={setAmountLimit}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                Simpan Anggaran
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
