import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Category, Wallet } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { WalletsManager } from "@/components/wallets/wallets-manager";

export const metadata: Metadata = {
  title: "Dompet",
};

export default async function WalletsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: wallets, error: walletsError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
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
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });
  if (categoriesError) dbIssues.push({ source: "Kategori", message: categoriesError.message });

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <WalletsManager
        wallets={(wallets as Wallet[]) ?? []}
        categories={(categories as Category[]) ?? []}
      />
    </div>
  );
}
