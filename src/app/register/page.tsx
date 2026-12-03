"use client";

import React, { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { registerAction, type AuthActionState } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeQuickToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const initialState: AuthActionState = {};

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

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
                Buat akun MoneyMind
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Buat akun gratis, lalu bagi uangmu ke dompet Cash, QRIS, atau Bank sesuai kebutuhan.
              </p>
            </div>

            {state.success ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-income-border bg-income-bg p-4 text-sm text-income">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>{state.success}</p>
                </div>
                <Link href="/login" className="block">
                  <Button size="lg" className="w-full">
                    Kembali ke Halaman Masuk
                  </Button>
                </Link>
              </div>
            ) : (
              <form action={formAction} className="space-y-4">
                {state.error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-expense-border bg-expense-bg px-3.5 py-2.5 text-sm text-expense"
                  >
                    {state.error}
                  </div>
                )}

                <div>
                  <Label htmlFor="fullName">Nama Lengkap</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Contoh: Gregorius"
                  />
                </div>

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
                  <Label htmlFor="password">Password</Label>
                  <p id="password-hint" className="mb-1.5 text-xs text-muted-foreground">
                    Minimal 8 karakter agar akun keuanganmu tetap aman.
                  </p>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      aria-describedby="password-hint"
                      enterKeyHint="done"
                      required
                      minLength={8}
                      placeholder="Buat password baru"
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
                  Buat Akun
                </Button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Sudah punya akun?{" "}
              <Link href="/login" className="font-medium text-brand hover:underline">
                Masuk di sini
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
