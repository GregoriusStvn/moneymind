import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRevalidatePath, mockRedirect, mockHeaders, mockCreateClient, mockReportServerError } =
  vi.hoisted(() => ({
    mockRevalidatePath: vi.fn(),
    mockRedirect: vi.fn((url: string) => {
      throw new Error(`REDIRECT:${url}`);
    }),
    mockHeaders: vi.fn(),
    mockCreateClient: vi.fn(),
    mockReportServerError: vi.fn(),
  }));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
}));

vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/lib/logger", () => ({
  reportServerError: mockReportServerError,
}));

import {
  forgotPasswordAction,
  loginAction,
  updatePasswordAction,
  updateProfileAction,
} from "@/app/actions/auth";

describe("auth Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers({ host: "localhost:3000" }));
  });

  it("returns friendly message for unconfirmed email and reports auth failure", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          error: { message: "Email not confirmed" },
        }),
      },
    });

    const fd = new FormData();
    fd.set("email", "budi@example.com");
    fd.set("password", "secret123");

    const res = await loginAction({}, fd);
    expect(res.error).toContain("belum diverifikasi");
    expect(mockReportServerError).toHaveBeenCalledWith("loginAction", {
      message: "Email not confirmed",
    });
  });

  it("blocks open-redirect targets on successful login", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
      },
    });

    const fd = new FormData();
    fd.set("email", "budi@example.com");
    fd.set("password", "secret123");
    fd.set("next", "//evil.example/phish");

    await expect(loginAction({}, fd)).rejects.toThrow("REDIRECT:/");
  });

  it("validates email on forgotPasswordAction and sends reset request", async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
    mockCreateClient.mockResolvedValue({
      auth: { resetPasswordForEmail },
    });

    const fd = new FormData();
    fd.set("email", "budi@example.com");
    const res = await forgotPasswordAction({}, fd);

    expect(res.success).toContain("Tautan atur ulang password");
    expect(resetPasswordForEmail).toHaveBeenCalledTimes(1);
  });

  it("validates profile length and password minimum length", async () => {
    expect(await updateProfileAction("A")).toEqual({
      error: "Nama lengkap harus antara 2 hingga 80 karakter.",
    });
    expect(await updatePasswordAction("1234567")).toEqual({
      error: "Password baru minimal 8 karakter.",
    });
  });
});
