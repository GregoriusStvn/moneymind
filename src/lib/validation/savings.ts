import { z } from "zod";

export const savingsGoalIdSchema = z.string().uuid("ID target tabungan tidak valid.");

export const savingsGoalSchema = z.object({
  name: z.string().trim().min(1, "Nama target wajib diisi.").max(80),
  targetAmount: z.number().int().positive("Target nominal harus lebih dari Rp 0."),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export const savingsContributionSchema = z.object({
  goalId: z.string().uuid("ID target tabungan tidak valid."),
  amount: z.number().int().positive("Nominal setoran harus lebih dari Rp 0."),
  walletId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(200).nullable().optional(),
  contributedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type SavingsContributionInput = z.infer<typeof savingsContributionSchema>;
