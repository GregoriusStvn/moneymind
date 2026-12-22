import type { Wallet, WalletType } from "@/types/database";
import { COLOR_SWATCHES } from "@/components/ui/icon-map";

export interface WalletQuickSuggestion {
  name: string;
  icon: string;
  color: string;
}

export interface BatchWalletRow {
  id: string;
  name: string;
  balance: number;
  icon: string;
  color: string;
}

export const QUICK_NAME_SUGGESTIONS: WalletQuickSuggestion[] = [
  { name: "Cash", icon: "banknote", color: "#B45309" },
  { name: "QRIS", icon: "qr-code", color: "#1D4ED8" },
  { name: "Bank", icon: "landmark", color: "#0F3D32" },
  { name: "E-Wallet", icon: "smartphone", color: "#0284C7" },
  { name: "Tabungan", icon: "piggy-bank", color: "#0D6E55" },
  { name: "Investasi", icon: "trending-up", color: "#EA580C" },
];

export function inferWalletType(name: string, icon: string): WalletType {
  const lower = name.toLowerCase();
  if (lower.includes("cash") || lower.includes("tunai") || icon === "banknote") {
    return "cash";
  }
  const isDanaEwallet =
    /\bdana\b/.test(lower) &&
    !/\bdana\s+(darurat|cadangan|pendidikan|liburan|pensiun|nikah|usaha|rumah|investasi|tabungan)\b/.test(
      lower
    );

  if (
    lower.includes("qris") ||
    lower.includes("gopay") ||
    lower.includes("ovo") ||
    isDanaEwallet ||
    lower.includes("shopee") ||
    lower.includes("ewallet") ||
    lower.includes("e-wallet") ||
    icon === "qr-code" ||
    icon === "smartphone"
  ) {
    return "qris";
  }
  if (
    lower.includes("bank") ||
    lower.includes("bca") ||
    lower.includes("bri") ||
    lower.includes("bni") ||
    lower.includes("mandiri") ||
    lower.includes("seabank") ||
    lower.includes("jago") ||
    lower.includes("bsi") ||
    lower.includes("cimb") ||
    icon === "landmark"
  ) {
    return "bank";
  }
  return "other";
}

export function makeBatchRow(index: number): BatchWalletRow {
  const color = COLOR_SWATCHES[index % COLOR_SWATCHES.length] ?? "#0F3D32";
  return {
    id: crypto.randomUUID(),
    name: "",
    balance: 0,
    icon: "wallet",
    color,
  };
}

export function summarizeActiveWallets(wallets: Wallet[]): {
  activeWallets: Wallet[];
  archivedWallets: Wallet[];
  totalBalance: number;
  topWallet: Wallet | null;
} {
  const activeWallets = wallets.filter((w) => !w.is_archived);
  const archivedWallets = wallets.filter((w) => w.is_archived);
  const totalBalance = activeWallets.reduce((acc, w) => acc + Number(w.balance), 0);
  const topWallet =
    activeWallets.length === 0
      ? null
      : activeWallets.reduce((best, current) =>
          Number(current.balance) > Number(best.balance) ? current : best
        );

  return { activeWallets, archivedWallets, totalBalance, topWallet };
}
