import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  size = "md",
  showWordmark = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}) {
  const iconBox =
    size === "sm" ? "h-8 w-8 rounded-lg" : size === "lg" ? "h-10 w-10 rounded-xl" : "h-9 w-9 rounded-lg";
  const iconSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-[18px] w-[18px]";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center bg-brand text-brand-foreground",
          iconBox
        )}
      >
        <Wallet className={iconSize} aria-hidden="true" />
      </div>
      {showWordmark && (
        <span className={cn("font-semibold tracking-tight text-foreground", textSize)}>
          MoneyMind
        </span>
      )}
    </div>
  );
}
