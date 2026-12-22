"use client";

import React from "react";
import { ArrowLeftRight, ArrowRight, Pencil, Trash2 } from "lucide-react";
import type { Transaction } from "@/types/database";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DynamicIcon } from "@/components/ui/icon-map";

interface TransactionsTableProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function TransactionsTable({
  transactions,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  return (
    <Card className="hidden overflow-hidden md:block">
      <div
        tabIndex={0}
        role="region"
        aria-label="Daftar riwayat transaksi"
        className="max-h-[65vh] overflow-auto"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-xs font-medium text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3">Tanggal</th>
              <th scope="col" className="px-4 py-3">Kategori &amp; Catatan</th>
              <th scope="col" className="px-4 py-3">Dompet</th>
              <th scope="col" className="px-4 py-3">Tipe</th>
              <th scope="col" className="px-4 py-3 text-right">Nominal</th>
              <th scope="col" className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface">
            {transactions.map((tx) => (
              <tr key={tx.id} className="transition-colors hover:bg-surface-hover">
                <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground tabular-nums">
                  {formatDate(tx.transaction_date)}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle"
                      style={{
                        color:
                          tx.type === "transfer"
                            ? "var(--transfer)"
                            : tx.category?.color || "var(--muted-foreground)",
                      }}
                    >
                      {tx.type === "transfer" ? (
                        <ArrowLeftRight className="h-4 w-4" />
                      ) : (
                        <DynamicIcon name={tx.category?.icon} className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {tx.type === "transfer"
                          ? "Transfer Antar Dompet"
                          : tx.category?.name || "Tanpa Kategori"}
                      </p>
                      {tx.note && (
                        <p className="max-w-xs truncate text-xs text-muted-foreground">
                          {tx.note}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-foreground-secondary">
                  {tx.type === "transfer" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <span>{tx.wallet?.name ?? "-"}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{tx.to_wallet?.name ?? "-"}</span>
                    </span>
                  ) : (
                    tx.wallet?.name ?? "-"
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <Badge
                    variant={
                      tx.type === "income"
                        ? "income"
                        : tx.type === "expense"
                          ? "expense"
                          : "transfer"
                    }
                  >
                    {tx.type === "income"
                      ? "Masuk"
                      : tx.type === "expense"
                        ? "Keluar"
                        : "Transfer"}
                  </Badge>
                </td>
                <td
                  className={cn(
                    "whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums",
                    tx.type === "income"
                      ? "text-income"
                      : tx.type === "expense"
                        ? "text-expense"
                        : "text-transfer"
                  )}
                >
                  {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                  {formatCurrency(Number(tx.amount))}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(tx)}
                      aria-label="Edit transaksi"
                      className="min-h-[36px] min-w-[36px] h-9 w-9"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(tx)}
                      aria-label="Hapus transaksi"
                      className="min-h-[36px] min-w-[36px] h-9 w-9 text-expense hover:text-expense"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
