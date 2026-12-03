import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Budget, Category } from "@/types/database";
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
  const now = new Date();
  const parsedMonth = Number(sp.month);
  const parsedYear = Number(sp.year);
  const month =
    Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : now.getMonth() + 1;
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : now.getFullYear();

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: budgets }, { data: expenseCategories }, { data: monthExpenses }] =
    await Promise.all([
      supabase
        .from("budgets")
        .select("*, category:categories(id, name, color, icon)")
        .eq("user_id", user!.id)
        .eq("month", month)
        .eq("year", year)
        .order("created_at", { ascending: true }),
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user!.id)
        .eq("type", "expense")
        .order("name", { ascending: true }),
      supabase
        .from("transactions")
        .select("category_id, amount")
        .eq("user_id", user!.id)
        .eq("type", "expense")
        .gte("transaction_date", startDate)
        .lte("transaction_date", endDate),
    ]);

  const spentByCategory: Record<string, number> = {};
  for (const tx of monthExpenses ?? []) {
    if (!tx.category_id) continue;
    spentByCategory[tx.category_id] =
      (spentByCategory[tx.category_id] ?? 0) + Number(tx.amount);
  }

  return (
    <BudgetsManager
      month={month}
      year={year}
      budgets={(budgets as unknown as Budget[]) ?? []}
      expenseCategories={(expenseCategories as Category[]) ?? []}
      spentByCategory={spentByCategory}
    />
  );
}
