"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";
import { reportServerError } from "@/lib/logger";
import { budgetIdSchema, budgetSchema, type BudgetInput } from "@/lib/validation/budgets";

export async function upsertBudgetAction(input: BudgetInput) {
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data anggaran tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data: category, error: catError } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsed.data.categoryId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (catError) {
    reportServerError("upsertBudgetAction.validateCategory", catError, {
      userId: user.id,
      categoryId: parsed.data.categoryId,
    });
    return { error: formatDbError(catError, "Gagal memvalidasi kategori.") };
  }
  if (!category || category.type !== "expense") {
    return { error: "Kategori tidak ditemukan atau bukan kategori pengeluaran." };
  }

  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: user.id,
      category_id: parsed.data.categoryId,
      amount_limit: parsed.data.amountLimit,
      month: parsed.data.month,
      year: parsed.data.year,
    },
    { onConflict: "user_id,category_id,month,year" }
  );

  if (error) {
    reportServerError("upsertBudgetAction", error, {
      userId: user.id,
      categoryId: parsed.data.categoryId,
    });
    return { error: formatDbError(error, "Gagal menyimpan anggaran.") };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteBudgetAction(id: string) {
  const parsedId = budgetIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID anggaran tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    reportServerError("deleteBudgetAction", error, {
      userId: user.id,
      budgetId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal menghapus anggaran.") };
  }
  if (!data) return { error: "Anggaran tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
