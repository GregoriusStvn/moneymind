"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID anggaran tidak valid.");

const budgetSchema = z.object({
  categoryId: z.string().uuid("Pilih kategori pengeluaran."),
  amountLimit: z.number().int().positive("Limit anggaran harus lebih dari Rp 0."),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
});

export async function upsertBudgetAction(input: z.infer<typeof budgetSchema>) {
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

  if (error) return { error: formatDbError(error, "Gagal menyimpan anggaran.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteBudgetAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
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

  if (error) return { error: formatDbError(error, "Gagal menghapus anggaran.") };
  if (!data) return { error: "Anggaran tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
