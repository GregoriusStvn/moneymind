import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createActionLogger,
  logger,
  normalizeError,
  reportServerError,
  setErrorReporter,
} from "@/lib/logger";

describe("structured logger & error reporting", () => {
  afterEach(() => {
    setErrorReporter(null);
    vi.restoreAllMocks();
  });

  it("normalizes Error instances, Supabase-like objects, and primitives", () => {
    const err = new Error("RPC timeout");
    expect(normalizeError(err)).toMatchObject({
      name: "Error",
      message: "RPC timeout",
    });

    expect(
      normalizeError({
        code: "42501",
        message: "permission denied",
        details: "table wallets",
        hint: "grant access",
      })
    ).toEqual({
      code: "42501",
      message: "permission denied",
      details: "table wallets",
      hint: "grant access",
    });

    expect(normalizeError("plain failure")).toEqual({ message: "plain failure" });
  });

  it("creates child loggers scoped to an action name", () => {
    const child = createActionLogger("createTransactionAction", { userId: "u-1" });
    expect(typeof child.error).toBe("function");
    expect(typeof child.info).toBe("function");
  });

  it("logs structured payload and forwards to optional custom ErrorReporter safely", () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    const captureException = vi.fn();
    setErrorReporter({ captureException });

    const failure = { code: "23505", message: "duplicate" };
    reportServerError("upsertBudgetAction", failure, { userId: "user-123" });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({
        action: "upsertBudgetAction",
        userId: "user-123",
      })
    );
  });

  it("swallows errors thrown by an external ErrorReporter so app flow stays resilient", () => {
    vi.spyOn(logger, "error").mockImplementation(() => undefined);
    setErrorReporter({
      captureException: () => {
        throw new Error("reporter offline");
      },
    });

    expect(() => reportServerError("testAction", new Error("boom"))).not.toThrow();
  });
});
