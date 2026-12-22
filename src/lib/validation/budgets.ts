import { z } from "zod";

export const budgetIdSchema = z.string().uuid("ID anggaran tidak valid.");

export const budgetSchema = z.object({
  categoryId: z.string().uuid("Pilih kategori pengeluaran."),
  amountLimit: z.number().int().positive("Limit anggaran harus lebih dari Rp 0."),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
