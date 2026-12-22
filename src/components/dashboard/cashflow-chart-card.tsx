"use client";

import React, { useMemo } from "react";
import type { MonthlyCashFlowItem } from "@/lib/dashboard/metrics";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface CashflowChartCardProps {
  titleId: string;
  series: MonthlyCashFlowItem[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  summaryLabel: string;
  summaryValueText: string;
  showHeaderRatio?: boolean;
  maxBarHeight?: number;
  fullHeight?: boolean;
}

export function CashflowChartCard({
  titleId,
  series,
  selectedIndex,
  onSelectIndex,
  summaryLabel,
  summaryValueText,
  showHeaderRatio = false,
  maxBarHeight = 156,
  fullHeight = false,
}: CashflowChartCardProps) {
  const activePoint = series[selectedIndex] ??
    series[series.length - 1] ?? {
      key: "",
      period: "-",
      fullPeriod: "-",
      income: 0,
      expense: 0,
      surplus: 0,
    };

  const maxFlowBarValue = useMemo(
    () =>
      Math.max(
        ...series.flatMap((p) => [Math.max(0, p.income), Math.max(0, p.expense)]),
        1
      ),
    [series]
  );

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "lg:col-span-4 min-w-0 flex flex-col justify-between rounded-[22px] border border-border bg-surface p-4 sm:p-5",
        fullHeight ? "gap-3 xl:h-full" : "gap-4"
      )}
    >
      <div className={fullHeight ? "space-y-2.5" : "space-y-3"}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              id={titleId}
              className="text-[16px] font-semibold tracking-tight text-foreground"
            >
              Arus kas 6 bulan
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Perbandingan pemasukan dan pengeluaran
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
              activePoint.surplus >= 0
                ? "bg-[#D1FAE5] text-[#0F3D32] dark:bg-[#10382C] dark:text-[#A7F3D0]"
                : "bg-expense-bg text-expense"
            )}
          >
            {activePoint.period} {activePoint.surplus >= 0 ? "+" : ""}
            {formatCompactCurrency(activePoint.surplus)}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#0F3D32] dark:bg-[#1F8A6B]" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#CBD5CF] dark:bg-[#2D333E]" />
              Pengeluaran
            </span>
          </div>
          {showHeaderRatio && (
            <span className="tabular-nums">
              {formatCompactCurrency(activePoint.income)} /{" "}
              {formatCompactCurrency(activePoint.expense)}
            </span>
          )}
        </div>
      </div>

      <div
        className={cn(
          "grid grid-cols-6 items-end gap-2 pt-2",
          fullHeight ? "flex-1 min-h-[190px]" : "h-[196px]"
        )}
      >
        {series.map((point, index) => {
          const isSelected = index === selectedIndex;
          const incH =
            point.income > 0
              ? Math.max(12, Math.round((point.income / maxFlowBarValue) * maxBarHeight))
              : 4;
          const expH =
            point.expense > 0
              ? Math.max(12, Math.round((point.expense / maxFlowBarValue) * maxBarHeight))
              : 4;

          return (
            <button
              key={point.key || point.period}
              type="button"
              onClick={() => onSelectIndex(index)}
              aria-pressed={isSelected}
              aria-label={`${point.fullPeriod}: masuk ${formatCurrency(
                point.income
              )}, keluar ${formatCurrency(point.expense)}`}
              className={cn(
                "group flex h-full flex-col items-center justify-end gap-2 rounded-xl py-1 transition-colors duration-150",
                isSelected ? "bg-background/70" : "hover:bg-background/40"
              )}
            >
              <div className="flex items-end gap-1">
                <span
                  style={{ height: `${incH}px` }}
                  className={cn(
                    "w-3 rounded-t-[5px] transition-colors duration-150 sm:w-3.5",
                    isSelected
                      ? "bg-[#0F3D32] dark:bg-[#1F8A6B]"
                      : "bg-[#4C7A6D] group-hover:bg-[#0F3D32] dark:bg-[#165946] dark:group-hover:bg-[#1F8A6B]"
                  )}
                />
                <span
                  style={{ height: `${expH}px` }}
                  className="w-3 rounded-t-[5px] bg-[#CBD5CF] dark:bg-[#2D333E] sm:w-3.5"
                />
              </div>
              <span
                className={cn(
                  "text-[11px]",
                  isSelected ? "font-bold text-brand" : "font-medium text-muted-foreground"
                )}
              >
                {point.period}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-[12px]">
        <span className="font-medium text-muted-foreground">{summaryLabel}</span>
        <span className="font-semibold tabular-nums text-income">{summaryValueText}</span>
      </div>
    </section>
  );
}
