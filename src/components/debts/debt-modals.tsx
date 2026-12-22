"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import type { Debt, DebtType, Wallet } from "@/types/database";
import { createDebtAction, recordDebtPaymentAction } from "@/app/actions/debts";
import { formatCurrency, getTodayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { CurrencyInput, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface DebtCreateModalProps {
  open: boolean;
  defaultType: DebtType;
  onClose: () => void;
}

export function DebtCreateModal({ open, defaultType, onClose }: DebtCreateModalProps) {
  const [type, setType] = useState<DebtType>(defaultType);
  const [personName, setPersonName] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPerson = personName.trim();
    if (!trimmedPerson) {
      toast.error("Nama pihak wajib diisi.");
      return;
    }
    if (totalAmount <= 0) {
      toast.error("Total nominal harus lebih dari Rp 0.");
      return;
    }

    setSaving(true);
    const res = await createDebtAction({
      type,
      personName: trimmedPerson,
      totalAmount,
      dueDate: dueDate || null,
      note: note.trim() || null,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Catatan berhasil ditambahkan.");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Tambah Catatan Hutang / Piutang">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="debt-type">Jenis</Label>
            <Select
              id="debt-type"
              value={type}
              onChange={(e) => setType(e.target.value as DebtType)}
            >
              <option value="debt">Hutang Saya (Saya berhutang)</option>
              <option value="receivable">Piutang (Orang berhutang ke saya)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="debt-person">Nama Pihak / Pemberi / Peminjam</Label>
            <Input
              id="debt-person"
              required
              maxLength={80}
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="debt-amount">Total Nominal</Label>
            <CurrencyInput
              id="debt-amount"
              value={totalAmount}
              onChange={setTotalAmount}
              required
            />
          </div>
          <div>
            <Label htmlFor="debt-due">Jatuh Tempo (opsional)</Label>
            <Input
              id="debt-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="debt-note">Keterangan (opsional)</Label>
          <Textarea
            id="debt-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={240}
            placeholder="Contoh: Patungan beli tiket konser"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            Simpan Catatan
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface DebtPaymentModalProps {
  debt: Debt | null;
  activeWallets: Wallet[];
  onClose: () => void;
}

export function DebtPaymentModal({
  debt,
  activeWallets,
  onClose,
}: DebtPaymentModalProps) {
  const [payAmount, setPayAmount] = useState(debt ? Number(debt.remaining_amount) : 0);
  const [payWalletId, setPayWalletId] = useState(activeWallets[0]?.id ?? "");
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payNote, setPayNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!debt || payAmount <= 0) {
      toast.error("Masukkan nominal pembayaran.");
      return;
    }
    if (payAmount > Number(debt.remaining_amount)) {
      toast.error("Nominal pembayaran melebihi sisa tagihan.");
      return;
    }

    setSaving(true);
    const res = await recordDebtPaymentAction({
      debtId: debt.id,
      amount: payAmount,
      walletId: payWalletId || null,
      note: payNote.trim() || null,
      paidAt: payDate,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Pembayaran berhasil dicatat.");
    onClose();
  };

  return (
    <Modal
      open={Boolean(debt)}
      onClose={onClose}
      title={
        debt?.type === "debt"
          ? `Bayar Hutang ke ${debt.person_name}`
          : `Terima Piutang dari ${debt?.person_name ?? ""}`
      }
      description={
        debt
          ? `Sisa tagihan saat ini: ${formatCurrency(Number(debt.remaining_amount))}`
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="pay-amount">Nominal Pembayaran</Label>
          <CurrencyInput
            id="pay-amount"
            value={payAmount}
            onChange={setPayAmount}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="pay-wallet">
              {debt?.type === "debt"
                ? "Bayar dari Dompet (opsional)"
                : "Masuk ke Dompet (opsional)"}
            </Label>
            <Select
              id="pay-wallet"
              value={payWalletId}
              onChange={(e) => setPayWalletId(e.target.value)}
            >
              <option value="">Jangan ubah saldo dompet</option>
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatCurrency(Number(w.balance))})
                </option>
              ))}
            </Select>
            {activeWallets.length === 0 && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Belum ada dompet aktif. Pembayaran tetap tercatat tanpa mengubah saldo dompet.
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="pay-date">Tanggal</Label>
            <Input
              id="pay-date"
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="pay-note">Catatan (opsional)</Label>
          <Input
            id="pay-note"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
            maxLength={200}
            placeholder="Contoh: Transfer BCA cicilan ke-1"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            Simpan Pembayaran
          </Button>
        </div>
      </form>
    </Modal>
  );
}
