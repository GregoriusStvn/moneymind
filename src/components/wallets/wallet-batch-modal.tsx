"use client";

import React, { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { createMultipleWalletsAction } from "@/app/actions/wallets";
import { formatCurrency } from "@/lib/format";
import {
  inferWalletType,
  makeBatchRow,
  type BatchWalletRow,
} from "@/lib/wallets/helpers";
import { Button } from "@/components/ui/button";
import { CurrencyInput, Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface WalletBatchModalProps {
  open: boolean;
  onClose: () => void;
}

export function WalletBatchModal({ open, onClose }: WalletBatchModalProps) {
  const [batchRows, setBatchRows] = useState<BatchWalletRow[]>(() => [
    makeBatchRow(0),
    makeBatchRow(1),
  ]);
  const [savingBatch, setSavingBatch] = useState(false);

  const batchTotal = useMemo(
    () => batchRows.reduce((acc, row) => acc + (Number(row.balance) || 0), 0),
    [batchRows]
  );

  const updateBatchRow = (id: string, patch: Partial<BatchWalletRow>) => {
    setBatchRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = batchRows.map((row) => {
      const trimmedName = row.name.trim();
      return {
        name: trimmedName,
        type: inferWalletType(trimmedName, row.icon),
        balance: row.balance,
        icon: row.icon,
        color: row.color,
      };
    });

    if (cleaned.some((row) => row.name.length === 0)) {
      toast.error("Semua baris dompet harus memiliki nama.");
      return;
    }
    if (cleaned.some((row) => row.balance < 0)) {
      toast.error("Nominal saldo dompet tidak boleh negatif.");
      return;
    }

    setSavingBatch(true);
    const res = await createMultipleWalletsAction(cleaned);
    setSavingBatch(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(`${cleaned.length} dompet berhasil dibuat.`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bagi Saldo ke Beberapa Dompet"
      description="Buat dompet bebas sesuai kebutuhanmu dan masukkan nominal uangnya masing-masing."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleBatchSubmit} className="space-y-4">
        <div className="space-y-3">
          {batchRows.map((row, index) => (
            <div
              key={row.id}
              className="rounded-xl border border-border bg-surface-subtle p-3.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  Dompet #{index + 1}
                </span>
                {batchRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setBatchRows((prev) => prev.filter((item) => item.id !== row.id))
                    }
                    aria-label={`Hapus baris dompet ${index + 1}`}
                    className="inline-flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-expense"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`batch-name-${row.id}`}>Nama Dompet</Label>
                  <Input
                    id={`batch-name-${row.id}`}
                    required
                    maxLength={60}
                    value={row.name}
                    onChange={(e) => updateBatchRow(row.id, { name: e.target.value })}
                    placeholder={
                      index === 0 ? "Contoh: Cash" : "Contoh: QRIS / GoPay / Tabungan"
                    }
                  />
                </div>

                <div>
                  <Label htmlFor={`batch-balance-${row.id}`}>Nominal Uang</Label>
                  <CurrencyInput
                    id={`batch-balance-${row.id}`}
                    value={row.balance}
                    onChange={(val) => updateBatchRow(row.id, { balance: val })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setBatchRows((prev) => [...prev, makeBatchRow(prev.length)])}
          disabled={batchRows.length >= 20}
          className="w-full"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Baris Dompet</span>
        </Button>

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Total Uang Dibagi</p>
            <p className="text-lg font-semibold text-foreground tabular-nums">
              {formatCurrency(batchTotal)}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" loading={savingBatch}>
              Simpan Semua Dompet
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
