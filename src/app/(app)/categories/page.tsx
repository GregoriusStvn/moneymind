import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { CategoriesManager } from "@/components/categories/categories-manager";

export const metadata: Metadata = {
  title: "Kategori",
};

export default async function CategoriesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", user.id)
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  const dbIssues: DbQueryIssue[] = [];
  if (categoriesError) {
    dbIssues.push({ source: "Kategori", message: categoriesError.message });
  }

  return (
    <div className="space-y-4">
      <DbErrorBanner issues={dbIssues} />
      <CategoriesManager categories={(categories as Category[]) ?? []} />
    </div>
  );
}
