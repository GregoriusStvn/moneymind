"use client";

import React, { useActionState, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { loginAction, type AuthActionState } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeQuickToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const initialState: AuthActionState = {};

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/";
  const callbackError = searchParams.get("error");
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  const errorMessage =
    state.error ??
    (callbackError === "auth_callback_failed"
      ? "Tautan verifikasi atau pemulihan tidak valid atau sudah kedaluwarsa. Silakan coba lagi."
      : undefined);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-expense-border bg-expense-bg px-3.5 py-2.5 text-sm text-expense"
        >
          {errorMessage}
        </div>
      )}

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          spellCheck={false}
          enterKeyHint="next"
          required
          placeholder="nama@email.com"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <Label htmlFor="password" className="mb-0">
            Password
          </Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-brand hover:underline"
          >
            Lupa password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            minLength={6}
            placeholder="Masukkan password kamu"
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex min-w-[44px] cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <Button type="submit" size="lg" loading={pending} className="w-full">
        Masuk ke MoneyMind
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <BrandLogo />
        <ThemeQuickToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[400px]">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Masuk ke akun kamu
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Semua dompet dan riwayat transaksimu tersinkronisasi aman di cloud.
              </p>
            </div>

            <Suspense fallback={<div className="h-52 animate-pulse rounded-xl bg-surface-subtle" />}>
              <LoginForm />
            </Suspense>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Belum punya akun?{" "}
              <Link href="/register" className="font-medium text-brand hover:underline">
                Daftar gratis
              </Link>
            </p>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Data terlindungi isolasi akun (Row Level Security)</span>
          </div>
        </div>
      </main>
    </div>
  );
}
