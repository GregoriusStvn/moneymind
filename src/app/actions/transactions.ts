"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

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

  const { error } = await supabase.rpc("create_transaction", {
    p_type: parsed.data.type,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId,
    p_to_wallet_id: parsed.data.type === "transfer" ? parsed.data.toWalletId : null,
    p_category_id: parsed.data.type === "transfer" ? null : (parsed.data.categoryId ?? null),
    p_note: parsed.data.note ?? null,
    p_transaction_date: parsed.data.transactionDate,
  });

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateTransactionAction(id: string, input: TransactionInput) {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.rpc("update_transaction", {
    p_id: id,
    p_type: parsed.data.type,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId,
    p_to_wallet_id: parsed.data.type === "transfer" ? parsed.data.toWalletId : null,
    p_category_id: parsed.data.type === "transfer" ? null : (parsed.data.categoryId ?? null),
    p_note: parsed.data.note ?? null,
    p_transaction_date: parsed.data.transactionDate,
  });

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteTransactionAction(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.rpc("delete_transaction", { p_id: id });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: true };
}
