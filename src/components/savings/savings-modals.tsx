"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import type { SavingsGoal, Wallet } from "@/types/database";
import {
  addSavingsContributionAction,
  createSavingsGoalAction,
  updateSavingsGoalAction,
} from "@/app/actions/savings";
import { formatCurrency, getTodayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CurrencyInput, Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { COLOR_SWATCHES } from "@/components/ui/icon-map";

interface SavingsGoalModalProps {
  open: boolean;
  editingGoal: SavingsGoal | null;
  onClose: () => void;
}

export function SavingsGoalModal({
  open,
  editingGoal,
  onClose,
}: SavingsGoalModalProps) {
  const [name, setName] = useState(editingGoal?.name ?? "");
  const [targetAmount, setTargetAmount] = useState(
    editingGoal ? Number(editingGoal.target_amount) : 0
  );
  const [deadline, setDeadline] = useState(editingGoal?.deadline ?? "");
  const [color, setColor] = useState(editingGoal?.color ?? "#0F3D32");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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

    setSaving(true);
    const payload = {
      name: trimmedName,
      targetAmount,
      deadline: deadline || null,
      color,
    };
    const res = editingGoal
      ? await updateSavingsGoalAction(editingGoal.id, payload)
      : await createSavingsGoalAction(payload);
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(editingGoal ? "Target tabungan diperbarui." : "Target tabungan dibuat.");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGoal ? "Edit Target Tabungan" : "Target Tabungan Baru"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            {editingGoal ? "Simpan Perubahan" : "Simpan Target"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface SavingsDepositModalProps {
  goal: SavingsGoal | null;
  activeWallets: Wallet[];
  onClose: () => void;
}

export function SavingsDepositModal({
  goal,
  activeWallets,
  onClose,
}: SavingsDepositModalProps) {
  const [depositAmount, setDepositAmount] = useState(0);
  const [depositWalletId, setDepositWalletId] = useState(activeWallets[0]?.id ?? "");
  const [depositDate, setDepositDate] = useState(getTodayISO());
  const [depositNote, setDepositNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal || depositAmount <= 0) {
      toast.error("Masukkan nominal setoran.");
      return;
    }

    setSaving(true);
    const res = await addSavingsContributionAction({
      goalId: goal.id,
      amount: depositAmount,
      walletId: depositWalletId || null,
      note: depositNote.trim() || null,
      contributedAt: depositDate,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Setoran tabungan berhasil dicatat.");
    onClose();
  };

  return (
    <Modal
      open={Boolean(goal)}
      onClose={onClose}
      title={`Setor ke "${goal?.name ?? ""}"`}
      description="Pilih dompet sumber jika ingin saldo dompet ikut otomatis terpotong."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            Catat Setoran
          </Button>
        </div>
      </form>
    </Modal>
  );
}
