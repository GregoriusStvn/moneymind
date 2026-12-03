"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { forgotPasswordAction, type AuthActionState } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeQuickToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const initialState: AuthActionState = {};

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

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
                Atur ulang password
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Masukkan email akunmu dan kami akan mengirimkan tautan pemulihan.
              </p>
            </div>

            {state.success ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-income-border bg-income-bg p-4 text-sm text-income">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>{state.success}</p>
                </div>
                <Link href="/login" className="block">
                  <Button variant="outline" size="lg" className="w-full">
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
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="done"
                    required
                    placeholder="nama@email.com"
                  />
                </div>

                <Button type="submit" size="lg" loading={pending} className="w-full">
                  Kirim Tautan Pemulihan
                </Button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali masuk
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
