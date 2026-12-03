import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction, Wallet } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { TransactionsManager } from "@/components/transactions/transactions-manager";

export const metadata: Metadata = {
  title: "Transaksi",
};

export default async function TransactionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: transactions, error: transactionsError },
    { data: wallets, error: walletsError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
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
      .limit(500),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user.id)
      .order("is_archived", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (transactionsError) dbIssues.push({ source: "Transaksi", message: transactionsError.message });
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });
  if (categoriesError) dbIssues.push({ source: "Kategori", message: categoriesError.message });

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <TransactionsManager
        transactions={(transactions as unknown as Transaction[]) ?? []}
        wallets={(wallets as Wallet[]) ?? []}
        categories={(categories as Category[]) ?? []}
      />
    </div>
  );
}
