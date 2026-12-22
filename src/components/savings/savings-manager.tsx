"use client";

import React, { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { SavingsGoal, Wallet } from "@/types/database";
import { deleteSavingsGoalAction } from "@/app/actions/savings";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SavingsDepositModal, SavingsGoalModal } from "./savings-modals";

interface SavingsManagerProps {
  goals: SavingsGoal[];
  wallets: Wallet[];
}

export function SavingsManager({ goals, wallets }: SavingsManagerProps) {
  const activeWallets = useMemo(() => wallets.filter((w) => !w.is_archived), [wallets]);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalSession, setGoalSession] = useState(0);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);

  const totals = useMemo(() => {
    const saved = goals.reduce((acc, g) => acc + Number(g.current_amount), 0);
    const target = goals.reduce((acc, g) => acc + Number(g.target_amount), 0);
    const completed = goals.filter((g) => g.status === "completed").length;
    return { saved, target, completed };
  }, [goals]);

  const openCreate = () => {
    setEditingGoal(null);
    setGoalSession((s) => s + 1);
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalSession((s) => s + 1);
    setGoalModalOpen(true);
  };

  const handleDelete = async (g: SavingsGoal) => {
    if (!window.confirm(`Hapus target tabungan "${g.name}"?`)) return;
    const res = await deleteSavingsGoalAction(g.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Target tabungan dihapus.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Target Tabungan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rencanakan dana darurat, barang impian, atau liburan dan pantau progresnya.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Tambah Target</span>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Terkumpul</p>
            <p className="mt-1 text-xl font-semibold text-income tabular-nums">
              {formatCurrency(totals.saved)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Seluruh Target</p>
            <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
              {formatCurrency(totals.target)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Target Tercapai</p>
            <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
              {totals.completed} / {goals.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="Belum ada target tabungan"
          description="Buat target tabungan pertamamu agar menabung lebih terukur dan konsisten."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Buat Target Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const current = Number(g.current_amount);
            const target = Number(g.target_amount);
            const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
            const remaining = Math.max(0, target - current);
            const isCompleted = g.status === "completed" || current >= target;

            return (
              <Card key={g.id} className="overflow-hidden">
                <div className="h-1 w-full" style={{ backgroundColor: g.color }} />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-foreground">
                        {g.name}
                      </h3>
                      {g.deadline && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Target {formatDate(g.deadline)}</span>
                        </p>
                      )}
                    </div>
                    <Badge variant={isCompleted ? "income" : "default"}>
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Tercapai
                        </>
                      ) : (
                        `${pct}%`
                      )}
                    </Badge>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatCurrency(current)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        dari {formatCurrency(target)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isCompleted ? "var(--income)" : g.color,
                        }}
                      />
                    </div>
                    {!isCompleted && (
                      <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                        Kurang {formatCurrency(remaining)} lagi
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Button size="sm" onClick={() => setDepositGoal(g)}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Setor</span>
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(g)}>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(g)}
                        className="text-expense hover:text-expense"
                        aria-label={`Hapus target ${g.name}`}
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

      <SavingsGoalModal
        key={`goal-form-${goalSession}`}
        open={goalModalOpen}
        editingGoal={editingGoal}
        onClose={() => setGoalModalOpen(false)}
      />

      <SavingsDepositModal
        key={depositGoal?.id ?? "goal-deposit-none"}
        goal={depositGoal}
        activeWallets={activeWallets}
        onClose={() => setDepositGoal(null)}
      />
    </div>
  );
}
