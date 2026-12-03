"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const uuidSchema = z.string().uuid("ID dompet tidak valid.");

const createWalletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(["cash", "bank", "qris", "other"]),
  balance: z
    .number()
    .int("Saldo harus berupa angka bulat.")
    .min(0, "Saldo awal dompet tidak boleh negatif."),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

const updateWalletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(["cash", "bank", "qris", "other"]),
  balance: z.number().int("Saldo harus berupa angka bulat.").finite(),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

const batchWalletsSchema = z
  .array(createWalletSchema)
  .min(1, "Tambahkan minimal 1 dompet.")
  .max(20, "Maksimal 20 dompet dalam sekali simpan.");

export async function createWalletAction(input: z.infer<typeof createWalletSchema>) {
  const parsed = createWalletSchema.safeParse(input);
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

  if (error) return { error: formatDbError(error, "Gagal menambahkan dompet.") };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function createMultipleWalletsAction(
  inputs: z.infer<typeof createWalletSchema>[]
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
  if (error) return { error: formatDbError(error, "Gagal menyimpan pembagian dompet.") };

  revalidatePath("/", "layout");
  return { success: true, count: rows.length };
}

export async function updateWalletAction(
  id: string,
  input: z.infer<typeof updateWalletSchema>
) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID dompet tidak valid." };
  }

  const parsed = updateWalletSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("wallets")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal memperbarui dompet.") };
  if (!data) return { error: "Dompet tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function toggleArchiveWalletAction(id: string, isArchived: boolean) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("wallets")
    .update({ is_archived: isArchived })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return { error: formatDbError(error, "Gagal mengubah status arsip dompet.") };
  if (!data) return { error: "Dompet tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteWalletAction(id: string) {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "ID dompet tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { data, error } = await supabase
    .from("wallets")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Dompet ini sudah memiliki riwayat transaksi. Gunakan fitur Arsipkan agar riwayat transaksi tetap aman.",
      };
    }
    return { error: formatDbError(error, "Gagal menghapus dompet.") };
  }
  if (!data) return { error: "Dompet tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}
