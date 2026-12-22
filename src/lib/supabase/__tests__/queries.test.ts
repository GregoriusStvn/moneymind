import { describe, expect, it, vi } from "vitest";
import {
  fetchAllSupabaseRows,
  formatDbError,
  getJakartaDateParts,
  isPermissionDeniedError,
} from "@/lib/supabase/queries";

describe("isPermissionDeniedError", () => {
  it("detects PostgreSQL error code 42501 and permission messages", () => {
    expect(isPermissionDeniedError(undefined, "42501")).toBe(true);
    expect(isPermissionDeniedError("permission denied for table wallets")).toBe(true);
    expect(isPermissionDeniedError("INSUFFICIENT_PRIVILEGE")).toBe(true);
    expect(isPermissionDeniedError("duplicate key value", "23505")).toBe(false);
    expect(isPermissionDeniedError(null, null)).toBe(false);
  });
});

describe("formatDbError", () => {
  it("maps known PostgreSQL error codes to user-friendly Indonesian messages", () => {
    expect(formatDbError(null, "Fallback")).toBe("Fallback");
    expect(formatDbError({ code: "42501", message: "denied" })).toContain(
      "0003_grant_authenticated_permissions.sql"
    );
    expect(formatDbError({ code: "22P02", message: "invalid input syntax" })).toBe(
      "Format data atau ID tidak valid."
    );
    expect(formatDbError({ code: "23505", message: "unique violation" })).toBe(
      "Data dengan kombinasi yang sama sudah ada."
    );
    expect(formatDbError({ code: "23503", message: "fk violation" }, "Relasi dipakai.")).toBe(
      "Relasi dipakai."
    );
    expect(formatDbError({ message: "Custom DB error" })).toBe("Custom DB error");
  });
});

describe("getJakartaDateParts", () => {
  it("converts UTC timestamps near midnight into Asia/Jakarta (+07:00) calendar date", () => {
    const parts = getJakartaDateParts(new Date("2026-05-31T18:30:00Z"));
    expect(parts).toEqual({
      year: 2026,
      month: 6,
      day: 1,
      monthPrefix: "2026-06",
      todayISO: "2026-06-01",
    });
  });
});

describe("fetchAllSupabaseRows", () => {
  it("paginates until a partial page is returned", async () => {
    const queryPage = vi
      .fn()
      .mockResolvedValueOnce({ data: [1, 2], error: null })
      .mockResolvedValueOnce({ data: [3, 4], error: null })
      .mockResolvedValueOnce({ data: [5], error: null });

    const res = await fetchAllSupabaseRows<number>(queryPage, 2, 10);
    expect(res).toEqual({ data: [1, 2, 3, 4, 5], error: null });
    expect(queryPage).toHaveBeenCalledTimes(3);
    expect(queryPage).toHaveBeenNthCalledWith(1, 0, 1);
    expect(queryPage).toHaveBeenNthCalledWith(2, 2, 3);
    expect(queryPage).toHaveBeenNthCalledWith(3, 4, 5);
  });

  it("returns collected rows and error when a page fails mid-stream", async () => {
    const queryPage = vi
      .fn()
      .mockResolvedValueOnce({ data: ["a", "b"], error: null })
      .mockResolvedValueOnce({ data: null, error: { code: "42501", message: "denied" } });

    const res = await fetchAllSupabaseRows<string>(queryPage, 2, 10);
    expect(res.data).toEqual(["a", "b"]);
    expect(res.error).toEqual({ code: "42501", message: "denied" });
  });

  it("stops at maxPages cap to prevent unbounded loops", async () => {
    const queryPage = vi.fn().mockResolvedValue({ data: [1, 2], error: null });
    const res = await fetchAllSupabaseRows<number>(queryPage, 2, 3);
    expect(res.data).toHaveLength(6);
    expect(queryPage).toHaveBeenCalledTimes(3);
  });
});
