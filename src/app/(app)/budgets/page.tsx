import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchAllSupabaseRows, getJakartaDateParts } from "@/lib/supabase/queries";
import type { Budget, Category } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { BudgetsManager } from "@/components/budgets/budgets-manager";

export const metadata: Metadata = {
  title: "Anggaran Bulanan",
};

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; year?: string }>;
}) {
  const sp = await searchParams;
  const jakarta = getJakartaDateParts();
  const parsedMonth = Number(sp.month);
  const parsedYear = Number(sp.year);
  const month =
    Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : jakarta.month;
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : jakarta.year;

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: budgets, error: budgetsError },
    { data: expenseCategories, error: categoriesError },
    monthExpensesRes,
  ] = await Promise.all([
    supabase
      .from("budgets")
      .select("*, category:categories(id, name, color, icon)")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .order("name", { ascending: true }),
    fetchAllSupabaseRows<{ category_id: string | null; amount: number }>((from, to) =>
      supabase
        .from("transactions")
        .select("category_id, amount")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .gte("transaction_date", startDate)
        .lte("transaction_date", endDate)
        .order("transaction_date", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (budgetsError) dbIssues.push({ source: "Anggaran", message: budgetsError.message });
  if (categoriesError) dbIssues.push({ source: "Kategori", message: categoriesError.message });
  if (monthExpensesRes.error) {
    dbIssues.push({
      source: "Realisasi pengeluaran",
      message: monthExpensesRes.error.message ?? "Gagal memuat realisasi anggaran",
    });
  }

  const spentByCategory: Record<string, number> = {};
  for (const tx of monthExpensesRes.data) {
    if (!tx.category_id) continue;
    spentByCategory[tx.category_id] =
      (spentByCategory[tx.category_id] ?? 0) + Number(tx.amount);
  }

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <BudgetsManager
        month={month}
        year={year}
        budgets={(budgets as unknown as Budget[]) ?? []}
        expenseCategories={(expenseCategories as Category[]) ?? []}
        spentByCategory={spentByCategory}
      />
    </div>
  );
}
