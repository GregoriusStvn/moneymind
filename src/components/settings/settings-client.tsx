"use client";

import React, { useState } from "react";
import { Eye, EyeOff, LogOut, Palette, Shield, User } from "lucide-react";
import { toast } from "sonner";
import {
  signOutAction,
  updatePasswordAction,
  updateProfileAction,
} from "@/app/actions/auth";
import { ThemeTriStateSelector } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

interface SettingsClientProps {
  email: string;
  initialFullName: string;
}

export function SettingsClient({ email, initialFullName }: SettingsClientProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfileAction(fullName);
    setSavingProfile(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Profil berhasil diperbarui.");
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    const res = await updatePasswordAction(newPassword);
    setSavingPassword(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setNewPassword("");
    toast.success("Password berhasil diperbarui.");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Pengaturan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola tampilan tema, informasi profil, dan keamanan akun MoneyMind kamu.
        </p>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle text-brand">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Tema Tampilan</CardTitle>
              <CardDescription>
                Pilih mode Terang, Gelap, atau ikuti pengaturan otomatis perangkat kamu.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ThemeTriStateSelector />
        </CardContent>
      </Card>

      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle text-brand">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Profil Akun</CardTitle>
              <CardDescription>Email terdaftar: {email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <Label htmlFor="settings-name">Nama Lengkap</Label>
              <Input
                id="settings-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                Simpan Profil
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-subtle text-brand">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Keamanan Password</CardTitle>
              <CardDescription>Ubah password akun MoneyMind secara berkala.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div>
              <Label htmlFor="settings-password">Password Baru</Label>
              <div className="relative">
                <Input
                  id="settings-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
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
            <div className="flex justify-end">
              <Button type="submit" variant="outline" loading={savingPassword}>
                Perbarui Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sign out */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-sm font-semibold text-foreground">Keluar dari Perangkat Ini</p>
            <p className="text-xs text-muted-foreground">
              Semua riwayat transaksi tetap tersimpan aman di cloud saat kamu login kembali.
            </p>
          </div>
          <form action={signOutAction}>
            <Button type="submit" variant="outline" className="text-expense">
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
