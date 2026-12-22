import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRevalidatePath, mockCreateClient, mockReportServerError } = vi.hoisted(() => ({
  mockRevalidatePath: vi.fn(),
  mockCreateClient: vi.fn(),
  mockReportServerError: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/lib/logger", () => ({
  reportServerError: mockReportServerError,
}));

import {
  createMultipleWalletsAction,
  createWalletAction,
  deleteWalletAction,
  toggleArchiveWalletAction,
  updateWalletAction,
} from "@/app/actions/wallets";

const WALLET_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("wallet Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid payload before touching Supabase", async () => {
    const res = await createWalletAction({
      name: "",
      type: "cash",
      balance: 0,
      icon: "wallet",
      color: "#0F3D32",
    });
    expect(res.error).toBe("Nama dompet wajib diisi.");
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    });

    const res = await createWalletAction({
      name: "Cash",
      type: "cash",
      balance: 100_000,
      icon: "banknote",
      color: "#0F3D32",
    });
    expect(res.error).toContain("Sesi berakhir");
  });

  it("inserts wallet and revalidates layout on success", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({ insert }),
    });

    const res = await createWalletAction({
      name: "Bank BCA",
      type: "bank",
      balance: 500_000,
      icon: "landmark",
      color: "#0F3D32",
    });

    expect(res).toEqual({ success: true });
    expect(insert).toHaveBeenCalledWith({
      user_id: USER_ID,
      name: "Bank BCA",
      type: "bank",
      balance: 500_000,
      icon: "landmark",
      color: "#0F3D32",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("saves multiple wallets in one batch insert", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({ insert }),
    });

    const res = await createMultipleWalletsAction([
      { name: "Cash", type: "cash", balance: 200_000, icon: "banknote", color: "#B45309" },
      { name: "QRIS", type: "qris", balance: 50_000, icon: "qr-code", color: "#1D4ED8" },
    ]);

    expect(res).toEqual({ success: true, count: 2 });
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("handles foreign-key constraint 23503 on delete with archive guidance and logs error", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "23503", message: "violates foreign key constraint" },
    });
    const select = vi.fn().mockReturnValue({ maybeSingle });
    const eqUser = vi.fn().mockReturnValue({ select });
    const eqId = vi.fn().mockReturnValue({ eq: eqUser });
    const del = vi.fn().mockReturnValue({ eq: eqId });

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({ delete: del }),
    });

    const res = await deleteWalletAction(WALLET_ID);
    expect(res.error).toContain("Arsipkan");
    expect(mockReportServerError).toHaveBeenCalledWith(
      "deleteWalletAction",
      expect.objectContaining({ code: "23503" }),
      { userId: USER_ID, walletId: WALLET_ID }
    );
  });

  it("updates and toggles archive status cleanly", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { id: WALLET_ID }, error: null });
    const select = vi.fn().mockReturnValue({ maybeSingle });
    const eqUser = vi.fn().mockReturnValue({ select });
    const eqId = vi.fn().mockReturnValue({ eq: eqUser });
    const update = vi.fn().mockReturnValue({ eq: eqId });

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({ update }),
    });

    const up = await updateWalletAction(WALLET_ID, {
      name: "Seabank",
      type: "bank",
      balance: 1_000_000,
      icon: "landmark",
      color: "#0D6E55",
    });
    expect(up).toEqual({ success: true });

    const arch = await toggleArchiveWalletAction(WALLET_ID, true);
    expect(arch).toEqual({ success: true });
    expect(update).toHaveBeenLastCalledWith({ is_archived: true });
  });
});
