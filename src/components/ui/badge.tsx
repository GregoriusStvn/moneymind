import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "income" | "expense" | "warning" | "transfer";

const styles: Record<BadgeVariant, string> = {
  default: "bg-surface-subtle text-foreground-secondary border-border",
  income: "bg-income-bg text-income border-income-border",
  expense: "bg-expense-bg text-expense border-expense-border",
  warning: "bg-warning-bg text-warning border-warning-border",
  transfer: "bg-transfer-bg text-transfer border-transfer-border",
};

export function Badge({
  variant = "default",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
