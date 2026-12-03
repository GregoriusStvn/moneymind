"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID target tabungan tidak valid.");

const goalSchema = z.object({
  name: z.string().trim().min(1, "Nama target wajib diisi.").max(80),
  targetAmount: z.number().int().positive("Target nominal harus lebih dari Rp 0."),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

const contributionSchema = z.object({
  goalId: z.string().uuid("ID target tabungan tidak valid."),
  amount: z.number().int().positive("Nominal setoran harus lebih dari Rp 0."),
  walletId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(200).nullable().optional(),
  contributedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function createSavingsGoalAction(input: z.infer<typeof goalSchema>) {
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data target tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    name: parsed.data.name,
    target_amount: parsed.data.targetAmount,
    deadline: parsed.data.deadline || null,
    color: parsed.data.color,
    icon: "piggy-bank",
  });

  if (error) return { error: formatDbError(error, "Gagal membuat target tabungan.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateSavingsGoalAction(
  id: string,
  input: z.infer<typeof goalSchema>
) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID target tabungan tidak valid." };
  }

  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data target tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data: existing, error: fetchError } = await supabase
    .from("savings_goals")
    .select("id, current_amount")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return { error: formatDbError(fetchError, "Gagal memeriksa target tabungan.") };
  }
  if (!existing) {
    return { error: "Target tabungan tidak ditemukan." };
  }

  const nextStatus =
    Number(existing.current_amount) >= parsed.data.targetAmount ? "completed" : "active";

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      name: parsed.data.name,
      target_amount: parsed.data.targetAmount,
      deadline: parsed.data.deadline || null,
      color: parsed.data.color,
      status: nextStatus,
    })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal memperbarui target tabungan.") };
  if (!data) return { error: "Target tabungan tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function addSavingsContributionAction(
  input: z.infer<typeof contributionSchema>
) {
  const parsed = contributionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data setoran tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.rpc("add_savings_contribution", {
    p_goal_id: parsed.data.goalId,
    p_amount: parsed.data.amount,
    p_wallet_id: parsed.data.walletId || null,
    p_note: parsed.data.note || null,
    p_contributed_at: parsed.data.contributedAt,
  });

  if (error) return { error: formatDbError(error, "Gagal mencatat setoran tabungan.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteSavingsGoalAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID target tabungan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal menghapus target tabungan.") };
  if (!data) return { error: "Target tabungan tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
