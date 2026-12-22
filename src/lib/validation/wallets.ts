import { z } from "zod";

export const walletIdSchema = z.string().uuid("ID dompet tidak valid.");

export const createWalletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(["cash", "bank", "qris", "other"]),
  balance: z
    .number()
    .int("Saldo harus berupa angka bulat.")
    .min(0, "Saldo awal dompet tidak boleh negatif."),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

export const updateWalletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(["cash", "bank", "qris", "other"]),
  balance: z.number().int("Saldo harus berupa angka bulat.").finite(),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

export const batchWalletsSchema = z
  .array(createWalletSchema)
  .min(1, "Tambahkan minimal 1 dompet.")
  .max(20, "Maksimal 20 dompet dalam sekali simpan.");

export type CreateWalletInput = z.infer<typeof createWalletSchema>;
export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;
