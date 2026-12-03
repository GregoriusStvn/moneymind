"use client";

import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeQuickToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      title={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      className={cn(
        "inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary transition-colors duration-150 hover:bg-surface-hover hover:text-foreground",
        className
      )}
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}

export function ThemeTriStateSelector() {
  const { theme, setTheme } = useTheme();

  const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: "system", label: "Sistem", icon: Monitor },
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Pilih tema tampilan"
      className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-surface-subtle p-1"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
              active
                ? "bg-surface text-foreground shadow-xs ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
