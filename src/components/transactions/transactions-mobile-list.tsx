"use client";

import React from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import type { Transaction } from "@/types/database";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface TransactionsMobileListProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function TransactionsMobileList({
  transactions,
  onEdit,
  onDelete,
}: TransactionsMobileListProps) {
  return (
    <div className="space-y-2.5 md:hidden">
      {transactions.map((tx) => (
        <Card key={tx.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                    tx.type === "income"
                      ? "border-income-border bg-income-bg text-income"
                      : tx.type === "expense"
                        ? "border-expense-border bg-expense-bg text-expense"
                        : "border-transfer-border bg-transfer-bg text-transfer"
                  )}
                >
                  {tx.type === "income" ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : tx.type === "expense" ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : (
                    <ArrowLeftRight className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {tx.type === "transfer"
                      ? `${tx.wallet?.name ?? "-"} → ${tx.to_wallet?.name ?? "-"}`
                      : tx.category?.name || "Tanpa Kategori"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(tx.transaction_date)}
                    {tx.type !== "transfer" && tx.wallet?.name ? ` · ${tx.wallet.name}` : ""}
                  </p>
                </div>
              </div>

              <p
                className={cn(
                  "shrink-0 text-sm font-semibold tabular-nums",
                  tx.type === "income"
                    ? "text-income"
                    : tx.type === "expense"
                      ? "text-expense"
                      : "text-transfer"
                )}
              >
                {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                {formatCurrency(Number(tx.amount))}
              </p>
            </div>

            {tx.note && (
              <p className="mt-2.5 text-xs text-foreground-secondary">{tx.note}</p>
            )}

            <div className="mt-3 flex justify-end gap-1 border-t border-border pt-2">
              <Button variant="ghost" size="sm" onClick={() => onEdit(tx)}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(tx)}
                className="text-expense hover:text-expense"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
