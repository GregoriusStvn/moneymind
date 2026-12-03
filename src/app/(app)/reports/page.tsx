import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Transaction, Wallet } from "@/types/database";
import { ReportsClient } from "@/components/reports/reports-client";

export const metadata: Metadata = {
  title: "Laporan & Export",
};

export default async function ReportsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: transactions }, { data: wallets }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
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
      .limit(2000),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: true }),
  ]);

  const userName = profile?.full_name || user?.email || "Pengguna MoneyMind";

  return (
    <ReportsClient
      transactions={(transactions as unknown as Transaction[]) ?? []}
      wallets={(wallets as Wallet[]) ?? []}
      userName={userName}
    />
  );
}
