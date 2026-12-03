import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Category, Wallet } from "@/types/database";
import { WalletsManager } from "@/components/wallets/wallets-manager";

export const metadata: Metadata = {
  title: "Dompet",
};

export default async function WalletsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: wallets }, { data: categories }] = await Promise.all([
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
    <WalletsManager
      wallets={(wallets as Wallet[]) ?? []}
      categories={(categories as Category[]) ?? []}
    />
  );
}
