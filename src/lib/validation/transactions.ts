import { z } from "zod";

export const transactionIdSchema = z.string().uuid("ID transaksi tidak valid.");

export const transactionSchema = z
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
