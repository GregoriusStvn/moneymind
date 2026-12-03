"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID kategori tidak valid.");

const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi.").max(50),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

export async function createCategoryAction(input: z.infer<typeof categorySchema>) {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    ...parsed.data,
    is_default: false,
  });

  if (error) return { error: formatDbError(error, "Gagal membuat kategori.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateCategoryAction(
  id: string,
  input: z.infer<typeof categorySchema>
) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID kategori tidak valid." };
  }

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data: existing, error: fetchError } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return { error: formatDbError(fetchError, "Gagal memeriksa kategori.") };
  }
  if (!existing) {
    return { error: "Kategori tidak ditemukan." };
  }

  if (existing.type !== parsed.data.type) {
    const [{ data: usedInTx, error: txErr }, { data: usedInBudgets, error: budErr }] =
      await Promise.all([
        supabase
          .from("transactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("category_id", parsedId.data)
          .limit(1),
        supabase
          .from("budgets")
          .select("id")
          .eq("user_id", user.id)
          .eq("category_id", parsedId.data)
          .limit(1),
      ]);

    if (txErr || budErr) {
      return {
        error: formatDbError(txErr ?? budErr, "Gagal memeriksa relasi kategori."),
      };
    }

    if ((usedInTx?.length ?? 0) > 0 || (usedInBudgets?.length ?? 0) > 0) {
      return {
        error:
          "Tipe kategori tidak dapat diubah karena sudah dipakai pada transaksi atau anggaran.",
      };
    }
  }

  const { data, error } = await supabase
    .from("categories")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal memperbarui kategori.") };
  if (!data) return { error: "Kategori tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteCategoryAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID kategori tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal menghapus kategori.") };
  if (!data) return { error: "Kategori tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
