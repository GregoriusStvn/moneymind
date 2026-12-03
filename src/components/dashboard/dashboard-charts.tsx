"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface MonthlyCashflowPoint {
  label: string;
  income: number;
  expense: number;
}

export interface CategorySlice {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

interface DashboardChartsProps {
  monthlyData: MonthlyCashflowPoint[];
  categorySlices: CategorySlice[];
  monthLabel: string;
}

export function DashboardCharts({
  monthlyData,
  categorySlices,
  monthLabel,
}: DashboardChartsProps) {
  const hasCashflow = monthlyData.some((d) => d.income > 0 || d.expense > 0);
  const totalCategoryExpense = categorySlices.reduce((acc, s) => acc + s.value, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* 6-Month Cashflow Chart */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <div>
            <CardTitle>Arus Kas 6 Bulan Terakhir</CardTitle>
            <CardDescription>Perbandingan pemasukan dan pengeluaran bulanan</CardDescription>
          </div>
          <div className="hidden items-center gap-4 text-xs text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-income" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-expense" />
              Pengeluaran
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {!hasCashflow ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              Belum ada data arus kas untuk ditampilkan.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  barGap={6}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    tickFormatter={(v) => formatCompactCurrency(Number(v))}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--surface-subtle)", opacity: 0.7 }}
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                    formatter={(value, name) => [
                      formatCurrency(Number(value ?? 0)),
                      name === "income" ? "Pemasukan" : "Pengeluaran",
                    ]}
                  />
                  <Bar
                    dataKey="income"
                    name="income"
                    fill="var(--income)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="expense"
                    name="expense"
                    fill="var(--expense)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expense Breakdown Donut */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pengeluaran per Kategori</CardTitle>
            <CardDescription>{monthLabel}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {categorySlices.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              Belum ada pengeluaran bulan ini.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySlices}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={2}
                      stroke="var(--surface)"
                      strokeWidth={2}
                    >
                      {categorySlices.map((entry, idx) => (
                        <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                        color: "var(--foreground)",
                      }}
                      formatter={(value) => [formatCurrency(Number(value ?? 0)), "Total"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] text-muted-foreground">Total</span>
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    {formatCompactCurrency(totalCategoryExpense)}
                  </span>
                </div>
              </div>

              <ul className="space-y-2">
                {categorySlices.map((slice) => (
                  <li
                    key={slice.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="truncate font-medium text-foreground">
                        {slice.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {formatCurrency(slice.value)}{" "}
                      <span className="text-[11px]">({slice.percentage}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
