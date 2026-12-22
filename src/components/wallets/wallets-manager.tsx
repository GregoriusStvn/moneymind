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
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Wallet } from "@/types/database";
import { deleteWalletAction, toggleArchiveWalletAction } from "@/app/actions/wallets";
import { formatCurrency } from "@/lib/format";
import { summarizeActiveWallets } from "@/lib/wallets/helpers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { COLOR_SWATCHES, DynamicIcon } from "@/components/ui/icon-map";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { WalletFormModal } from "./wallet-form-modal";
import { WalletBatchModal } from "./wallet-batch-modal";

interface WalletsManagerProps {
  wallets: Wallet[];
  categories: Category[];
}

export function WalletsManager({ wallets, categories }: WalletsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSession, setModalSession] = useState(0);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchSession, setBatchSession] = useState(0);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const { activeWallets, archivedWallets, totalBalance, topWallet } = useMemo(
    () => summarizeActiveWallets(wallets),
    [wallets]
  );

  const openCreate = () => {
    setEditing(null);
    setModalSession((s) => s + 1);
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditing(w);
    setModalSession((s) => s + 1);
    setModalOpen(true);
  };

  const openBatchModal = () => {
    setBatchSession((s) => s + 1);
    setBatchModalOpen(true);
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
  const defaultColor = COLOR_SWATCHES[activeWallets.length % COLOR_SWATCHES.length] ?? "#0F3D32";

  return (
    <div className="space-y-6">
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

      <WalletFormModal
        key={`wallet-form-${modalSession}`}
        open={modalOpen}
        editing={editing}
        defaultColor={defaultColor}
        onClose={() => setModalOpen(false)}
      />

      <WalletBatchModal
        key={`wallet-batch-${batchSession}`}
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
      />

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
