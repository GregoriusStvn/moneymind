"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID catatan hutang/piutang tidak valid.");

const debtSchema = z.object({
  type: z.enum(["debt", "receivable"]),
  personName: z.string().trim().min(1, "Nama pihak wajib diisi.").max(80),
  totalAmount: z.number().int().positive("Nominal harus lebih dari Rp 0."),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  note: z.string().trim().max(240).nullable().optional(),
});

const paymentSchema = z.object({
  debtId: z.string().uuid("ID catatan tidak valid."),
  amount: z.number().int().positive("Nominal pembayaran harus lebih dari Rp 0."),
  walletId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(200).nullable().optional(),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function createDebtAction(input: z.infer<typeof debtSchema>) {
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data hutang/piutang tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.from("debts").insert({
    user_id: user.id,
    type: parsed.data.type,
    person_name: parsed.data.personName,
    total_amount: parsed.data.totalAmount,
    remaining_amount: parsed.data.totalAmount,
    due_date: parsed.data.dueDate || null,
    note: parsed.data.note || null,
    status: "unpaid",
  });

  if (error) return { error: formatDbError(error, "Gagal menyimpan catatan hutang/piutang.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function recordDebtPaymentAction(input: z.infer<typeof paymentSchema>) {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data: debtRow, error: debtErr } = await supabase
    .from("debts")
    .select("id, remaining_amount")
    .eq("id", parsed.data.debtId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (debtErr) {
    return { error: formatDbError(debtErr, "Gagal memeriksa sisa tagihan.") };
  }
  if (!debtRow) {
    return { error: "Catatan hutang/piutang tidak ditemukan." };
  }
  if (parsed.data.amount > Number(debtRow.remaining_amount)) {
    return { error: "Nominal pembayaran melebihi sisa tagihan." };
  }

  const { error } = await supabase.rpc("record_debt_payment", {
    p_debt_id: parsed.data.debtId,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId || null,
    p_note: parsed.data.note || null,
    p_paid_at: parsed.data.paidAt,
  });

  if (error) return { error: formatDbError(error, "Gagal mencatat pembayaran.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteDebtAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID catatan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("debts")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal menghapus catatan.") };
  if (!data) return { error: "Catatan hutang/piutang tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
