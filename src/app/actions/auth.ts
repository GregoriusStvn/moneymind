"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { formatDbError } from "@/lib/supabase/queries";

const loginSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(80),
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

const forgotSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid."),
});

export interface AuthActionState {
  error?: string;
  success?: string;
}

async function resolveSiteUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  const h = await headers();
  const origin = h.get("origin");
  if (origin && origin.startsWith("http")) {
    return origin.replace(/\/+$/, "");
  }
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "http";
  if (host) {
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        error:
          "Email kamu belum diverifikasi. Cek kotak masuk / folder spam email kamu terlebih dahulu.",
      };
    }
    return { error: "Email atau password salah. Silakan periksa kembali." };
  }

  const nextPath = formData.get("next");
  const safeNext =
    typeof nextPath === "string" && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/";

  revalidatePath("/", "layout");
  redirect(safeNext);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid." };
  }

  const supabase = await createClient();
  const siteUrl = await resolveSiteUrl();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is disabled in Supabase, session exists immediately
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    success:
      "Akun berhasil dibuat! Cek email kamu untuk konfirmasi pendaftaran, lalu masuk ke MoneyMind.",
  };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = forgotSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Email tidak valid." };
  }

  const supabase = await createClient();
  const siteUrl = await resolveSiteUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/settings`,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success:
      "Tautan atur ulang password sudah dikirim jika email tersebut terdaftar. Silakan cek kotak masuk kamu.",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function updateProfileAction(fullName: string) {
  const trimmed = fullName.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { error: "Nama lengkap harus antara 2 hingga 80 karakter." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({ id: user.id, full_name: trimmed }, { onConflict: "id" });

  if (profileError) {
    return { error: formatDbError(profileError, "Gagal menyimpan profil.") };
  }

  const { error: authError } = await supabase.auth.updateUser({
    data: { full_name: trimmed },
  });
  if (authError) {
    return { error: authError.message };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function updatePasswordAction(newPassword: string) {
  if (newPassword.length < 8) {
    return { error: "Password baru minimal 8 karakter." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi berakhir. Silakan login kembali." };

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };

  return { success: true };
}
