import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { SavingsGoal, Wallet } from "@/types/database";
import { SavingsManager } from "@/components/savings/savings-manager";

export const metadata: Metadata = {
  title: "Target Tabungan",
};

export default async function SavingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: goals }, { data: wallets }] = await Promise.all([
    supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", user!.id)
      .order("status", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("wallets")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: true }),
  ]);

  return (
    <SavingsManager
      goals={(goals as SavingsGoal[]) ?? []}
      wallets={(wallets as Wallet[]) ?? []}
    />
  );
}
