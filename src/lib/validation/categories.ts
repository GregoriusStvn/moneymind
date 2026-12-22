import { z } from "zod";

export const categoryIdSchema = z.string().uuid("ID kategori tidak valid.");

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi.").max(50),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().min(1).max(32),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna tidak valid."),
});

export type CategoryInput = z.infer<typeof categorySchema>;
