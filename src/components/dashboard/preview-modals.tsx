"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PreviewWalletItem } from "./preview-data";

export interface PreviewTransactionPayload {
  description: string;
  amount: number;
  walletId: string;
  category: string;
  type: "expense" | "income";
}

export interface PreviewTransferPayload {
  fromWalletId: string;
  toWalletId: string;
  amount: number;
}

interface PreviewModalsProps {
  activeModal: "transaction" | "transfer" | null;
  wallets: PreviewWalletItem[];
  onClose: () => void;
  onSubmitTransaction: (payload: PreviewTransactionPayload) => string | null;
  onSubmitTransfer: (payload: PreviewTransferPayload) => string | null;
}

export function PreviewModals({
  activeModal,
  wallets,
  onClose,
  onSubmitTransaction,
  onSubmitTransfer,
}: PreviewModalsProps) {
  const [txFormDesc, setTxFormDesc] = useState("");
  const [txFormAmount, setTxFormAmount] = useState("");
  const [txFormWallet, setTxFormWallet] = useState("gopay");
  const [txFormCategory, setTxFormCategory] = useState("Makan & Harian");
  const [txFormType, setTxFormType] = useState<"expense" | "income">("expense");

  const [transferFrom, setTransferFrom] = useState("bca");
  const [transferTo, setTransferTo] = useState("gopay");
  const [transferAmount, setTransferAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const modalInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFormError(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const timer = window.setTimeout(() => modalInputRef.current?.focus(), 10);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const handleClose = () => {
    setFormError(null);
    onClose();
  };

  const handleTransactionFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txFormAmount.replace(/[^\d]/g, ""));
    const error = onSubmitTransaction({
      description: txFormDesc.trim(),
      amount: numericAmount,
      walletId: txFormWallet,
      category: txFormCategory,
      type: txFormType,
    });
    if (error) {
      setFormError(error);
      return;
    }
    setTxFormDesc("");
    setTxFormAmount("");
    setFormError(null);
  };

  const handleTransferFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(transferAmount.replace(/[^\d]/g, ""));
    const error = onSubmitTransfer({
      fromWalletId: transferFrom,
      toWalletId: transferTo,
      amount: numericAmount,
    });
    if (error) {
      setFormError(error);
      return;
    }
    setTransferAmount("");
    setFormError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-[22px] border border-border bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="preview-modal-title" className="text-base font-semibold text-foreground">
              {activeModal === "transaction"
                ? "Catat Transaksi (Data Contoh)"
                : "Transfer Antar Dompet (Data Contoh)"}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Perubahan hanya berlaku di sesi pratinjau ini.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-expense-border bg-expense-bg px-3 py-2 text-xs text-expense"
          >
            {formError}
          </div>
        )}

        {activeModal === "transaction" ? (
          <form onSubmit={handleTransactionFormSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { key: "expense", label: "Uang Keluar" },
                  { key: "income", label: "Uang Masuk" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTxFormType(opt.key)}
                  aria-pressed={txFormType === opt.key}
                  className={cn(
                    "h-9 rounded-xl border text-xs font-semibold transition-colors duration-150",
                    txFormType === opt.key
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border bg-surface-subtle text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="pv-desc" className="mb-1 block text-xs font-medium text-foreground">
                Keterangan
              </label>
              <input
                ref={modalInputRef}
                id="pv-desc"
                type="text"
                value={txFormDesc}
                onChange={(e) => setTxFormDesc(e.target.value)}
                placeholder="Misal: Kopi Susu / Bonus Proyek"
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="pv-amt" className="mb-1 block text-xs font-medium text-foreground">
                  Nominal (Rp)
                </label>
                <input
                  id="pv-amt"
                  type="text"
                  inputMode="numeric"
                  value={txFormAmount}
                  onChange={(e) => setTxFormAmount(e.target.value)}
                  placeholder="45000"
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm tabular-nums text-foreground focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pv-wallet" className="mb-1 block text-xs font-medium text-foreground">
                  Dompet
                </label>
                <select
                  id="pv-wallet"
                  value={txFormWallet}
                  onChange={(e) => setTxFormWallet(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {txFormType === "expense" && (
              <div>
                <label htmlFor="pv-cat" className="mb-1 block text-xs font-medium text-foreground">
                  Kategori
                </label>
                <select
                  id="pv-cat"
                  value={txFormCategory}
                  onChange={(e) => setTxFormCategory(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                >
                  <option value="Makan & Harian">Makan &amp; Harian</option>
                  <option value="Tagihan & Rumah">Tagihan &amp; Rumah</option>
                  <option value="Transportasi">Transportasi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 rounded-xl bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-brand-foreground"
              >
                Simpan ke Pratinjau
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleTransferFormSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="pv-from" className="mb-1 block text-xs font-medium text-foreground">
                  Dari Dompet
                </label>
                <select
                  id="pv-from"
                  value={transferFrom}
                  onChange={(e) => setTransferFrom(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pv-to" className="mb-1 block text-xs font-medium text-foreground">
                  Ke Dompet
                </label>
                <select
                  id="pv-to"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pv-trf-amt" className="mb-1 block text-xs font-medium text-foreground">
                Nominal Transfer (Rp)
              </label>
              <input
                ref={modalInputRef}
                id="pv-trf-amt"
                type="text"
                inputMode="numeric"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="250000"
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm tabular-nums text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 rounded-xl bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-brand-foreground"
              >
                Jalankan Transfer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
