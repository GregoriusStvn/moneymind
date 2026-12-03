"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID transaksi tidak valid.");

const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: z.number().int().positive("Nominal harus lebih dari Rp 0."),
    walletId: z.string().uuid("Pilih dompet yang valid."),
    toWalletId: z.string().uuid().nullable().optional(),
    categoryId: z.string().uuid().nullable().optional(),
    note: z.string().trim().max(240).nullable().optional(),
    transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  })
  .refine(
    (data) =>
      data.type !== "transfer" ||
      (Boolean(data.toWalletId) && data.toWalletId !== data.walletId),
    {
      message: "Dompet tujuan transfer harus berbeda dari dompet asal.",
      path: ["toWalletId"],
    }
  );

export type TransactionInput = z.infer<typeof transactionSchema>;

async function validateCategoryOwnership(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  type: TransactionInput["type"],
  categoryId: string | null | undefined
): Promise<string | null> {
  if (type === "transfer" || !categoryId) return null;

  const { data: cat, error } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) return formatDbError(error, "Gagal memvalidasi kategori.");
  if (!cat) return "Kategori tidak ditemukan.";
  if (cat.type !== type) {
    return `Kategori yang dipilih bukan kategori ${type === "income" ? "pemasukan" : "pengeluaran"}.`;
  }
  return null;
}

export async function createTransactionAction(input: TransactionInput) {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const catError = await validateCategoryOwnership(
    supabase,
    user.id,
    parsed.data.type,
    parsed.data.categoryId
  );
  if (catError) return { error: catError };

  const { error } = await supabase.rpc("create_transaction", {
    p_type: parsed.data.type,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId,
    p_to_wallet_id: parsed.data.type === "transfer" ? parsed.data.toWalletId : null,
    p_category_id: parsed.data.type === "transfer" ? null : (parsed.data.categoryId ?? null),
    p_note: parsed.data.note ?? null,
    p_transaction_date: parsed.data.transactionDate,
  });

  if (error) return { error: formatDbError(error, "Gagal mencatat transaksi.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateTransactionAction(id: string, input: TransactionInput) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID transaksi tidak valid." };
  }

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const catError = await validateCategoryOwnership(
    supabase,
    user.id,
    parsed.data.type,
    parsed.data.categoryId
  );
  if (catError) return { error: catError };

  const { error } = await supabase.rpc("update_transaction", {
    p_id: parsedId.data,
    p_type: parsed.data.type,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId,
    p_to_wallet_id: parsed.data.type === "transfer" ? parsed.data.toWalletId : null,
    p_category_id: parsed.data.type === "transfer" ? null : (parsed.data.categoryId ?? null),
    p_note: parsed.data.note ?? null,
    p_transaction_date: parsed.data.transactionDate,
  });

  if (error) return { error: formatDbError(error, "Gagal memperbarui transaksi.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteTransactionAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID transaksi tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.rpc("delete_transaction", { p_id: parsedId.data });
  if (error) return { error: formatDbError(error, "Gagal menghapus transaksi.") };

  revalidatePath("/", "layout");
  return { success: true };
}
