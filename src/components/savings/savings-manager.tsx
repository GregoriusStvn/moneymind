"use client";

import React, { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { SavingsGoal, Wallet } from "@/types/database";
import {
  addSavingsContributionAction,
  createSavingsGoalAction,
  deleteSavingsGoalAction,
  updateSavingsGoalAction,
} from "@/app/actions/savings";
import { formatCurrency, formatDate, getTodayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput, Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { COLOR_SWATCHES } from "@/components/ui/icon-map";

interface SavingsManagerProps {
  goals: SavingsGoal[];
  wallets: Wallet[];
}

export function SavingsManager({ goals, wallets }: SavingsManagerProps) {
  const activeWallets = useMemo(() => wallets.filter((w) => !w.is_archived), [wallets]);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState(0);
  const [deadline, setDeadline] = useState("");
  const [color, setColor] = useState("#0F3D32");
  const [savingGoal, setSavingGoal] = useState(false);

  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState(0);
  const [depositWalletId, setDepositWalletId] = useState("");
  const [depositDate, setDepositDate] = useState(getTodayISO());
  const [depositNote, setDepositNote] = useState("");
  const [savingDeposit, setSavingDeposit] = useState(false);

  const totals = useMemo(() => {
    const saved = goals.reduce((acc, g) => acc + Number(g.current_amount), 0);
    const target = goals.reduce((acc, g) => acc + Number(g.target_amount), 0);
    const completed = goals.filter((g) => g.status === "completed").length;
    return { saved, target, completed };
  }, [goals]);

  const openCreate = () => {
    setEditingGoal(null);
    setName("");
    setTargetAmount(0);
    setDeadline("");
    setColor("#0F3D32");
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetAmount(Number(g.target_amount));
    setDeadline(g.deadline ?? "");
    setColor(g.color);
    setGoalModalOpen(true);
  };

  const openDeposit = (g: SavingsGoal) => {
    setDepositGoal(g);
    setDepositAmount(0);
    setDepositWalletId(activeWallets[0]?.id ?? "");
    setDepositDate(getTodayISO());
    setDepositNote("");
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Nama target tabungan wajib diisi.");
      return;
    }
    if (targetAmount <= 0) {
      toast.error("Nominal target tabungan harus lebih dari Rp 0.");
      return;
    }
    setSavingGoal(true);
    const payload = {
      name: trimmedName,
      targetAmount,
      deadline: deadline || null,
      color,
    };
    const res = editingGoal
      ? await updateSavingsGoalAction(editingGoal.id, payload)
      : await createSavingsGoalAction(payload);
    setSavingGoal(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(editingGoal ? "Target tabungan diperbarui." : "Target tabungan dibuat.");
    setGoalModalOpen(false);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal || depositAmount <= 0) {
      toast.error("Masukkan nominal setoran.");
      return;
    }
    setSavingDeposit(true);
    const res = await addSavingsContributionAction({
      goalId: depositGoal.id,
      amount: depositAmount,
      walletId: depositWalletId || null,
      note: depositNote.trim() || null,
      contributedAt: depositDate,
    });
    setSavingDeposit(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Setoran tabungan berhasil dicatat.");
    setDepositGoal(null);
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
                    <Button size="sm" onClick={() => openDeposit(g)}>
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

      {/* Goal Create/Edit Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? "Edit Target Tabungan" : "Target Tabungan Baru"}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <Label htmlFor="goal-name">Nama Target</Label>
            <Input
              id="goal-name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dana Darurat, Laptop Baru"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="goal-target">Nominal Target</Label>
              <CurrencyInput
                id="goal-target"
                value={targetAmount}
                onChange={setTargetAmount}
                required
              />
            </div>

            <div>
              <Label htmlFor="goal-deadline">Tenggat Waktu (opsional)</Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Warna Penanda</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={cn(
                    "h-8 w-8 cursor-pointer rounded-full border-2 transition-transform",
                    color === hex ? "scale-110 border-foreground" : "border-transparent"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGoalModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={savingGoal}>
              {editingGoal ? "Simpan Perubahan" : "Simpan Target"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deposit Modal */}
      <Modal
        open={Boolean(depositGoal)}
        onClose={() => setDepositGoal(null)}
        title={`Setor ke "${depositGoal?.name ?? ""}"`}
        description="Pilih dompet sumber jika ingin saldo dompet ikut otomatis terpotong."
      >
        <form onSubmit={handleDeposit} className="space-y-4">
          <div>
            <Label htmlFor="deposit-amount">Nominal Setoran</Label>
            <CurrencyInput
              id="deposit-amount"
              value={depositAmount}
              onChange={setDepositAmount}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="deposit-wallet">Sumber Dana (opsional)</Label>
              <Select
                id="deposit-wallet"
                value={depositWalletId}
                onChange={(e) => setDepositWalletId(e.target.value)}
              >
                <option value="">Jangan potong saldo dompet</option>
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatCurrency(Number(w.balance))})
                  </option>
                ))}
              </Select>
              {activeWallets.length === 0 && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Belum ada dompet aktif. Setoran tetap dapat dicatat tanpa memotong saldo dompet.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="deposit-date">Tanggal Setor</Label>
              <Input
                id="deposit-date"
                type="date"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="deposit-note">Catatan (opsional)</Label>
            <Input
              id="deposit-note"
              value={depositNote}
              onChange={(e) => setDepositNote(e.target.value)}
              maxLength={200}
              placeholder="Contoh: Sisihkan dari gaji bulan ini"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDepositGoal(null)}>
              Batal
            </Button>
            <Button type="submit" loading={savingDeposit}>
              Catat Setoran
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
