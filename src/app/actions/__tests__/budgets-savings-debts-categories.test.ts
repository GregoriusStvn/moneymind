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

import { upsertBudgetAction, deleteBudgetAction } from "@/app/actions/budgets";
import {
  addSavingsContributionAction,
  createSavingsGoalAction,
  updateSavingsGoalAction,
} from "@/app/actions/savings";
import { createDebtAction, recordDebtPaymentAction } from "@/app/actions/debts";
import { createCategoryAction, updateCategoryAction } from "@/app/actions/categories";

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ID_1 = "11111111-1111-4111-8111-111111111111";
const ID_2 = "22222222-2222-4222-8222-222222222222";

describe("budgets, savings, debts, and categories Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects income category when creating a monthly budget", async () => {
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: ID_1, type: "income" }, error: null }),
            }),
          }),
        }),
      }),
    });

    const res = await upsertBudgetAction({
      categoryId: ID_1,
      amountLimit: 1_500_000,
      month: 5,
      year: 2026,
    });
    expect(res.error).toContain("bukan kategori pengeluaran");
  });

  it("returns error when deleting a non-existent budget", async () => {
    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          }),
        }),
      }),
    });

    const res = await deleteBudgetAction(ID_1);
    expect(res.error).toBe("Anggaran tidak ditemukan.");
  });

  it("creates savings goal, updates completion status, and records atomic contribution RPC", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: { id: ID_1 }, error: null }),
          }),
        }),
      }),
    });
    const rpc = vi.fn().mockResolvedValue({ error: null });

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({
        insert,
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: { id: ID_1, current_amount: 10_000_000 }, error: null }),
            }),
          }),
        }),
        update,
      }),
      rpc,
    });

    const created = await createSavingsGoalAction({
      name: "Laptop",
      targetAmount: 10_000_000,
      color: "#0F3D32",
    });
    expect(created).toEqual({ success: true });

    const updated = await updateSavingsGoalAction(ID_1, {
      name: "Laptop",
      targetAmount: 9_000_000,
      color: "#0F3D32",
    });
    expect(updated).toEqual({ success: true });
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ status: "completed" }));

    const contrib = await addSavingsContributionAction({
      goalId: ID_1,
      amount: 500_000,
      walletId: ID_2,
      contributedAt: "2026-05-14",
    });
    expect(contrib).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith("add_savings_contribution", {
      p_goal_id: ID_1,
      p_amount: 500_000,
      p_wallet_id: ID_2,
      p_note: null,
      p_contributed_at: "2026-05-14",
    });
  });

  it("prevents overpaying a debt and calls record_debt_payment RPC when valid", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const insert = vi.fn().mockResolvedValue({ error: null });

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: vi.fn().mockReturnValue({
        insert,
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: { id: ID_1, remaining_amount: 300_000 }, error: null }),
            }),
          }),
        }),
      }),
      rpc,
    });

    expect(
      await createDebtAction({
        type: "debt",
        personName: "Andi",
        totalAmount: 300_000,
      })
    ).toEqual({ success: true });

    const overpay = await recordDebtPaymentAction({
      debtId: ID_1,
      amount: 400_000,
      paidAt: "2026-05-14",
    });
    expect(overpay.error).toContain("melebihi sisa tagihan");
    expect(rpc).not.toHaveBeenCalled();

    const validPay = await recordDebtPaymentAction({
      debtId: ID_1,
      amount: 200_000,
      walletId: ID_2,
      paidAt: "2026-05-14",
    });
    expect(validPay).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith("record_debt_payment", {
      p_debt_id: ID_1,
      p_amount: 200_000,
      p_wallet_id: ID_2,
      p_note: null,
      p_paid_at: "2026-05-14",
    });
  });

  it("blocks changing category type when already referenced by transactions", async () => {
    const fromMock = vi.fn((table: string) => {
      if (table === "categories") {
        return {
          insert: vi.fn().mockResolvedValue({ error: null }),
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi
                  .fn()
                  .mockResolvedValue({ data: { id: ID_1, type: "expense" }, error: null }),
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue({
                data: table === "transactions" ? [{ id: "tx-1" }] : [],
                error: null,
              }),
            }),
          }),
        }),
      };
    });

    mockCreateClient.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }) },
      from: fromMock,
    });

    expect(
      await createCategoryAction({
        name: "Kopi",
        type: "expense",
        icon: "utensils",
        color: "#0F3D32",
      })
    ).toEqual({ success: true });

    const res = await updateCategoryAction(ID_1, {
      name: "Kopi",
      type: "income",
      icon: "utensils",
      color: "#0F3D32",
    });
    expect(res.error).toContain("sudah dipakai");
    expect(mockReportServerError).not.toHaveBeenCalled();
  });
});
