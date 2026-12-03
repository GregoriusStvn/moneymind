import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Debt, Wallet } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { DebtsManager } from "@/components/debts/debts-manager";

export const metadata: Metadata = {
  title: "Hutang & Piutang",
};

export default async function DebtsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: debts, error: debtsError },
    { data: wallets, error: walletsError },
  ] = await Promise.all([
    supabase
      .from("debts")
      .select("*")
      .eq("user_id", user.id)
      .order("status", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (debtsError) dbIssues.push({ source: "Hutang & piutang", message: debtsError.message });
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <DebtsManager
        debts={(debts as Debt[]) ?? []}
        wallets={(wallets as Wallet[]) ?? []}
      />
    </div>
  );
}
