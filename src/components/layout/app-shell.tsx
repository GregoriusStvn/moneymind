"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  FileSpreadsheet,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  Tag,
  Target,
  Wallet as WalletIcon,
} from "lucide-react";
import type { Category, Wallet } from "@/types/database";
import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeQuickToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TransactionModal } from "@/components/transactions/transaction-modal";

interface AppShellProps {
  user: {
    email: string;
    fullName: string;
  };
  wallets: Wallet[];
  categories: Category[];
  children: React.ReactNode;
}

const PRIMARY_NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/wallets", label: "Dompet", icon: WalletIcon },
];

const SECONDARY_NAV = [
  { href: "/budgets", label: "Anggaran", icon: Target },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/debts", label: "Hutang & Piutang", icon: HandCoins },
  { href: "/reports", label: "Laporan & Export", icon: FileSpreadsheet },
  { href: "/categories", label: "Kategori", icon: Tag },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

export function AppShell({ user, wallets, categories, children }: AppShellProps) {
  const pathname = usePathname();
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const currentTitle =
    ALL_NAV.find((item) => isActive(item.href))?.label ?? "MoneyMind";

  const initials = user.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-background lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-surface">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/" aria-label="MoneyMind Dashboard">
            <BrandLogo />
          </Link>
          <ThemeQuickToggle className="min-h-[36px] min-w-[36px] h-9 w-9" />
        </div>

        <div className="px-4 pb-3">
          <Button
            type="button"
            onClick={() => setQuickTxOpen(true)}
            className="w-full justify-center"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Transaksi</span>
          </Button>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          <div className="space-y-1">
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-surface-subtle text-foreground"
                      : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn("h-[18px] w-[18px]", active ? "text-brand" : "text-muted-foreground")}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>

          <div>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Perencanaan & Data
            </p>
            <div className="space-y-1">
              {SECONDARY_NAV.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-surface-subtle text-foreground"
                        : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn("h-[18px] w-[18px]", active ? "text-brand" : "text-muted-foreground")}
                    />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* User Footer */}
        <div className="border-t border-border p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-subtle p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-xs font-semibold text-foreground">
                {initials || "MM"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{user.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                title="Keluar"
                aria-label="Keluar dari akun"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-expense"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" showWordmark={false} />
            <span className="text-base font-semibold tracking-tight text-foreground">
              {currentTitle}
            </span>
          </div>
          <ThemeQuickToggle className="min-h-[40px] min-w-[40px] h-10 w-10" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-safe pt-1.5 backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2">
          <Link
            href="/"
            aria-current={isActive("/") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium",
              isActive("/") ? "text-brand" : "text-muted-foreground"
            )}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href="/transactions"
            aria-current={isActive("/transactions") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium",
              isActive("/transactions") ? "text-brand" : "text-muted-foreground"
            )}
          >
            <ArrowLeftRight className="h-5 w-5" />
            <span>Transaksi</span>
          </Link>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickTxOpen(true)}
              aria-label="Catat transaksi baru"
              className="flex h-12 w-12 -mt-4 cursor-pointer items-center justify-center rounded-2xl bg-brand text-brand-foreground shadow-md transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>

          <Link
            href="/wallets"
            aria-current={isActive("/wallets") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium",
              isActive("/wallets") ? "text-brand" : "text-muted-foreground"
            )}
          >
            <WalletIcon className="h-5 w-5" />
            <span>Dompet</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreMenuOpen(true)}
            className={cn(
              "flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium",
              SECONDARY_NAV.some((n) => isActive(n.href))
                ? "text-brand"
                : "text-muted-foreground"
            )}
          >
            <Menu className="h-5 w-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Menu Lainnya" Sheet */}
      <Modal
        open={moreMenuOpen}
        onClose={() => setMoreMenuOpen(false)}
        title="Menu Lainnya"
        description={`${user.fullName} · ${user.email}`}
      >
        <div className="grid grid-cols-2 gap-2.5">
          {SECONDARY_NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMoreMenuOpen(false)}
                className={cn(
                  "flex min-h-[56px] items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors",
                  active
                    ? "border-brand bg-brand-subtle text-brand"
                    : "border-border bg-surface-subtle text-foreground hover:bg-surface-hover"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>

        <form action={signOutAction} className="mt-4 border-t border-border pt-4">
          <Button type="submit" variant="outline" className="w-full text-expense">
            <LogOut className="h-4 w-4" />
            <span>Keluar dari Akun</span>
          </Button>
        </form>
      </Modal>

      {/* Global Quick Transaction Modal */}
      <TransactionModal
        open={quickTxOpen}
        onClose={() => setQuickTxOpen(false)}
        wallets={wallets}
        categories={categories}
      />
    </div>
  );
}
