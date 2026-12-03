import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Debt, Wallet } from "@/types/database";
import { DebtsManager } from "@/components/debts/debts-manager";

export const metadata: Metadata = {
  title: "Hutang & Piutang",
};

export default async function DebtsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: debts }, { data: wallets }] = await Promise.all([
    supabase
      .from("debts")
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
    <DebtsManager
      debts={(debts as Debt[]) ?? []}
      wallets={(wallets as Wallet[]) ?? []}
    />
  );
}
