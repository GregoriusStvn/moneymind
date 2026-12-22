import { describe, expect, it } from "vitest";
import type { Wallet } from "@/types/database";
import { inferWalletType, makeBatchRow, summarizeActiveWallets } from "../helpers";

describe("wallet helpers", () => {
  it("infers wallet type accurately from common Indonesian wallet names and icons", () => {
    expect(inferWalletType("Cash Harian", "wallet")).toBe("cash");
    expect(inferWalletType("Uang Tunai", "wallet")).toBe("cash");
    expect(inferWalletType("QRIS GoPay", "wallet")).toBe("qris");
    expect(inferWalletType("OVO Utama", "wallet")).toBe("qris");
    expect(inferWalletType("DANA", "wallet")).toBe("qris");
    expect(inferWalletType("Bank BCA", "wallet")).toBe("bank");
    expect(inferWalletType("SeaBank Tabungan", "wallet")).toBe("bank");
    expect(inferWalletType("Dana Darurat", "piggy-bank")).toBe("other");
    expect(inferWalletType("Dompet Khusus", "landmark")).toBe("bank");
  });

  it("creates unique batch rows with rotated color swatches", () => {
    const first = makeBatchRow(0);
    const second = makeBatchRow(1);
    expect(first.id).not.toBe(second.id);
    expect(first.balance).toBe(0);
    expect(first.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("summarizes active and archived wallets and identifies the top wallet", () => {
    const wallets: Wallet[] = [
      {
        id: "w-1",
        user_id: "u-1",
        name: "Cash",
        type: "cash",
        balance: 200_000,
        icon: "banknote",
        color: "#B45309",
        is_archived: false,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "w-2",
        user_id: "u-1",
        name: "BCA",
        type: "bank",
        balance: 1_500_000,
        icon: "landmark",
        color: "#0F3D32",
        is_archived: false,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "w-3",
        user_id: "u-1",
        name: "Lama",
        type: "other",
        balance: 9_000_000,
        icon: "wallet",
        color: "#000000",
        is_archived: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];

    const summary = summarizeActiveWallets(wallets);
    expect(summary.activeWallets).toHaveLength(2);
    expect(summary.archivedWallets).toHaveLength(1);
    expect(summary.totalBalance).toBe(1_700_000);
    expect(summary.topWallet?.id).toBe("w-2");
  });
});
