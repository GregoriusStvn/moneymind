"use client";

import React, { useMemo, useState } from "react";
import { Calendar, CheckCircle2, HandCoins, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Debt, DebtType, Wallet } from "@/types/database";
import {
  createDebtAction,
  deleteDebtAction,
  recordDebtPaymentAction,
} from "@/app/actions/debts";
import { formatCurrency, formatDate, getTodayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";

interface DebtsManagerProps {
  debts: Debt[];
  wallets: Wallet[];
}

export function DebtsManager({ debts, wallets }: DebtsManagerProps) {
  const activeWallets = useMemo(() => wallets.filter((w) => !w.is_archived), [wallets]);
  const [activeTab, setActiveTab] = useState<DebtType>("debt");

  const [createOpen, setCreateOpen] = useState(false);
  const [type, setType] = useState<DebtType>("debt");
  const [personName, setPersonName] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [savingCreate, setSavingCreate] = useState(false);

  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payWalletId, setPayWalletId] = useState("");
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payNote, setPayNote] = useState("");
  const [savingPay, setSavingPay] = useState(false);

  const totals = useMemo(() => {
    const remainingDebt = debts
      .filter((d) => d.type === "debt")
      .reduce((acc, d) => acc + Number(d.remaining_amount), 0);
    const remainingReceivable = debts
      .filter((d) => d.type === "receivable")
      .reduce((acc, d) => acc + Number(d.remaining_amount), 0);
    const paidCount = debts.filter((d) => d.status === "paid").length;
    return { remainingDebt, remainingReceivable, paidCount };
  }, [debts]);

  const filtered = useMemo(
    () => debts.filter((d) => d.type === activeTab),
    [debts, activeTab]
  );

  const openCreate = () => {
    setType(activeTab);
    setPersonName("");
    setTotalAmount(0);
    setDueDate("");
    setNote("");
    setCreateOpen(true);
  };

  const openPay = (d: Debt) => {
    setPayingDebt(d);
    setPayAmount(Number(d.remaining_amount));
    setPayWalletId(activeWallets[0]?.id ?? "");
    setPayDate(getTodayISO());
    setPayNote("");
  };

  const handleCreate = async (e: React.FormEvent) => {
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
    setSavingCreate(true);
    const res = await createDebtAction({
      type,
      personName: trimmedPerson,
      totalAmount,
      dueDate: dueDate || null,
      note: note.trim() || null,
    });
    setSavingCreate(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Catatan berhasil ditambahkan.");
    setCreateOpen(false);
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebt || payAmount <= 0) {
      toast.error("Masukkan nominal pembayaran.");
      return;
    }
    if (payAmount > Number(payingDebt.remaining_amount)) {
      toast.error("Nominal pembayaran melebihi sisa tagihan.");
      return;
    }
    setSavingPay(true);
    const res = await recordDebtPaymentAction({
      debtId: payingDebt.id,
      amount: payAmount,
      walletId: payWalletId || null,
      note: payNote.trim() || null,
      paidAt: payDate,
    });
    setSavingPay(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Pembayaran berhasil dicatat.");
    setPayingDebt(null);
  };

  const handleDelete = async (d: Debt) => {
    if (!window.confirm(`Hapus catatan "${d.person_name}"?`)) return;
    const res = await deleteDebtAction(d.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Catatan dihapus.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Hutang & Piutang
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Catat pinjaman dan tagihan beserta jadwal jatuh tempo dan cicilannya.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Tambah Catatan</span>
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Sisa Hutang Saya</p>
            <p className="mt-1 text-xl font-semibold text-expense tabular-nums">
              {formatCurrency(totals.remainingDebt)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Sisa Piutang (Tagihan)</p>
            <p className="mt-1 text-xl font-semibold text-income tabular-nums">
              {formatCurrency(totals.remainingReceivable)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Lunas</p>
            <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
              {totals.paidCount} catatan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
        <button
          type="button"
          onClick={() => setActiveTab("debt")}
          className={cn(
            "min-h-[40px] cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors",
            activeTab === "debt"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Hutang Saya ({debts.filter((d) => d.type === "debt").length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("receivable")}
          className={cn(
            "min-h-[40px] cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors",
            activeTab === "receivable"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Piutang ({debts.filter((d) => d.type === "receivable").length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title={activeTab === "debt" ? "Tidak ada catatan hutang" : "Tidak ada catatan piutang"}
          description={
            activeTab === "debt"
              ? "Catat pinjaman atau cicilan yang harus dibayar agar tidak terlewat."
              : "Catat uang yang kamu pinjamkan ke orang lain agar mudah dipantau."
          }
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Catatan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((d) => {
            const total = Number(d.total_amount);
            const remaining = Number(d.remaining_amount);
            const paid = total - remaining;
            const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            const isPaid = d.status === "paid" || remaining === 0;

            return (
              <Card key={d.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-foreground">
                        {d.person_name}
                      </h3>
                      {d.due_date && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Jatuh tempo {formatDate(d.due_date)}</span>
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        isPaid
                          ? "income"
                          : d.status === "partial"
                            ? "warning"
                            : "expense"
                      }
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Lunas
                        </>
                      ) : d.status === "partial" ? (
                        "Sebagian"
                      ) : (
                        "Belum Lunas"
                      )}
                    </Badge>
                  </div>

                  {d.note && (
                    <p className="mt-2.5 text-xs text-foreground-secondary">{d.note}</p>
                  )}

                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-foreground tabular-nums">
                        Sisa {formatCurrency(remaining)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Total {formatCurrency(total)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          isPaid ? "bg-income" : "bg-brand"
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3">
                    {!isPaid ? (
                      <Button size="sm" onClick={() => openPay(d)}>
                        {d.type === "debt" ? "Catat Bayar" : "Terima Pelunasan"}
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-income">Sudah terbayar penuh</span>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(d)}
                      className="text-expense hover:text-expense"
                      aria-label={`Hapus catatan ${d.person_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Debt Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Catatan Hutang / Piutang"
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={savingCreate}>
              Simpan Catatan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={Boolean(payingDebt)}
        onClose={() => setPayingDebt(null)}
        title={
          payingDebt?.type === "debt"
            ? `Bayar Hutang ke ${payingDebt.person_name}`
            : `Terima Piutang dari ${payingDebt?.person_name ?? ""}`
        }
        description={
          payingDebt
            ? `Sisa tagihan saat ini: ${formatCurrency(Number(payingDebt.remaining_amount))}`
            : undefined
        }
      >
        <form onSubmit={handlePayment} className="space-y-4">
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
                {payingDebt?.type === "debt"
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
            <Button type="button" variant="outline" onClick={() => setPayingDebt(null)}>
              Batal
            </Button>
            <Button type="submit" loading={savingPay}>
              Simpan Pembayaran
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
