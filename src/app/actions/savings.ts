"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";
import { reportServerError } from "@/lib/logger";
import {
  savingsContributionSchema,
  savingsGoalIdSchema,
  savingsGoalSchema,
  type SavingsContributionInput,
  type SavingsGoalInput,
} from "@/lib/validation/savings";

export async function createSavingsGoalAction(input: SavingsGoalInput) {
  const parsed = savingsGoalSchema.safeParse(input);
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

  if (error) {
    reportServerError("createSavingsGoalAction", error, { userId: user.id });
    return { error: formatDbError(error, "Gagal membuat target tabungan.") };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateSavingsGoalAction(id: string, input: SavingsGoalInput) {
  const parsedId = savingsGoalIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID target tabungan tidak valid." };
  }

  const parsed = savingsGoalSchema.safeParse(input);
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
    reportServerError("updateSavingsGoalAction.fetch", fetchError, {
      userId: user.id,
      goalId: parsedId.data,
    });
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

  if (error) {
    reportServerError("updateSavingsGoalAction", error, {
      userId: user.id,
      goalId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal memperbarui target tabungan.") };
  }
  if (!data) return { error: "Target tabungan tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function addSavingsContributionAction(input: SavingsContributionInput) {
  const parsed = savingsContributionSchema.safeParse(input);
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

  if (error) {
    reportServerError("addSavingsContributionAction", error, {
      userId: user.id,
      goalId: parsed.data.goalId,
    });
    return { error: formatDbError(error, "Gagal mencatat setoran tabungan.") };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteSavingsGoalAction(id: string) {
  const parsedId = savingsGoalIdSchema.safeParse(id);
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

  if (error) {
    reportServerError("deleteSavingsGoalAction", error, {
      userId: user.id,
      goalId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal menghapus target tabungan.") };
  }
  if (!data) return { error: "Target tabungan tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
