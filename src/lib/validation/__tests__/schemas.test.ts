import { describe, expect, it } from "vitest";
import {
  batchWalletsSchema,
  budgetSchema,
  categorySchema,
  createWalletSchema,
  debtPaymentSchema,
  debtSchema,
  loginSchema,
  registerSchema,
  sanitizeRedirectPath,
  savingsContributionSchema,
  savingsGoalSchema,
  transactionSchema,
} from "@/lib/validation";

const VALID_UUID_1 = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

describe("wallet schemas", () => {
  it("accepts valid wallet input and rejects negative starting balances or invalid hex", () => {
    expect(
      createWalletSchema.safeParse({
        name: "Bank BCA",
        type: "bank",
        balance: 500_000,
        icon: "landmark",
        color: "#0F3D32",
      }).success
    ).toBe(true);

    expect(
      createWalletSchema.safeParse({
        name: "Cash",
        type: "cash",
        balance: -100,
        icon: "banknote",
        color: "#0F3D32",
      }).success
    ).toBe(false);

    expect(
      createWalletSchema.safeParse({
        name: "Cash",
        type: "cash",
        balance: 0,
        icon: "banknote",
        color: "green",
      }).success
    ).toBe(false);
  });

  it("enforces batch wallet min 1 and max 20 constraints", () => {
    expect(batchWalletsSchema.safeParse([]).success).toBe(false);
    const twentyOne = Array.from({ length: 21 }, (_, idx) => ({
      name: `W${idx}`,
      type: "other" as const,
      balance: 0,
      icon: "wallet",
      color: "#0F3D32",
    }));
    expect(batchWalletsSchema.safeParse(twentyOne).success).toBe(false);
  });
});

describe("transaction schema", () => {
  it("rejects transfers where destination wallet is missing or equals source wallet", () => {
    expect(
      transactionSchema.safeParse({
        type: "transfer",
        amount: 50_000,
        walletId: VALID_UUID_1,
        toWalletId: VALID_UUID_1,
        transactionDate: "2026-05-14",
      }).success
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "transfer",
        amount: 50_000,
        walletId: VALID_UUID_1,
        toWalletId: VALID_UUID_2,
        transactionDate: "2026-05-14",
      }).success
    ).toBe(true);
  });

  it("rejects zero/negative amounts and malformed dates", () => {
    expect(
      transactionSchema.safeParse({
        type: "expense",
        amount: 0,
        walletId: VALID_UUID_1,
        transactionDate: "2026-05-14",
      }).success
    ).toBe(false);

    expect(
      transactionSchema.safeParse({
        type: "income",
        amount: 100_000,
        walletId: VALID_UUID_1,
        transactionDate: "14-05-2026",
      }).success
    ).toBe(false);
  });
});

describe("budget, savings, debt, category, and auth schemas", () => {
  it("validates budget month/year/amount bounds", () => {
    expect(
      budgetSchema.safeParse({
        categoryId: VALID_UUID_1,
        amountLimit: 1_000_000,
        month: 12,
        year: 2026,
      }).success
    ).toBe(true);
    expect(
      budgetSchema.safeParse({
        categoryId: VALID_UUID_1,
        amountLimit: 1_000_000,
        month: 13,
        year: 2026,
      }).success
    ).toBe(false);
  });

  it("validates savings goals, contributions, debts, payments, and categories", () => {
    expect(
      savingsGoalSchema.safeParse({
        name: "Dana Darurat",
        targetAmount: 20_000_000,
        deadline: "2026-12-31",
        color: "#0D6E55",
      }).success
    ).toBe(true);

    expect(
      savingsContributionSchema.safeParse({
        goalId: VALID_UUID_1,
        amount: 500_000,
        walletId: VALID_UUID_2,
        contributedAt: "2026-05-14",
      }).success
    ).toBe(true);

    expect(
      debtSchema.safeParse({
        type: "receivable",
        personName: "Budi",
        totalAmount: 250_000,
        dueDate: null,
      }).success
    ).toBe(true);

    expect(
      debtPaymentSchema.safeParse({
        debtId: VALID_UUID_1,
        amount: 100_000,
        paidAt: "2026-05-14",
      }).success
    ).toBe(true);

    expect(
      categorySchema.safeParse({
        name: "Makan",
        type: "expense",
        icon: "utensils",
        color: "#B45309",
      }).success
    ).toBe(true);
  });

  it("sanitizes redirect paths against open-redirect payloads and validates auth credentials", () => {
    expect(sanitizeRedirectPath("/wallets")).toBe("/wallets");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/");
    expect(sanitizeRedirectPath(null)).toBe("/");

    expect(loginSchema.safeParse({ email: "user@example.com", password: "secret" }).success).toBe(
      true
    );
    expect(
      registerSchema.safeParse({
        fullName: "Budi Santoso",
        email: "budi@example.com",
        password: "short",
      }).success
    ).toBe(false);
  });
});
