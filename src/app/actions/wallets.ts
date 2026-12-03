"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const walletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(["cash", "bank", "qris", "other"]),
  balance: z.number().int("Saldo harus berupa angka bulat."),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

const batchWalletsSchema = z
  .array(walletSchema)
  .min(1, "Tambahkan minimal 1 dompet.")
  .max(20, "Maksimal 20 dompet dalam sekali simpan.");

export async function createWalletAction(input: z.infer<typeof walletSchema>) {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.from("wallets").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function createMultipleWalletsAction(
  inputs: z.infer<typeof walletSchema>[]
) {
  const parsed = batchWalletsSchema.safeParse(inputs);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data pembagian dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const rows = parsed.data.map((w) => ({
    user_id: user.id,
    ...w,
  }));

  const { error } = await supabase.from("wallets").insert(rows);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: true, count: rows.length };
}

export async function updateWalletAction(
  id: string,
  input: z.infer<typeof walletSchema>
) {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase
    .from("wallets")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function toggleArchiveWalletAction(id: string, isArchived: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase
    .from("wallets")
    .update({ is_archived: isArchived })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteWalletAction(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase
    .from("wallets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Dompet ini sudah memiliki riwayat transaksi. Gunakan fitur Arsipkan agar riwayat transaksi tetap aman.",
      };
    }
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true };
}
