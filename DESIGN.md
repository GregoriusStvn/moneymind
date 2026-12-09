# MoneyMind Design System (`DESIGN.md`)

> Design Read: Personal finance web & Android TWA workspace following **Option 3 — Nordic Pocket (Modern Consumer Banking)**, `Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`.

---

## 1. Identity & Product Character

- **Product:** MoneyMind, a cloud-synchronized personal finance app for tracking cash flow, freeform wallets (`Bank BCA`, `Dana Darurat`, `QRIS GoPay`, `Cash`, starting empty for new accounts), monthly budgets, savings goals, and receivables/payables (`Hutang & Piutang`) in Indonesian Rupiah (`Rp`).
- **Personality & Feel:** Calm consumer digital banking. High-trust white cards on a subtle mineral tint (`#F6F7F5`), anchored by a signature **Deep Forest Pine (`#0F3D32`)** hero balance card paired with friendly rounded geometry (`22px` cards, circular transaction monograms) and crisp contrast in both Light and Dark modes.
- **Sample Data Honesty:** Preview/demo views displaying illustrative Rupiah figures (`/preview` and README screenshots) display a persistent `Data contoh` badge so illustrative numbers are never confused with live user balances.

---

## 2. Design Dials

```
Dial: ENERGY 2 / RHYTHM 2 / MOTION 1
```

| Dial | Level | Meaning for MoneyMind |
|---|---|---|
| **ENERGY** | **2 (Balanced)** | Strong focal contrast from one Deep Forest Pine hero balance card against airy mineral surfaces (`#F6F7F5` / `#FFFFFF`), zero neon gradients or glowing blobs. |
| **RHYTHM** | **2 (Balanced)** | Floating pill header + 2-column asymmetric hero row (5 cols balance anchor / 7 cols 2×2 wallet tiles) above a balanced 3-column analytical row (`Arus kas`, `Anggaran & Target` + `Hutang & Piutang`, `Aktivitas terbaru`). |
| **MOTION** | **1 (Calm)** | Crisp `150ms` hover, focus, and active color transitions. Honors `prefers-reduced-motion: reduce`. |

---

## 3. Color Palette & Light/Dark Parity

### 3.1 Light Mode (`:root`)
- **Canvas & Surface:** `--background: #f6f7f5`, `--surface: #ffffff`, `--surface-subtle: #f0f2ee`, `--border: #e4e7e2`, `--border-strong: #cbd2c9`.
- **Brand & Hero Anchor:** `--brand: #0f3d32` (`--brand-hover: #0a2e25`, `--brand-foreground: #ffffff`), `--hero-bg: #0f3d32`, `--hero-surface: #144b3e`, `--hero-pill: #165143`, `--hero-sage: #a7f3d0`.
- **Ink:** `--foreground: #111827`, `--foreground-secondary: #374151`, `--muted-foreground: #57605b`.
- **Semantic Financial:** `--income: #0d6e55`, `--expense: #dc2626`, `--warning: #b45309`, `--transfer: #1d4ed8`.

### 3.2 Dark Mode (`.dark` — Neutral Obsidian Charcoal)
- **Default Theme:** Opens in **Light Mode** on first visit; users can switch between Light, Dark, and System via the header toggle or Settings.
- **Canvas & Surface:** `--background: #0b0d10`, `--surface: #13161b`, `--surface-subtle: #1a1e24`, `--border: #23272f`, `--border-strong: #323844`.
- **Brand & Hero Anchor:** `--brand: #e5e7eb` (`--brand-foreground: #0b0d10`) keeps primary CTAs neutral high-contrast, while Deep Forest Pine (`--hero-bg: #0f3a2f`, `--hero-border: #225e4f`) stays restrained strictly inside the Hero Balance Card so Dark Mode never turns overly green.
- **Browser Native Controls:** `color-scheme` synced via `<meta name="color-scheme">` and `accent-color: var(--brand)`.

---

## 4. Typography

- **Single Font Family:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`), loaded via `next/font/google` (`--font-plus-jakarta-sans`).
- **Financial Numerals:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) on all Rupiah amounts, percentages, and chart figures.

---

## 5. Structural Layout & Components

- **Desktop Floating Top Bar (`lg+`):** `60px` rounded-`18px` card bar containing `BrandLogo`, centered segmented navigation tray (`Ringkasan`, `Dompet`, `Transaksi`, `Anggaran`, `Tabungan`, `Hutang`, `Laporan`, `Kategori`), theme toggle, `+ Catat Transaksi` CTA, profile initials badge, and sign out.
- **Mobile APK Shell (`< lg`):** Clean sticky header with theme toggle + profile badge, paired with a fixed bottom dock (`Home`, `Mutasi`, centered Pine `+` FAB, `Dompet`, `Menu`).
- **Hero Balance + 2×2 Freeform Wallets:** Left Forest Pine card (`Total saldo aktif`, Pemasukan/Pengeluaran tiles, `Transfer Dompet` / `Bagi Saldo` / `Export Laporan`) paired with tactile 2×2 wallet tiles (`rounded-2xl`, 2-letter color badge, share `%` chip, horizontal share bar). Empty-account onboarding is preserved when a user has 0 wallets.
- **Lower Analytical Trio:** Paired pill-top 6-month bars (`Arus kas 6 bulan`), combined progress meters (`Anggaran & target`) stacked over `Hutang & piutang` split bar, and merchant-style circular monogram rows (`Aktivitas terbaru`).
