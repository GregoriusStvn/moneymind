"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";
import { reportServerError } from "@/lib/logger";
import {
  categoryIdSchema,
  categorySchema,
  type CategoryInput,
} from "@/lib/validation/categories";

export async function createCategoryAction(input: CategoryInput) {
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

  if (error) {
    reportServerError("createCategoryAction", error, { userId: user.id });
    return { error: formatDbError(error, "Gagal membuat kategori.") };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateCategoryAction(id: string, input: CategoryInput) {
  const parsedId = categoryIdSchema.safeParse(id);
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
    reportServerError("updateCategoryAction.fetch", fetchError, {
      userId: user.id,
      categoryId: parsedId.data,
    });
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
      reportServerError("updateCategoryAction.checkRelations", txErr ?? budErr, {
        userId: user.id,
        categoryId: parsedId.data,
      });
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

  if (error) {
    reportServerError("updateCategoryAction", error, {
      userId: user.id,
      categoryId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal memperbarui kategori.") };
  }
  if (!data) return { error: "Kategori tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteCategoryAction(id: string) {
  const parsedId = categoryIdSchema.safeParse(id);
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

  if (error) {
    reportServerError("deleteCategoryAction", error, {
      userId: user.id,
      categoryId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal menghapus kategori.") };
  }
  if (!data) return { error: "Kategori tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
