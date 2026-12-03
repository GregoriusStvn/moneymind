import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction, Wallet } from "@/types/database";
import { TransactionsManager } from "@/components/transactions/transactions-manager";

export const metadata: Metadata = {
  title: "Transaksi",
};

export default async function TransactionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: transactions }, { data: wallets }, { data: categories }] = await Promise.all([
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
      .limit(500),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user!.id)
      .order("is_archived", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user!.id)
      .order("name", { ascending: true }),
  ]);

  return (
    <TransactionsManager
      transactions={(transactions as unknown as Transaction[]) ?? []}
      wallets={(wallets as Wallet[]) ?? []}
      categories={(categories as Category[]) ?? []}
    />
  );
}
