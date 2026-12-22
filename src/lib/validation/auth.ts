import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(80),
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid."),
});

export function sanitizeRedirectPath(rawPath: unknown): string {
  return typeof rawPath === "string" && rawPath.startsWith("/") && !rawPath.startsWith("//")
    ? rawPath
    : "/";
}
