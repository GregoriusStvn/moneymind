"use client";

import React, { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  Pencil,
  Plus,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Wallet, WalletType } from "@/types/database";
import {
  createWalletAction,
  deleteWalletAction,
  toggleArchiveWalletAction,
  updateWalletAction,
} from "@/app/actions/wallets";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput, Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { COLOR_SWATCHES, DynamicIcon, WALLET_ICONS } from "@/components/ui/icon-map";
import { TransactionModal } from "@/components/transactions/transaction-modal";

const WALLET_TYPE_LABEL: Record<WalletType, string> = {
  cash: "Cash / Tunai",
  bank: "Rekening Bank",
  qris: "QRIS / E-Wallet",
  other: "Lainnya",
};

interface WalletsManagerProps {
  wallets: Wallet[];
  categories: Category[];
}

export function WalletsManager({ wallets, categories }: WalletsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<WalletType>("bank");
  const [balance, setBalance] = useState(0);
  const [icon, setIcon] = useState("landmark");
  const [color, setColor] = useState("#2563EB");
  const [saving, setSaving] = useState(false);

  const activeWallets = useMemo(() => wallets.filter((w) => !w.is_archived), [wallets]);
  const archivedWallets = useMemo(() => wallets.filter((w) => w.is_archived), [wallets]);

  const totals = useMemo(() => {
    const sum = (filterFn?: (w: Wallet) => boolean) =>
      activeWallets
        .filter((w) => (filterFn ? filterFn(w) : true))
        .reduce((acc, w) => acc + Number(w.balance), 0);

    return {
      all: sum(),
      cash: sum((w) => w.type === "cash"),
      bank: sum((w) => w.type === "bank"),
      qris: sum((w) => w.type === "qris"),
    };
  }, [activeWallets]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setType("bank");
    setBalance(0);
    setIcon("landmark");
    setColor("#2563EB");
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditing(w);
    setName(w.name);
    setType(w.type);
    setBalance(Number(w.balance));
    setIcon(w.icon);
    setColor(w.color);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { name, type, balance, icon, color };
    const result = editing
      ? await updateWalletAction(editing.id, payload)
      : await createWalletAction(payload);
    setSaving(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(editing ? "Dompet diperbarui." : "Dompet baru ditambahkan.");
    setModalOpen(false);
  };

  const handleArchiveToggle = async (w: Wallet) => {
    const res = await toggleArchiveWalletAction(w.id, !w.is_archived);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(w.is_archived ? "Dompet diaktifkan kembali." : "Dompet diarsipkan.");
  };

  const handleDelete = async (w: Wallet) => {
    if (!window.confirm(`Hapus dompet "${w.name}"? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }
    const res = await deleteWalletAction(w.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Dompet berhasil dihapus.");
  };

  const displayedWallets = showArchived ? archivedWallets : activeWallets;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dompet</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola saldo Cash, Bank, QRIS / E-Wallet, dan lakukan transfer antar dompet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeWallets.length >= 2 && (
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight className="h-4 w-4" />
              <span>Transfer</span>
            </Button>
          )}
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Tambah Dompet</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Saldo Aktif</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totals.all)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Dompet Cash</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totals.cash)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Rekening Bank</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totals.bank)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">QRIS & E-Wallet</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totals.qris)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Active vs Archived */}
      {archivedWallets.length > 0 && (
        <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={cn(
              "min-h-[38px] cursor-pointer rounded-lg px-3.5 text-xs font-medium transition-colors",
              !showArchived ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
            )}
          >
            Aktif ({activeWallets.length})
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={cn(
              "min-h-[38px] cursor-pointer rounded-lg px-3.5 text-xs font-medium transition-colors",
              showArchived ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground"
            )}
          >
            Diarsipkan ({archivedWallets.length})
          </button>
        </div>
      )}

      {/* Wallets Grid */}
      {displayedWallets.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title={showArchived ? "Tidak ada dompet yang diarsipkan" : "Belum ada dompet aktif"}
          description={
            showArchived
              ? "Dompet yang kamu arsipkan akan tampil di sini."
              : "Tambahkan dompet Cash, Bank, atau QRIS untuk mulai mencatat keuangan."
          }
          action={
            !showArchived ? (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Tambah Dompet Pertama
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedWallets.map((w) => (
            <Card key={w.id} className="overflow-hidden">
              <div className="h-1 w-full" style={{ backgroundColor: w.color }} />
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                      style={{ color: w.color }}
                    >
                      <DynamicIcon name={w.icon} className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{w.name}</h3>
                      <Badge className="mt-1">{WALLET_TYPE_LABEL[w.type]}</Badge>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-xs text-muted-foreground">Saldo saat ini</p>
                  <p
                    className={cn(
                      "mt-0.5 text-2xl font-semibold tracking-tight tabular-nums",
                      Number(w.balance) < 0 ? "text-expense" : "text-foreground"
                    )}
                  >
                    {formatCurrency(Number(w.balance))}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-end gap-1.5 border-t border-border pt-3">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(w)}>
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleArchiveToggle(w)}>
                    {w.is_archived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        <span>Aktifkan</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        <span>Arsip</span>
                      </>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(w)}
                    className="text-expense hover:text-expense"
                    aria-label={`Hapus dompet ${w.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Wallet Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Dompet" : "Tambah Dompet Baru"}
        description="Atur nama, jenis dompet, saldo, serta warna identitasnya."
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
              placeholder="Contoh: BCA Utama, GoPay, Dompet Harian"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="wallet-type">Jenis Dompet</Label>
              <Select
                id="wallet-type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as WalletType;
                  setType(next);
                  if (!editing) {
                    if (next === "cash") setIcon("banknote");
                    else if (next === "bank") setIcon("landmark");
                    else if (next === "qris") setIcon("qr-code");
                    else setIcon("wallet");
                  }
                }}
              >
                <option value="cash">Cash / Tunai</option>
                <option value="bank">Rekening Bank</option>
                <option value="qris">QRIS / E-Wallet</option>
                <option value="other">Lainnya</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="wallet-balance">
                {editing ? "Saldo Saat Ini" : "Saldo Awal"}
              </Label>
              <CurrencyInput
                id="wallet-balance"
                value={balance}
                onChange={setBalance}
              />
            </div>
          </div>

          <div>
            <Label>Ikon</Label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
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
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Simpan Perubahan" : "Simpan Dompet"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Transfer Modal */}
      <TransactionModal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        wallets={wallets}
        categories={categories}
        defaultType="transfer"
      />
    </div>
  );
}
