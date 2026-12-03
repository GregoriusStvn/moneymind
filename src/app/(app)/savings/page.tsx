import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SavingsGoal, Wallet } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { SavingsManager } from "@/components/savings/savings-manager";

export const metadata: Metadata = {
  title: "Target Tabungan",
};

export default async function SavingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: goals, error: goalsError },
    { data: wallets, error: walletsError },
  ] = await Promise.all([
    supabase
      .from("savings_goals")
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
  if (goalsError) dbIssues.push({ source: "Target tabungan", message: goalsError.message });
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <SavingsManager
        goals={(goals as SavingsGoal[]) ?? []}
        wallets={(wallets as Wallet[]) ?? []}
      />
    </div>
  );
}
