import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchAllSupabaseRows } from "@/lib/supabase/queries";
import type { Transaction, Wallet } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { ReportsClient } from "@/components/reports/reports-client";

export const metadata: Metadata = {
  title: "Laporan & Export",
};

export default async function ReportsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile, error: profileError },
    transactionsRes,
    { data: wallets, error: walletsError },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    fetchAllSupabaseRows<Transaction>(
      (from, to) =>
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
          .range(from, to) as unknown as PromiseLike<{
          data: Transaction[] | null;
          error: { code?: string | null; message?: string | null } | null;
        }>,
      1000,
      5
    ),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (profileError) dbIssues.push({ source: "Profil", message: profileError.message });
  if (transactionsRes.error) {
    dbIssues.push({
      source: "Transaksi laporan",
      message: transactionsRes.error.message ?? "Gagal memuat data laporan",
    });
  }
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });

  const userName = profile?.full_name || user.email || "Pengguna MoneyMind";

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <ReportsClient
        transactions={transactionsRes.data}
        wallets={(wallets as Wallet[]) ?? []}
        userName={userName}
      />
    </div>
  );
}
