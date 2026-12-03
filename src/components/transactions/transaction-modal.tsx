"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import type { Category, Transaction, TransactionType, Wallet } from "@/types/database";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";
import { formatCurrency, getTodayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { CurrencyInput, Input, Label, Select, Textarea } from "@/components/ui/input";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  wallets: Wallet[];
  categories: Category[];
  editing?: Transaction | null;
  defaultType?: TransactionType;
}

function TransactionModalForm({
  onClose,
  wallets,
  categories,
  editing,
  defaultType = "expense",
}: Omit<TransactionModalProps, "open">) {
  const router = useRouter();
  const activeWallets = useMemo(
    () =>
      wallets.filter(
        (w) => !w.is_archived || w.id === editing?.wallet_id || w.id === editing?.to_wallet_id
      ),
    [wallets, editing]
  );

  const initialType: TransactionType = editing?.type ?? defaultType;
  const initialDefaultCat = categories.find(
    (c) => c.type === (initialType === "income" ? "income" : "expense")
  );

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState<number>(editing ? Number(editing.amount) : 0);
  const [walletId, setWalletId] = useState<string>(
    editing?.wallet_id ?? activeWallets[0]?.id ?? ""
  );
  const [toWalletId, setToWalletId] = useState<string>(
    editing?.to_wallet_id ?? activeWallets[1]?.id ?? ""
  );
  const [categoryId, setCategoryId] = useState<string>(
    editing ? (editing.category_id ?? "") : (initialDefaultCat?.id ?? "")
  );
  const [transactionDate, setTransactionDate] = useState<string>(
    editing?.transaction_date ?? getTodayISO()
  );
  const [note, setNote] = useState<string>(editing?.note ?? "");
  const [saving, setSaving] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === "income" ? "income" : "expense")),
    [categories, type]
  );

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType !== "transfer") {
      const matching = categories.filter((c) => c.type === nextType);
      if (!matching.some((c) => c.id === categoryId)) {
        setCategoryId(matching[0]?.id ?? "");
      }
    } else if (!toWalletId || toWalletId === walletId) {
      const alt = activeWallets.find((w) => w.id !== walletId);
      setToWalletId(alt?.id ?? "");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      toast.error("Masukkan nominal transaksi terlebih dahulu.");
      return;
    }
    if (!walletId) {
      toast.error("Pilih dompet terlebih dahulu.");
      return;
    }
    if (type === "transfer" && (!toWalletId || toWalletId === walletId)) {
      toast.error("Pilih dompet tujuan yang berbeda dari dompet asal.");
      return;
    }

    setSaving(true);
    const payload = {
      type,
      amount,
      walletId,
      toWalletId: type === "transfer" ? toWalletId : null,
      categoryId: type === "transfer" ? null : categoryId || null,
      note: note.trim() || null,
      transactionDate,
    };

    const result = editing
      ? await updateTransactionAction(editing.id, payload)
      : await createTransactionAction(payload);

    setSaving(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(editing ? "Transaksi berhasil diperbarui." : "Transaksi berhasil dicatat.");
    router.refresh();
    onClose();
  };

  const typeTabs: {
    id: TransactionType;
    label: string;
    icon: typeof ArrowUpRight;
    activeClass: string;
  }[] = [
    {
      id: "expense",
      label: "Keluar",
      icon: ArrowUpRight,
      activeClass: "bg-expense-bg text-expense border-expense-border",
    },
    {
      id: "income",
      label: "Masuk",
      icon: ArrowDownLeft,
      activeClass: "bg-income-bg text-income border-income-border",
    },
    {
      id: "transfer",
      label: "Transfer",
      icon: ArrowLeftRight,
      activeClass: "bg-transfer-bg text-transfer border-transfer-border",
    },
  ];

  if (activeWallets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Kamu belum memiliki dompet aktif. Tambahkan dompet terlebih dahulu di menu Dompet.
      </p>
    );
  }

  const needsSecondWallet = type === "transfer" && activeWallets.length < 2;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {typeTabs.map(({ id, label, icon: Icon, activeClass }) => {
          const active = type === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTypeChange(id)}
              className={cn(
                "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors duration-150",
                active
                  ? activeClass
                  : "border-border bg-surface-subtle text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {needsSecondWallet && (
        <div
          role="status"
          className="rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2.5 text-xs text-warning"
        >
          Transfer antar dompet membutuhkan minimal 2 dompet aktif.{" "}
          <Link href="/wallets" onClick={onClose} className="font-semibold underline">
            Tambah dompet
          </Link>{" "}
          terlebih dahulu.
        </div>
      )}

      <div>
        <Label htmlFor="tx-amount">Nominal</Label>
        <CurrencyInput
          id="tx-amount"
          value={amount}
          onChange={setAmount}
          required
          className="text-lg font-semibold"
        />
      </div>

      <div className={cn("grid gap-3", type === "transfer" ? "sm:grid-cols-2" : "grid-cols-1")}>
        <div>
          <Label htmlFor="tx-wallet">
            {type === "transfer" ? "Dari Dompet" : "Dompet"}
          </Label>
          <Select
            id="tx-wallet"
            value={walletId}
            onChange={(e) => {
              const nextWalletId = e.target.value;
              setWalletId(nextWalletId);
              if (type === "transfer" && toWalletId === nextWalletId) {
                const alt = activeWallets.find((w) => w.id !== nextWalletId);
                setToWalletId(alt?.id ?? "");
              }
            }}
            required
          >
            {activeWallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({formatCurrency(Number(w.balance))})
              </option>
            ))}
          </Select>
        </div>

        {type === "transfer" && (
          <div>
            <Label htmlFor="tx-to-wallet">Ke Dompet</Label>
            <Select
              id="tx-to-wallet"
              value={toWalletId}
              onChange={(e) => setToWalletId(e.target.value)}
              disabled={needsSecondWallet}
              required
            >
              <option value="" disabled>
                {needsSecondWallet ? "Minimal 2 dompet aktif" : "Pilih dompet tujuan"}
              </option>
              {activeWallets
                .filter((w) => w.id !== walletId)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatCurrency(Number(w.balance))})
                  </option>
                ))}
            </Select>
          </div>
        )}
      </div>

      <div className={cn("grid gap-3", type !== "transfer" ? "sm:grid-cols-2" : "grid-cols-1")}>
        {type !== "transfer" && (
          <div>
            <Label htmlFor="tx-category">Kategori</Label>
            <Select
              id="tx-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Tanpa kategori</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div>
          <Label htmlFor="tx-date">Tanggal</Label>
          <Input
            id="tx-date"
            type="date"
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="tx-note">Catatan (opsional)</Label>
        <Textarea
          id="tx-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={240}
          placeholder={
            type === "transfer"
              ? "Contoh: Top-up QRIS dari BCA"
              : "Contoh: Makan siang warteg / Gaji bulanan"
          }
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" loading={saving} disabled={needsSecondWallet}>
          {editing ? "Simpan Perubahan" : "Simpan Transaksi"}
        </Button>
      </div>
    </form>
  );
}

export function TransactionModal(props: TransactionModalProps) {
  const { open, onClose, editing, defaultType = "expense" } = props;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit Transaksi" : "Catat Transaksi"}
      description="Saldo dompet otomatis menyesuaikan secara akurat."
    >
      {open && (
        <TransactionModalForm
          key={`${editing?.id ?? "new"}-${defaultType}`}
          onClose={onClose}
          wallets={props.wallets}
          categories={props.categories}
          editing={editing}
          defaultType={defaultType}
        />
      )}
    </Modal>
  );
}
