"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import type { Wallet } from "@/types/database";
import { createWalletAction, updateWalletAction } from "@/app/actions/wallets";
import { QUICK_NAME_SUGGESTIONS, inferWalletType } from "@/lib/wallets/helpers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CurrencyInput, Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { COLOR_SWATCHES, DynamicIcon, WALLET_ICONS } from "@/components/ui/icon-map";

interface WalletFormModalProps {
  open: boolean;
  editing: Wallet | null;
  defaultColor: string;
  onClose: () => void;
}

export function WalletFormModal({
  open,
  editing,
  defaultColor,
  onClose,
}: WalletFormModalProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [balance, setBalance] = useState(editing ? Number(editing.balance) : 0);
  const [icon, setIcon] = useState(editing?.icon ?? "wallet");
  const [color, setColor] = useState(editing?.color ?? defaultColor);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Nama dompet wajib diisi.");
      return;
    }
    if (!editing && balance < 0) {
      toast.error("Saldo awal dompet tidak boleh negatif.");
      return;
    }

    setSaving(true);
    const payload = {
      name: trimmedName,
      type: inferWalletType(trimmedName, icon),
      balance,
      icon,
      color,
    };

    const result = editing
      ? await updateWalletAction(editing.id, payload)
      : await createWalletAction(payload);
    setSaving(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(editing ? "Dompet diperbarui." : "Dompet baru ditambahkan.");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit Dompet" : "Tambah Dompet Baru"}
      description="Bebas tentukan nama dompet, nominal uang, ikon, dan warna sesuai kebutuhanmu."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="wallet-name">Nama Dompet</Label>
          <Input
            id="wallet-name"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Cash, QRIS, BCA, GoPay, Dana Darurat"
          />
          {!editing && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Saran cepat:</span>
              {QUICK_NAME_SUGGESTIONS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setName(item.name);
                    setIcon(item.icon);
                    setColor(item.color);
                  }}
                  className="cursor-pointer rounded-md border border-border bg-surface-subtle px-2 py-1 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="wallet-balance">
            {editing ? "Saldo Saat Ini" : "Nominal Uang (Saldo Awal)"}
          </Label>
          <CurrencyInput id="wallet-balance" value={balance} onChange={setBalance} />
        </div>

        <div>
          <Label>Ikon</Label>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {WALLET_ICONS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setIcon(item.key)}
                title={item.label}
                className={cn(
                  "flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border transition-colors",
                  icon === item.key
                    ? "border-brand bg-brand-subtle text-brand"
                    : "border-border bg-surface-subtle text-muted-foreground hover:text-foreground"
                )}
              >
                <DynamicIcon name={item.key} className="h-4 w-4" />
              </button>
            ))}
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
            {editing ? "Simpan Perubahan" : "Simpan Dompet"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
