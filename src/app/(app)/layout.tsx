import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Category, Wallet } from "@/types/database";
import { AppShell } from "@/components/layout/app-shell";
import type { DbQueryIssue } from "@/components/ui/db-error-banner";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile, error: profileError },
    { data: wallets, error: walletsError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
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
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const dbIssues: DbQueryIssue[] = [];
  if (profileError) dbIssues.push({ source: "Profil", message: profileError.message });
  if (walletsError) dbIssues.push({ source: "Dompet", message: walletsError.message });
  if (categoriesError) dbIssues.push({ source: "Kategori", message: categoriesError.message });

  const fullName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return (
    <AppShell
      user={{ email: user.email ?? "", fullName }}
      wallets={(wallets as Wallet[]) ?? []}
      categories={(categories as Category[]) ?? []}
      dbIssues={dbIssues}
    >
      {children}
    </AppShell>
  );
}
