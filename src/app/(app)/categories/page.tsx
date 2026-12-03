import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";
import { CategoriesManager } from "@/components/categories/categories-manager";

export const metadata: Metadata = {
  title: "Kategori",
};

export default async function CategoriesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", user!.id)
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  return <CategoriesManager categories={(categories as Category[]) ?? []} />;
}
