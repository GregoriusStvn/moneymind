import { z } from "zod";

export const debtIdSchema = z.string().uuid("ID catatan hutang/piutang tidak valid.");

export const debtSchema = z.object({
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

export const debtPaymentSchema = z.object({
  debtId: z.string().uuid("ID catatan tidak valid."),
  amount: z.number().int().positive("Nominal pembayaran harus lebih dari Rp 0."),
  walletId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(200).nullable().optional(),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type DebtInput = z.infer<typeof debtSchema>;
export type DebtPaymentInput = z.infer<typeof debtPaymentSchema>;
