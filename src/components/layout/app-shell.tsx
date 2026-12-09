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
  Moon,
  PiggyBank,
  Plus,
  Settings,
  Sun,
  Tag,
  Target,
  Wallet as WalletIcon,
} from "lucide-react";
import type { Category, Wallet } from "@/types/database";
import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { DbErrorBanner, type DbQueryIssue } from "@/components/ui/db-error-banner";
import { TransactionModal } from "@/components/transactions/transaction-modal";

interface AppShellProps {
  user: {
    email: string;
    fullName: string;
  };
  wallets: Wallet[];
  categories: Category[];
  dbIssues?: DbQueryIssue[];
  children: React.ReactNode;
}

const DESKTOP_NAV = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/wallets", label: "Dompet", icon: WalletIcon },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/budgets", label: "Anggaran", icon: Target },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/debts", label: "Hutang", icon: HandCoins },
  { href: "/reports", label: "Laporan", icon: FileSpreadsheet },
  { href: "/categories", label: "Kategori", icon: Tag },
];

const SECONDARY_NAV = [
  { href: "/budgets", label: "Anggaran", icon: Target },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/debts", label: "Hutang & Piutang", icon: HandCoins },
  { href: "/reports", label: "Laporan & Export", icon: FileSpreadsheet },
  { href: "/categories", label: "Kategori", icon: Tag },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

function HeaderThemeButton({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      title={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      className={cn(
        "inline-flex items-center justify-center border border-border bg-surface-subtle text-muted-foreground transition-colors duration-150 hover:bg-surface-hover hover:text-foreground",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

export function AppShell({ user, wallets, categories, dbIssues = [], children }: AppShellProps) {
  const pathname = usePathname();
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const currentTitle =
    DESKTOP_NAV.find((item) => isActive(item.href))?.label ??
    SECONDARY_NAV.find((item) => isActive(item.href))?.label ??
    "MoneyMind";

  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isHome = pathname === "/";

  return (
    <div className="mm-workspace min-h-dvh flex flex-col bg-background text-foreground overflow-x-hidden">
      {/* Desktop Floating Pill Header (lg+) */}
      <header className="hidden lg:block shrink-0">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 pt-3.5">
          <div className="flex min-h-[60px] items-center justify-between gap-3 rounded-[18px] border border-border bg-surface px-4 xl:px-5">
            <Link
              href="/"
              aria-label="MoneyMind Ringkasan"
              className="shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
            >
              <BrandLogo size="sm" />
            </Link>

            <nav
              aria-label="Navigasi utama"
              className="flex items-center gap-0.5 rounded-xl border border-border/70 bg-background p-1 overflow-x-auto"
            >
              {DESKTOP_NAV.map(({ href, label }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center rounded-[9px] px-3 text-[12.5px] transition-colors duration-150",
                      active
                        ? "border border-border bg-surface font-semibold text-brand shadow-2xs"
                        : "border border-transparent font-medium text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <HeaderThemeButton className="h-9 w-9 rounded-[10px]" />

              <button
                type="button"
                onClick={() => setQuickTxOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[11px] bg-brand hover:bg-brand-hover px-3.5 text-[12.5px] font-semibold text-brand-foreground transition-colors duration-150"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Catat Transaksi</span>
              </button>

              <Link
                href="/settings"
                aria-label={`Pengaturan akun (${user.fullName})`}
                title={`${user.fullName} (${user.email})`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#A7F3D0]/70 bg-[#D1FAE5] text-xs font-bold text-[#0F3D32] transition-opacity duration-150 hover:opacity-90 dark:border-[#236354] dark:bg-[#134B3D] dark:text-[#A7F3D0]"
              >
                {initials || "MM"}
              </Link>

              <form action={signOutAction}>
                <button
                  type="submit"
                  title="Keluar"
                  aria-label="Keluar dari akun"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface-subtle text-muted-foreground transition-colors duration-150 hover:bg-expense-bg hover:text-expense"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Nordic Pocket Sticky Header (< lg) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            aria-label="MoneyMind Ringkasan"
            className="inline-flex shrink-0 items-center rounded-lg"
          >
            <BrandLogo size="sm" showWordmark={isHome} />
          </Link>
          {!isHome && (
            <span className="truncate text-[15px] font-bold tracking-tight text-foreground">
              {currentTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <HeaderThemeButton className="h-10 w-10 rounded-xl bg-surface text-foreground" />
          <Link
            href="/settings"
            aria-label={`Pengaturan akun (${user.fullName})`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#A7F3D0]/70 bg-[#D1FAE5] text-xs font-bold text-[#0F3D32] dark:border-[#236354] dark:bg-[#134B3D] dark:text-[#A7F3D0]"
          >
            {initials || "MM"}
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={cn(
          "mx-auto w-full flex-1",
          isHome
            ? "max-w-[1440px] px-4 pb-24 pt-3.5 sm:px-6 lg:pb-6 lg:pt-4"
            : "max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6"
        )}
      >
        <DbErrorBanner issues={dbIssues} className="mb-4" />
        {children}
      </main>

      {/* Mobile Bottom Navigation Dock (< lg) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-safe pt-1.5 backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2">
          <Link
            href="/"
            aria-current={isActive("/") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]",
              isActive("/") ? "font-bold text-brand" : "font-medium text-muted-foreground"
            )}
          >
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>

          <Link
            href="/transactions"
            aria-current={isActive("/transactions") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]",
              isActive("/transactions")
                ? "font-bold text-brand"
                : "font-medium text-muted-foreground"
            )}
          >
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
            <span>Mutasi</span>
          </Link>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickTxOpen(true)}
              aria-label="Catat transaksi baru"
              className="flex h-11 w-11 -mt-1.5 cursor-pointer items-center justify-center rounded-[14px] bg-[#0F3D32] hover:bg-[#0A2E25] text-white shadow-sm transition-transform active:scale-95 dark:bg-[#34D399] dark:hover:bg-[#22C58E] dark:text-[#05221A]"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <Link
            href="/wallets"
            aria-current={isActive("/wallets") ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]",
              isActive("/wallets")
                ? "font-bold text-brand"
                : "font-medium text-muted-foreground"
            )}
          >
            <WalletIcon className="h-5 w-5" aria-hidden="true" />
            <span>Dompet</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreMenuOpen(true)}
            className={cn(
              "flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]",
              SECONDARY_NAV.some((n) => isActive(n.href))
                ? "font-bold text-brand"
                : "font-medium text-muted-foreground"
            )}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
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
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>

        <form action={signOutAction} className="mt-4 border-t border-border pt-4">
          <Button type="submit" variant="outline" className="w-full text-expense">
            <LogOut className="h-4 w-4" aria-hidden="true" />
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
