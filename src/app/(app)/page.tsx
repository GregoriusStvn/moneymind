import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  PiggyBank,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Budget, SavingsGoal, Transaction, Wallet } from "@/types/database";
import { formatCurrency, formatDate, formatMonthYear } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DynamicIcon } from "@/components/ui/icon-map";
import {
  DashboardCharts,
  type CategorySlice,
  type MonthlyCashflowPoint,
} from "@/components/dashboard/dashboard-charts";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentMonthPrefix = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;

  // Fetch 6 months window for trend chart
  const sixMonthsAgo = new Date(currentYear, currentMonth - 6, 1);
  const sixMonthsStart = `${sixMonthsAgo.getFullYear()}-${String(sixMonthsAgo.getMonth() + 1).padStart(2, "0")}-01`;

  const [
    { data: profile },
    { data: walletsRaw },
    { data: recentTxRaw },
    { data: sixMonthTxRaw },
    { data: budgetsRaw },
    { data: savingsRaw },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
    supabase
      .from("transactions")
      .select(
        `
        *,
        wallet:wallets!transactions_wallet_id_fkey(id, name, type, color, icon),
        to_wallet:wallets!transactions_to_wallet_id_fkey(id, name, type, color, icon),
        category:categories(id, name, type, color, icon)
      `
      )
      .eq("user_id", user!.id)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("transactions")
      .select(
        `
        id, type, amount, transaction_date, category_id,
        category:categories(id, name, color)
      `
      )
      .eq("user_id", user!.id)
      .gte("transaction_date", sixMonthsStart)
      .neq("type", "transfer"),
    supabase
      .from("budgets")
      .select("*, category:categories(id, name, color, icon)")
      .eq("user_id", user!.id)
      .eq("month", currentMonth)
      .eq("year", currentYear),
    supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", user!.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const wallets = (walletsRaw as Wallet[]) ?? [];
  const recentTx = (recentTxRaw as unknown as Transaction[]) ?? [];
  const sixMonthTx = (sixMonthTxRaw as unknown as Transaction[]) ?? [];
  const budgets = (budgetsRaw as unknown as Budget[]) ?? [];
  const savings = (savingsRaw as SavingsGoal[]) ?? [];

  const totalBalance = wallets.reduce((acc, w) => acc + Number(w.balance), 0);

  // Build 6-month series
  const monthlyMap = new Map<string, MonthlyCashflowPoint>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - 1 - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d);
    monthlyMap.set(key, { label, income: 0, expense: 0 });
  }

  let monthIncome = 0;
  let monthExpense = 0;
  const expenseByCategoryId = new Map<string, number>();
  const expenseCategoryMeta = new Map<string, { name: string; color: string; total: number }>();

  for (const tx of sixMonthTx) {
    const monthKey = tx.transaction_date.slice(0, 7);
    const amount = Number(tx.amount);
    const bucket = monthlyMap.get(monthKey);
    if (bucket) {
      if (tx.type === "income") bucket.income += amount;
      else if (tx.type === "expense") bucket.expense += amount;
    }

    if (monthKey === currentMonthPrefix) {
      if (tx.type === "income") monthIncome += amount;
      else if (tx.type === "expense") {
        monthExpense += amount;
        const catId = tx.category_id ?? "uncategorized";
        expenseByCategoryId.set(catId, (expenseByCategoryId.get(catId) ?? 0) + amount);
        const existing = expenseCategoryMeta.get(catId);
        if (existing) {
          existing.total += amount;
        } else {
          expenseCategoryMeta.set(catId, {
            name: tx.category?.name ?? "Tanpa Kategori",
            color: tx.category?.color ?? "#71717A",
            total: amount,
          });
        }
      }
    }
  }

  const netCashflow = monthIncome - monthExpense;
  const savingRate =
    monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : 0;

  // Limit donut slices to top 5 + "Lainnya"
  const sortedCategories = Array.from(expenseCategoryMeta.values()).sort(
    (a, b) => b.total - a.total
  );
  const topFive = sortedCategories.slice(0, 5);
  const othersTotal = sortedCategories.slice(5).reduce((acc, c) => acc + c.total, 0);
  if (othersTotal > 0) {
    topFive.push({ name: "Lainnya", color: "#71717A", total: othersTotal });
  }

  const categorySlices: CategorySlice[] = topFive.map((c) => ({
    name: c.name,
    value: c.total,
    color: c.color,
    percentage: monthExpense > 0 ? Math.round((c.total / monthExpense) * 100) : 0,
  }));

  const monthLabel = formatMonthYear(currentMonth, currentYear);
  const firstName =
    (profile?.full_name || user?.email?.split("@")[0] || "Pengguna").split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {monthLabel}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            Halo, {firstName}
          </h1>
        </div>
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          <span>Lihat Laporan & Export</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-brand">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Total Saldo</span>
              <WalletIcon className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatCurrency(totalBalance)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Dari {wallets.length} dompet aktif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Pemasukan Bulan Ini</span>
              <TrendingUp className="h-4 w-4 text-income" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight text-income tabular-nums">
              +{formatCurrency(monthIncome)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Periode {monthLabel}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Pengeluaran Bulan Ini</span>
              <TrendingDown className="h-4 w-4 text-expense" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight text-expense tabular-nums">
              -{formatCurrency(monthExpense)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Periode {monthLabel}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Arus Kas Bersih</span>
              <Badge variant={netCashflow >= 0 ? "income" : "expense"}>
                {monthIncome > 0 ? `${savingRate}%` : "0%"}
              </Badge>
            </div>
            <p
              className={cn(
                "mt-2.5 text-2xl font-semibold tracking-tight tabular-nums",
                netCashflow >= 0 ? "text-foreground" : "text-expense"
              )}
            >
              {netCashflow >= 0 ? "+" : ""}
              {formatCurrency(netCashflow)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {netCashflow >= 0 ? "Surplus bulan ini" : "Defisit bulan ini"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Wallets Quick Strip */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Dompet Kamu</h2>
          <Link
            href="/wallets"
            className="text-xs font-medium text-brand hover:underline"
          >
            Kelola Dompet
          </Link>
        </div>
        {wallets.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Dompet kamu masih kosong
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Bebas buat dompet apa saja (Cash, QRIS, Bank, Tabungan, dll.) lalu masukkan nominal uangmu.
                </p>
              </div>
              <Link
                href="/wallets"
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition-colors hover:bg-brand-hover"
              >
                Buat Dompet
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {wallets.slice(0, 4).map((w) => (
              <Link key={w.id} href="/wallets" className="block">
                <Card className="transition-colors duration-150 hover:border-border-strong">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                      style={{ color: w.color }}
                    >
                      <DynamicIcon name={w.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-muted-foreground">
                        {w.name}
                      </p>
                      <p className="mt-0.5 truncate text-base font-semibold text-foreground tabular-nums">
                        {formatCurrency(Number(w.balance))}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Analytics Charts */}
      <DashboardCharts
        monthlyData={Array.from(monthlyMap.values())}
        categorySlices={categorySlices}
        monthLabel={monthLabel}
      />

      {/* Bottom Row: Recent Transactions + Budgets/Savings Snapshot */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent Transactions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Transaksi Terbaru</CardTitle>
              <CardDescription>6 catatan mutasi terakhir dari semua dompet</CardDescription>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-medium text-brand hover:underline"
            >
              Lihat Semua
            </Link>
          </CardHeader>
          <CardContent>
            {recentTx.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                Belum ada transaksi tercatat. Tekan tombol{" "}
                <strong className="text-foreground">+ Catat Transaksi</strong> untuk memulai.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentTx.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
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
                        <p className="truncate text-sm font-medium text-foreground">
                          {tx.type === "transfer"
                            ? `${tx.wallet?.name ?? "-"} → ${tx.to_wallet?.name ?? "-"}`
                            : tx.category?.name || "Tanpa Kategori"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDate(tx.transaction_date)}
                          {tx.type !== "transfer" && tx.wallet?.name ? ` · ${tx.wallet.name}` : ""}
                          {tx.note ? ` · ${tx.note}` : ""}
                        </p>
                      </div>
                    </div>

                    <span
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
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Budgets & Savings Snapshot */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-brand" />
                <CardTitle className="text-sm">Anggaran Bulan Ini</CardTitle>
              </div>
              <Link href="/budgets" className="text-xs font-medium text-brand hover:underline">
                Atur
              </Link>
            </CardHeader>
            <CardContent>
              {budgets.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada batas anggaran bulan ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {budgets.slice(0, 3).map((b) => {
                    const spent = expenseByCategoryId.get(b.category_id) ?? 0;
                    const limit = Number(b.amount_limit);
                    const pct = Math.min(100, Math.round((spent / limit) * 100));
                    const isOver = spent > limit;
                    const isWarn = !isOver && pct >= 80;

                    return (
                      <div key={b.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-foreground">
                            {b.category?.name ?? "Kategori"}
                          </span>
                          <span className="shrink-0 text-muted-foreground tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              isOver
                                ? "bg-expense"
                                : isWarn
                                  ? "bg-warning"
                                  : "bg-brand"
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <PiggyBank className="h-4 w-4 text-brand" />
                <CardTitle className="text-sm">Target Tabungan</CardTitle>
              </div>
              <Link href="/savings" className="text-xs font-medium text-brand hover:underline">
                Detail
              </Link>
            </CardHeader>
            <CardContent>
              {savings.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada target tabungan aktif.
                </p>
              ) : (
                <div className="space-y-3">
                  {savings.map((goal) => {
                    const pct = Math.min(
                      100,
                      Math.round((Number(goal.current_amount) / Number(goal.target_amount)) * 100)
                    );
                    return (
                      <div key={goal.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-foreground">
                            {goal.name}
                          </span>
                          <span className="shrink-0 text-muted-foreground tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className="h-full rounded-full bg-income transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatCurrency(Number(goal.current_amount))} /{" "}
                          {formatCurrency(Number(goal.target_amount))}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
