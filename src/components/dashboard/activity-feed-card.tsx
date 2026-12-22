"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeftRight, Plus, Search } from "lucide-react";
import type { ActivityRowItem, TxFilter } from "@/lib/dashboard/metrics";
import { cn } from "@/lib/utils";

interface ActivityFeedFilterProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  txFilter: TxFilter;
  onTxFilterChange: (next: TxFilter) => void;
  hasActiveFilter: boolean;
  onResetFilters: () => void;
}

interface ActivityFeedCardProps {
  titleId: string;
  subtitle: string;
  rows: ActivityRowItem[];
  totalUnfilteredCount: number;
  headerAction?: "link" | "reset";
  onHeaderReset?: () => void;
  filterControls?: ActivityFeedFilterProps;
  onCreateFirstTx?: () => void;
  fullHeight?: boolean;
}

const FILTER_OPTIONS: ReadonlyArray<{ key: TxFilter; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "income", label: "Masuk" },
  { key: "expense", label: "Keluar" },
  { key: "transfer", label: "Transfer" },
];

export function ActivityFeedCard({
  titleId,
  subtitle,
  rows,
  totalUnfilteredCount,
  headerAction = "link",
  onHeaderReset,
  filterControls,
  onCreateFirstTx,
  fullHeight = false,
}: ActivityFeedCardProps) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "lg:col-span-4 min-w-0 flex flex-col justify-between gap-3 rounded-[22px] border border-border bg-surface p-4 sm:p-5",
        fullHeight && "xl:h-full"
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id={titleId} className="text-[16px] font-semibold tracking-tight text-foreground">
              Aktivitas terbaru
            </h2>
            <p className="text-[12px] text-muted-foreground">{subtitle}</p>
          </div>
          {headerAction === "reset" && onHeaderReset ? (
            <button
              type="button"
              onClick={onHeaderReset}
              className="text-[12px] font-semibold text-brand hover:underline"
            >
              Reset
            </button>
          ) : (
            <Link
              href="/transactions"
              className="text-[12px] font-semibold text-brand hover:underline"
            >
              Lihat semua
            </Link>
          )}
        </div>

        {filterControls && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 min-w-[140px]">
              <label htmlFor="live-tx-search" className="sr-only">
                Cari mutasi
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                id="live-tx-search"
                type="search"
                value={filterControls.searchQuery}
                onChange={(e) => filterControls.onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && filterControls.searchQuery) {
                    filterControls.onSearchChange("");
                  }
                }}
                placeholder="Cari mutasi..."
                className="h-8 w-full rounded-xl border border-border bg-background pl-8 pr-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="Filter jenis mutasi"
              className="inline-flex items-center rounded-xl border border-border bg-background p-0.5"
            >
              {FILTER_OPTIONS.map((option) => {
                const active = filterControls.txFilter === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => filterControls.onTxFilterChange(option.key)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-[8px] px-2 py-1 text-[11px] transition-colors duration-150",
                      active
                        ? "bg-surface font-semibold text-brand border border-border"
                        : "font-medium text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {filterControls.hasActiveFilter && (
              <button
                type="button"
                onClick={filterControls.onResetFilters}
                className="h-8 rounded-xl border border-border bg-surface-subtle px-2.5 text-[11px] font-semibold text-foreground hover:bg-surface-hover"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-start">
        {totalUnfilteredCount === 0 ? (
          <div className="flex flex-1 min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/70 px-4 py-6 text-center">
            <ArrowLeftRight
              className="mb-2 h-5 w-5 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-[13px] font-semibold text-foreground">
              Belum ada transaksi tercatat
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Catat transaksi pertamamu untuk melihat riwayat mutasi terbaru di sini.
            </p>
            {onCreateFirstTx && (
              <button
                type="button"
                onClick={onCreateFirstTx}
                className="mt-3 inline-flex items-center gap-1 rounded-xl bg-brand hover:bg-brand-hover px-3.5 py-2 text-[12px] font-semibold text-brand-foreground"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Catat Transaksi</span>
              </button>
            )}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-1 min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-background/70 px-4 py-6 text-center">
            <p className="text-[13px] font-semibold text-foreground">
              Tidak ada mutasi yang cocok
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Ubah kata kunci pencarian atau reset filter untuk melihat semua transaksi.
            </p>
            {(filterControls?.onResetFilters || onHeaderReset) && (
              <button
                type="button"
                onClick={filterControls?.onResetFilters ?? onHeaderReset}
                className="mt-3 rounded-xl bg-brand hover:bg-brand-hover px-3.5 py-1.5 text-[12px] font-semibold text-brand-foreground"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <ul
            className={cn(
              fullHeight ? "flex-1 flex flex-col justify-between gap-2" : "space-y-2.5"
            )}
          >
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-border/80 bg-background/75 px-3 py-2.5 transition-colors duration-150 hover:bg-surface-subtle"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      row.badgeTone
                    )}
                  >
                    {row.monogram}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {row.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{row.meta}</p>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-[13px] font-semibold tabular-nums",
                    row.amountTone
                  )}
                >
                  {row.formattedAmount}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
