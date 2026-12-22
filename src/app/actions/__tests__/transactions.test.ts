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
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WALLET_1 = "11111111-1111-4111-8111-111111111111";
const WALLET_2 = "22222222-2222-4222-8222-222222222222";
const CAT_ID = "33333333-3333-4333-8333-333333333333";
const TX_ID = "44444444-4444-4444-8444-444444444444";

describe("transaction Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks transfer to the same wallet", async () => {
    const res = await createTransactionAction({
      type: "transfer",
      amount: 100_000,
      walletId: WALLET_1,
      toWalletId: WALLET_1,
      transactionDate: "2026-05-14",
    });
    expect(res.error).toContain("harus berbeda");
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it("rejects mismatched category type before calling atomic RPC", async () => {
    const maybeSingle = vi
      .fn()
      .mockResolvedValue({ data: { id: CAT_ID, type: "income" }, error: null });
    const rpc = vi.fn();

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({ maybeSingle }),
          }),
        }),
      }),
      rpc,
    });

    const res = await createTransactionAction({
      type: "expense",
      amount: 50_000,
      walletId: WALLET_1,
      categoryId: CAT_ID,
      transactionDate: "2026-05-14",
    });

    expect(res.error).toContain("bukan kategori pengeluaran");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("invokes create_transaction atomic RPC with null category on transfer", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      rpc,
    });

    const res = await createTransactionAction({
      type: "transfer",
      amount: 250_000,
      walletId: WALLET_1,
      toWalletId: WALLET_2,
      categoryId: CAT_ID,
      note: "Top up QRIS",
      transactionDate: "2026-05-14",
    });

    expect(res).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith("create_transaction", {
      p_type: "transfer",
      p_amount: 250_000,
      p_wallet_id: WALLET_1,
      p_to_wallet_id: WALLET_2,
      p_category_id: null,
      p_note: "Top up QRIS",
      p_transaction_date: "2026-05-14",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("reports RPC failures through structured logger on update and delete", async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { code: "42501", message: "permission denied for function update_transaction" },
    });
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      rpc,
    });

    const up = await updateTransactionAction(TX_ID, {
      type: "expense",
      amount: 30_000,
      walletId: WALLET_1,
      transactionDate: "2026-05-14",
    });
    expect(up.error).toContain("0003_grant_authenticated_permissions.sql");
    expect(mockReportServerError).toHaveBeenCalledWith(
      "updateTransactionAction",
      expect.objectContaining({ code: "42501" }),
      expect.objectContaining({ userId: USER_ID, transactionId: TX_ID })
    );

    const del = await deleteTransactionAction(TX_ID);
    expect(del.error).toContain("permission denied");
  });

  it("rejects invalid UUID on deleteTransactionAction", async () => {
    const res = await deleteTransactionAction("invalid-id");
    expect(res.error).toBe("ID transaksi tidak valid.");
  });
});
