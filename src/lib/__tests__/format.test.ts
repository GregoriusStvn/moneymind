import { describe, expect, it, vi, afterEach } from "vitest";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMonthYear,
  formatRupiahInput,
  getTodayISO,
  parseRupiahInput,
} from "@/lib/format";
import { cn } from "@/lib/utils";

describe("formatCurrency", () => {
  it("formats positive IDR amounts without decimals", () => {
    const formatted = formatCurrency(1_250_000).replace(/\u00a0/g, " ");
    expect(formatted).toBe("Rp 1.250.000");
  });

  it("formats negative IDR amounts", () => {
    const formatted = formatCurrency(-45_000).replace(/\u00a0/g, " ");
    expect(formatted).toContain("45.000");
    expect(formatted).toContain("-");
  });

  it("guards against NaN and Infinity by falling back to 0", () => {
    const nanFormatted = formatCurrency(Number.NaN).replace(/\u00a0/g, " ");
    const infFormatted = formatCurrency(Number.POSITIVE_INFINITY).replace(/\u00a0/g, " ");
    expect(nanFormatted).toBe("Rp 0");
    expect(infFormatted).toBe("Rp 0");
  });
});

describe("formatCompactCurrency", () => {
  it("formats billions, millions, thousands, and small amounts", () => {
    expect(formatCompactCurrency(2_500_000_000)).toBe("Rp 2.5 M");
    expect(formatCompactCurrency(1_000_000_000)).toBe("Rp 1 M");
    expect(formatCompactCurrency(5_400_000)).toBe("Rp 5.4 jt");
    expect(formatCompactCurrency(-2_000_000)).toBe("-Rp 2 jt");
    expect(formatCompactCurrency(250_000)).toBe("Rp 250 rb");
    expect(formatCompactCurrency(-15_000)).toBe("-Rp 15 rb");
    expect(formatCompactCurrency(500).replace(/\u00a0/g, " ")).toBe("Rp 500");
  });
});

describe("formatDate and formatMonthYear", () => {
  it("formats ISO dates in id-ID locale and handles invalid or empty input", () => {
    expect(formatDate("")).toBe("-");
    expect(formatDate("not-a-date")).toBe("not-a-date");
    const result = formatDate("2026-05-14");
    expect(result).toContain("14");
    expect(result).toContain("2026");

    const withTime = formatDate("2026-05-14T08:30:00", true);
    expect(withTime).toContain("08");
  });

  it("formats month and year labels", () => {
    const label = formatMonthYear(5, 2026);
    expect(label).toContain("2026");
    expect(label.toLowerCase()).toContain("mei");
  });
});

describe("parseRupiahInput and formatRupiahInput", () => {
  it("extracts digits from formatted strings and rejects non-digits", () => {
    expect(parseRupiahInput("Rp 1.500.000")).toBe(1_500_000);
    expect(parseRupiahInput("abc")).toBe(0);
    expect(parseRupiahInput("")).toBe(0);
  });

  it("formats numeric and string values for Rupiah input fields", () => {
    expect(formatRupiahInput(0)).toBe("");
    expect(formatRupiahInput(250_000)).toBe("250.000");
    expect(formatRupiahInput("Rp 12.500")).toBe("12.500");
  });
});

describe("getTodayISO", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns YYYY-MM-DD formatted local date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
    expect(getTodayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("cn utility", () => {
  it("merges Tailwind classes and resolves conflicts", () => {
    expect(cn("px-2 py-1", false && "hidden", "px-4")).toBe("py-1 px-4");
  });
});
