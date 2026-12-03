import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const dbIssues: DbQueryIssue[] = [];
  if (profileError) {
    dbIssues.push({ source: "Profil", message: profileError.message });
  }

  const initialFullName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
    user.email?.split("@")[0] ||
    "";

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <SettingsClient email={user.email ?? ""} initialFullName={initialFullName} />
    </div>
  );
}
