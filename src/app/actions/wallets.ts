"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";
import { reportServerError } from "@/lib/logger";
import {
  batchWalletsSchema,
  createWalletSchema,
  updateWalletSchema,
  walletIdSchema,
  type CreateWalletInput,
  type UpdateWalletInput,
} from "@/lib/validation/wallets";

export async function createWalletAction(input: CreateWalletInput) {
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

  if (error) {
    reportServerError("createWalletAction", error, { userId: user.id });
    return { error: formatDbError(error, "Gagal menambahkan dompet.") };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function createMultipleWalletsAction(inputs: CreateWalletInput[]) {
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
  if (error) {
    reportServerError("createMultipleWalletsAction", error, {
      userId: user.id,
      walletCount: rows.length,
    });
    return { error: formatDbError(error, "Gagal menyimpan pembagian dompet.") };
  }

  revalidatePath("/", "layout");
  return { success: true, count: rows.length };
}

export async function updateWalletAction(id: string, input: UpdateWalletInput) {
  const parsedId = walletIdSchema.safeParse(id);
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

  if (error) {
    reportServerError("updateWalletAction", error, {
      userId: user.id,
      walletId: parsedId.data,
    });
    return { error: formatDbError(error, "Gagal memperbarui dompet.") };
  }
  if (!data) return { error: "Dompet tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function toggleArchiveWalletAction(id: string, isArchived: boolean) {
  const parsedId = walletIdSchema.safeParse(id);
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

  if (error) {
    reportServerError("toggleArchiveWalletAction", error, {
      userId: user.id,
      walletId: parsedId.data,
      isArchived,
    });
    return { error: formatDbError(error, "Gagal mengubah status arsip dompet.") };
  }
  if (!data) return { error: "Dompet tidak ditemukan." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteWalletAction(id: string) {
  const parsedId = walletIdSchema.safeParse(id);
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
    reportServerError("deleteWalletAction", error, {
      userId: user.id,
      walletId: parsedId.data,
    });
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
