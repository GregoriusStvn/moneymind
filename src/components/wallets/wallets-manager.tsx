"use client";

import React, { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  Pencil,
  Plus,
  Split,
  Trash2,
  Wallet as WalletIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Wallet, WalletType } from "@/types/database";
import {
  createMultipleWalletsAction,
  createWalletAction,
  deleteWalletAction,
  toggleArchiveWalletAction,
  updateWalletAction,
} from "@/app/actions/wallets";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CurrencyInput, Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { COLOR_SWATCHES, DynamicIcon, WALLET_ICONS } from "@/components/ui/icon-map";
import { TransactionModal } from "@/components/transactions/transaction-modal";

const QUICK_NAME_SUGGESTIONS: { name: string; icon: string; color: string }[] = [
  { name: "Cash", icon: "banknote", color: "#B45309" },
  { name: "QRIS", icon: "qr-code", color: "#1D4ED8" },
  { name: "Bank", icon: "landmark", color: "#0F3D32" },
  { name: "E-Wallet", icon: "smartphone", color: "#0284C7" },
  { name: "Tabungan", icon: "piggy-bank", color: "#0D6E55" },
  { name: "Investasi", icon: "trending-up", color: "#EA580C" },
];

function inferWalletType(name: string, icon: string): WalletType {
  const lower = name.toLowerCase();
  if (lower.includes("cash") || lower.includes("tunai") || icon === "banknote") {
    return "cash";
  }
  if (
    lower.includes("qris") ||
    lower.includes("gopay") ||
    lower.includes("ovo") ||
    lower.includes("dana") ||
    lower.includes("shopee") ||
    lower.includes("ewallet") ||
    lower.includes("e-wallet") ||
    icon === "qr-code" ||
    icon === "smartphone"
  ) {
    return "qris";
  }
  if (
    lower.includes("bank") ||
    lower.includes("bca") ||
    lower.includes("bri") ||
    lower.includes("bni") ||
    lower.includes("mandiri") ||
    lower.includes("seabank") ||
    lower.includes("jago") ||
    lower.includes("bsi") ||
    lower.includes("cimb") ||
    icon === "landmark"
  ) {
    return "bank";
  }
  return "other";
}

interface BatchWalletRow {
  id: string;
  name: string;
  balance: number;
  icon: string;
  color: string;
}

function makeBatchRow(index: number): BatchWalletRow {
  const color = COLOR_SWATCHES[index % COLOR_SWATCHES.length] ?? "#0F3D32";
  return {
    id: crypto.randomUUID(),
    name: "",
    balance: 0,
    icon: "wallet",
    color,
  };
}

interface WalletsManagerProps {
  wallets: Wallet[];
  categories: Category[];
}

export function WalletsManager({ wallets, categories }: WalletsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [name, setName] = useState("");
  const [balance, setBalance] = useState(0);
  const [icon, setIcon] = useState("wallet");
  const [color, setColor] = useState("#0F3D32");
  const [saving, setSaving] = useState(false);

  const [batchRows, setBatchRows] = useState<BatchWalletRow[]>([]);
  const [savingBatch, setSavingBatch] = useState(false);

  const activeWallets = useMemo(() => wallets.filter((w) => !w.is_archived), [wallets]);
  const archivedWallets = useMemo(() => wallets.filter((w) => w.is_archived), [wallets]);

  const totalBalance = useMemo(
    () => activeWallets.reduce((acc, w) => acc + Number(w.balance), 0),
    [activeWallets]
  );

  const topWallet = useMemo(() => {
    if (activeWallets.length === 0) return null;
    return activeWallets.reduce((best, current) =>
      Number(current.balance) > Number(best.balance) ? current : best
    );
  }, [activeWallets]);

  const batchTotal = useMemo(
    () => batchRows.reduce((acc, row) => acc + (Number(row.balance) || 0), 0),
    [batchRows]
  );

  const openCreate = () => {
    setEditing(null);
    setName("");
    setBalance(0);
    setIcon("wallet");
    setColor(COLOR_SWATCHES[activeWallets.length % COLOR_SWATCHES.length] ?? "#0F3D32");
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditing(w);
    setName(w.name);
    setBalance(Number(w.balance));
    setIcon(w.icon);
    setColor(w.color);
    setModalOpen(true);
  };

  const openBatchModal = () => {
    setBatchRows([makeBatchRow(0), makeBatchRow(1)]);
    setBatchModalOpen(true);
  };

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
    setModalOpen(false);
  };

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
    setBatchModalOpen(false);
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
            Buat dompet sesuai kebutuhanmu, bagi saldo, dan lakukan transfer antar dompet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeWallets.length >= 2 && (
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight className="h-4 w-4" />
              <span>Transfer</span>
            </Button>
          )}
          <Button variant="outline" onClick={openBatchModal}>
            <Split className="h-4 w-4" />
            <span>Bagi Saldo</span>
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Tambah Dompet</span>
          </Button>
        </div>
      </div>

      {/* Dynamic Summary Strip */}
      {activeWallets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Saldo Aktif</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {formatCurrency(0)}
              </p>
            </div>
            <span className="text-xs text-muted-foreground">Belum ada dompet aktif</span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total Saldo Aktif</p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {formatCurrency(totalBalance)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Jumlah Dompet</p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {activeWallets.length} dompet aktif
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Saldo Tertinggi</p>
              <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {topWallet ? `${topWallet.name} · ${formatCurrency(Number(topWallet.balance))}` : "-"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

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
              : "Bebas buat dompet apa saja sesuai cara kamu membagi uang, misalnya Cash, QRIS, Bank, GoPay, Dana Darurat, atau Tabungan."
          }
          action={
            !showArchived ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  <span>Tambah Dompet</span>
                </Button>
                <Button variant="outline" onClick={openBatchModal}>
                  <Split className="h-4 w-4" />
                  <span>Bagi Saldo ke Beberapa Dompet</span>
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedWallets.map((w) => {
            const bal = Number(w.balance);
            const sharePct =
              !w.is_archived && totalBalance > 0 && bal > 0
                ? Math.round((bal / totalBalance) * 100)
                : null;

            return (
              <Card key={w.id} className="overflow-hidden">
                <div className="h-1 w-full" style={{ backgroundColor: w.color }} />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                        style={{ color: w.color }}
                      >
                        <DynamicIcon name={w.icon} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">{w.name}</h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {w.is_archived
                            ? "Diarsipkan"
                            : sharePct !== null
                              ? `${sharePct}% dari total saldo`
                              : "Dompet aktif"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs text-muted-foreground">Saldo saat ini</p>
                    <p
                      className={cn(
                        "mt-0.5 text-2xl font-semibold tracking-tight tabular-nums",
                        bal < 0 ? "text-expense" : "text-foreground"
                      )}
                    >
                      {formatCurrency(bal)}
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
            );
          })}
        </div>
      )}

      {/* Create/Edit Single Wallet Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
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
            <CurrencyInput
              id="wallet-balance"
              value={balance}
              onChange={setBalance}
            />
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
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Simpan Perubahan" : "Simpan Dompet"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Multi-Wallet Split Allocation Modal */}
      <Modal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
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
                        index === 0
                          ? "Contoh: Cash"
                          : "Contoh: QRIS / GoPay / Tabungan"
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
              <Button
                type="button"
                variant="outline"
                onClick={() => setBatchModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" loading={savingBatch}>
                Simpan Semua Dompet
              </Button>
            </div>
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
