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
  { href: "/debts", label: "Hutang & Piutang", icon: HandCoins },
  { href: "/reports", label: "Laporan", icon: FileSpreadsheet },
  { href: "/categories", label: "Kategori", icon: Tag },
  { href: "/settings", label: "Pengaturan", icon: Settings },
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
        "inline-flex items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] transition-colors duration-150 hover:bg-white/15 hover:text-white",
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
    DESKTOP_NAV.find((item) => isActive(item.href))?.label ?? "MoneyMind";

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
      {/* Desktop Obsidian Top Header Band (lg+) */}
      <header className="relative hidden lg:block shrink-0 bg-[#07090D] dark:bg-[#050608] text-white border-b border-white/10 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[44%] bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.22),rgba(37,99,235,0.12)_45%,transparent_75%)]"
        />
        <div className="relative z-10 mx-auto max-w-[1440px] px-6 pt-2.5 pb-2.5">
          {/* Top Bar Row */}
          <div className="flex items-center justify-between gap-4 min-h-[36px]">
            <Link
              href="/"
              aria-label="MoneyMind Ringkasan"
              className="rounded-lg focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <BrandLogo size="sm" className="[&_span]:text-white" />
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuickTxOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 text-[12px] font-medium text-white transition-colors duration-150"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Catat Transaksi</span>
              </button>

              <HeaderThemeButton className="h-8 w-8" />

              <Link
                href="/settings"
                aria-label={`Pengaturan akun (${user.fullName})`}
                title={`${user.fullName} (${user.email})`}
                className="inline-flex h-8 items-center gap-2 rounded-full border border-white/15 bg-[#0E131D] pl-1 pr-3 text-[12px] font-medium text-white transition-colors duration-150 hover:bg-white/15"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[10.5px] font-semibold text-white">
                  {initials || "MM"}
                </span>
                <span className="max-w-[130px] truncate hidden xl:inline">
                  {user.fullName}
                </span>
              </Link>

              <form action={signOutAction}>
                <button
                  type="submit"
                  title="Keluar"
                  aria-label="Keluar dari akun"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] transition-colors duration-150 hover:bg-white/15 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>

          {/* Horizontal Pill Nav Rail */}
          <nav aria-label="Navigasi utama" className="mt-2 flex flex-wrap items-center gap-1">
            {DESKTOP_NAV.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-7 items-center rounded-full px-3 text-[12px] font-medium transition-colors duration-150",
                    active
                      ? "bg-white text-[#09090B]"
                      : "text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Obsidian Top Bar (< lg) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#07090D] dark:bg-[#050608] px-4 py-2 text-white lg:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            aria-label="MoneyMind Ringkasan"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg"
          >
            <BrandLogo size="sm" showWordmark={false} />
          </Link>
          <span className="truncate text-[15px] font-medium tracking-tight text-white">
            {currentTitle}
          </span>
        </div>
        <HeaderThemeButton className="min-h-[44px] min-w-[44px] h-11 w-11" />
      </header>

      {/* Main Content Area */}
      <main
        className={cn(
          "mx-auto w-full flex-1",
          isHome
            ? "max-w-[1440px] px-4 pb-24 pt-4 sm:px-6 lg:pb-4 lg:pt-3.5"
            : "max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7"
        )}
      >
        <DbErrorBanner issues={dbIssues} className="mb-4" />
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (< lg) */}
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
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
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
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
            <span>Transaksi</span>
          </Link>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickTxOpen(true)}
              aria-label="Catat transaksi baru"
              className="flex h-12 w-12 -mt-4 cursor-pointer items-center justify-center rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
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
            <WalletIcon className="h-5 w-5" aria-hidden="true" />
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
