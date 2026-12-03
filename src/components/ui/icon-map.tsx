import * as React from "react";
import {
  Banknote,
  Briefcase,
  Car,
  CreditCard,
  Ellipsis,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  PlusCircle,
  QrCode,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  wallet: Wallet,
  banknote: Banknote,
  landmark: Landmark,
  "qr-code": QrCode,
  "credit-card": CreditCard,
  smartphone: Smartphone,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  film: Film,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  ellipsis: Ellipsis,
  briefcase: Briefcase,
  laptop: Laptop,
  gift: Gift,
  "trending-up": TrendingUp,
  "plus-circle": PlusCircle,
  "piggy-bank": PiggyBank,
  home: Home,
  tag: Tag,
};

export const WALLET_ICONS = [
  { key: "wallet", label: "Dompet" },
  { key: "banknote", label: "Tunai" },
  { key: "qr-code", label: "QRIS" },
  { key: "landmark", label: "Bank" },
  { key: "smartphone", label: "E-Wallet" },
  { key: "credit-card", label: "Kartu" },
  { key: "piggy-bank", label: "Tabungan" },
  { key: "trending-up", label: "Investasi" },
  { key: "briefcase", label: "Usaha" },
  { key: "home", label: "Rumah" },
  { key: "gift", label: "Dana Khusus" },
  { key: "tag", label: "Lainnya" },
];

export const CATEGORY_ICONS = [
  { key: "utensils", label: "Makan" },
  { key: "car", label: "Transport" },
  { key: "shopping-bag", label: "Belanja" },
  { key: "receipt", label: "Tagihan" },
  { key: "film", label: "Hiburan" },
  { key: "heart-pulse", label: "Kesehatan" },
  { key: "graduation-cap", label: "Pendidikan" },
  { key: "home", label: "Rumah" },
  { key: "briefcase", label: "Kerja" },
  { key: "laptop", label: "Proyek" },
  { key: "gift", label: "Hadiah" },
  { key: "trending-up", label: "Investasi" },
  { key: "tag", label: "Umum" },
];

export const COLOR_SWATCHES = [
  "#2563EB",
  "#16A34A",
  "#7C3AED",
  "#EA580C",
  "#0284C7",
  "#DB2777",
  "#CA8A04",
  "#DC2626",
  "#0D9488",
  "#52525B",
];

export function DynamicIcon({
  name,
  className = "h-4 w-4",
  style,
}: {
  name?: string | null;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = (name && ICON_MAP[name]) || Tag;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
