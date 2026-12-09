import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchAllSupabaseRows, getJakartaDateParts } from "@/lib/supabase/queries";
import type {
  Budget,
  Category,
  Debt,
  SavingsGoal,
  Transaction,
  Wallet,
} from "@/types/database";
import { formatMonthYear } from "@/lib/format";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import {
  LiveBentoDashboard,
  type LiveBudgetItem,
  type LiveCategoryBreakdown,
  type MonthlyCashFlowItem,
} from "@/components/dashboard/live-bento-dashboard";

export const metadata: Metadata = {
  title: "Ringkasan",
};

const CAPSULE_HUES = ["#0F3D32", "#0D6E55", "#1D4ED8", "#B45309"];
const TOTAL_CAPSULES = 32;

interface SixMonthTxRow {
  id: string;
  type: Transaction["type"];
  amount: number;
  transaction_date: string;
  category_id: string | null;
  category: { id: string; name: string; color: string } | null;
}

function allocateCapsules(amounts: number[]): number[] {
  const total = amounts.reduce((sum, v) => sum + v, 0);
  if (total <= 0 || amounts.length === 0) return amounts.map(() => 0);

  const exact = amounts.map((v) => (v / total) * TOTAL_CAPSULES);
  const floors = exact.map((e, i) => (amounts[i] > 0 ? Math.max(1, Math.floor(e)) : 0));
  let diff = TOTAL_CAPSULES - floors.reduce((sum, c) => sum + c, 0);

  if (diff > 0) {
    const order = exact
      .map((e, idx) => ({ idx, rem: e - Math.floor(e) }))
      .sort((a, b) => b.rem - a.rem);
    let ptr = 0;
    while (diff > 0 && order.length > 0) {
      floors[order[ptr % order.length].idx] += 1;
      diff -= 1;
      ptr += 1;
    }
  } else if (diff < 0) {
    const order = floors
      .map((c, idx) => ({ idx, c }))
      .sort((a, b) => b.c - a.c);
    let ptr = 0;
    while (diff < 0 && order.length > 0) {
      const targetIdx = order[ptr % order.length].idx;
      if (floors[targetIdx] > 1) {
        floors[targetIdx] -= 1;
        diff += 1;
      }
      ptr += 1;
      if (ptr > 64) break;
    }
  }

  return floors;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { year: currentYear, month: currentMonth, monthPrefix: currentMonthPrefix } =
    getJakartaDateParts();

  const prevDate = new Date(currentYear, currentMonth - 2, 1);
  const prevMonthPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

  const sixMonthsAgo = new Date(currentYear, currentMonth - 6, 1);
  const sixMonthsStart = `${sixMonthsAgo.getFullYear()}-${String(sixMonthsAgo.getMonth() + 1).padStart(2, "0")}-01`;

  const [
    { data: profile, error: profileError },
    { data: walletsRaw, error: walletsError },
    { data: categoriesRaw, error: categoriesError },
    { data: recentTxRaw, error: recentTxError },
    sixMonthRes,
    { data: budgetsRaw, error: budgetsError },
    { data: savingsRaw, error: savingsError },
    { data: debtsRaw, error: debtsError },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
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
      .eq("user_id", user.id)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
    fetchAllSupabaseRows<SixMonthTxRow>(
      (from, to) =>
        supabase
          .from("transactions")
          .select(
            `
          id, type, amount, transaction_date, category_id,
          category:categories(id, name, color)
        `
          )
          .eq("user_id", user.id)
          .gte("transaction_date", sixMonthsStart)
          .neq("type", "transfer")
          .order("transaction_date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to) as unknown as PromiseLike<{
          data: SixMonthTxRow[] | null;
          error: { code?: string | null; message?: string | null } | null;
        }>
    ),
    supabase
      .from("budgets")
      .select("*, category:categories(id, name, color, icon)")
      .eq("user_id", user.id)
      .eq("month", currentMonth)
      .eq("year", currentYear),
    supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("debts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (profileError) dbIssues.push({ source: "Profil", message: profileError.message });
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });
  if (categoriesError) dbIssues.push({ source: "Kategori", message: categoriesError.message });
  if (recentTxError) dbIssues.push({ source: "Mutasi terbaru", message: recentTxError.message });
  if (sixMonthRes.error) {
    dbIssues.push({ source: "Arus kas 6 bulan", message: sixMonthRes.error.message ?? "Gagal memuat arus kas" });
  }
  if (budgetsError) dbIssues.push({ source: "Anggaran", message: budgetsError.message });
  if (savingsError) dbIssues.push({ source: "Target tabungan", message: savingsError.message });
  if (debtsError) dbIssues.push({ source: "Hutang & piutang", message: debtsError.message });

  const wallets = (walletsRaw as Wallet[]) ?? [];
  const categories = (categoriesRaw as Category[]) ?? [];
  const recentTransactions = (recentTxRaw as unknown as Transaction[]) ?? [];
  const sixMonthTx = sixMonthRes.data ?? [];
  const budgetsRawTyped = (budgetsRaw as unknown as Budget[]) ?? [];
  const savings = (savingsRaw as SavingsGoal[]) ?? [];
  const debts = (debtsRaw as Debt[]) ?? [];

  // Build 6-month cashflow series
  const monthlyMap = new Map<string, MonthlyCashFlowItem>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - 1 - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const period = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d);
    const fullPeriod = new Intl.DateTimeFormat("id-ID", {
      month: "short",
      year: "numeric",
    }).format(d);
    monthlyMap.set(key, {
      key,
      period,
      fullPeriod,
      income: 0,
      expense: 0,
      surplus: 0,
    });
  }

  let monthExpense = 0;
  let prevMonthExpense = 0;
  const expenseByCategoryId = new Map<string, number>();
  const expenseCategoryTotals = new Map<string, { id: string; name: string; total: number }>();

  for (const tx of sixMonthTx) {
    const monthKey = tx.transaction_date.slice(0, 7);
    const amount = Number(tx.amount);
    const bucket = monthlyMap.get(monthKey);
    if (bucket) {
      if (tx.type === "income") bucket.income += amount;
      else if (tx.type === "expense") bucket.expense += amount;
      bucket.surplus = bucket.income - bucket.expense;
    }

    if (monthKey === prevMonthPrefix && tx.type === "expense") {
      prevMonthExpense += amount;
    }

    if (monthKey === currentMonthPrefix && tx.type === "expense") {
      monthExpense += amount;
      const catId = tx.category_id ?? "uncategorized";
      expenseByCategoryId.set(catId, (expenseByCategoryId.get(catId) ?? 0) + amount);
      const existing = expenseCategoryTotals.get(catId);
      if (existing) {
        existing.total += amount;
      } else {
        expenseCategoryTotals.set(catId, {
          id: catId,
          name: tx.category?.name ?? "Tanpa Kategori",
          total: amount,
        });
      }
    }
  }

  // Build up to 4 restrained category slices for segmented capsule meter
  const sortedCategories = Array.from(expenseCategoryTotals.values()).sort(
    (a, b) => b.total - a.total
  );
  const topCategories = sortedCategories.slice(0, 3);
  const restTotal = sortedCategories.slice(3).reduce((acc, c) => acc + c.total, 0);
  if (restTotal > 0) {
    topCategories.push({ id: "lainnya", name: "Lainnya", total: restTotal });
  }

  const capsuleCounts = allocateCapsules(topCategories.map((c) => c.total));
  const categoryBreakdown: LiveCategoryBreakdown[] = topCategories.map((c, idx) => ({
    id: c.id,
    name: c.name,
    amount: c.total,
    sharePct: monthExpense > 0 ? Math.round((c.total / monthExpense) * 100) : 0,
    capsules: capsuleCounts[idx] ?? 0,
    color: CAPSULE_HUES[idx % CAPSULE_HUES.length],
  }));

  const budgets: LiveBudgetItem[] = budgetsRawTyped.map((b) => ({
    id: b.id,
    categoryId: b.category_id,
    categoryName: b.category?.name ?? "Kategori",
    spent: expenseByCategoryId.get(b.category_id) ?? 0,
    limit: Number(b.amount_limit),
  }));

  const monthLabel = formatMonthYear(currentMonth, currentYear);
  const firstName =
    (profile?.full_name || user.email?.split("@")[0] || "Pengguna").split(" ")[0];

  return (
    <div className="space-y-3">
      <DbErrorBanner issues={dbIssues} />
      <LiveBentoDashboard
        firstName={firstName}
        monthLabel={monthLabel}
        wallets={wallets}
        categories={categories}
        recentTransactions={recentTransactions}
        sixMonthSeries={Array.from(monthlyMap.values())}
        categoryBreakdown={categoryBreakdown}
        monthExpense={monthExpense}
        prevMonthExpense={prevMonthExpense}
        budgets={budgets}
        savings={savings}
        debts={debts}
      />
    </div>
  );
}
