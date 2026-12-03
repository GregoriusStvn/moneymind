# MoneyMind Design System (`DESIGN.md`)

> Design Read: Desktop personal finance workspace for Indonesian individuals and households, in a crisp obsidian-and-alabaster modular visual language, `Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`.

---

## 1. Identity & Product Character

- **Product:** MoneyMind, a personal finance workspace for tracking cash flow, multi-wallet balances (`Cash`, `QRIS GoPay`, `Bank BCA`, `Dana Darurat`), monthly category budgets, savings goals, and personal receivables/payables (`Hutang & Piutang`) in Indonesian Rupiah (`Rp`).
- **Personality & Feel:** Precision ledger meets calm daily control. The interface feels quiet, structured, and immediately scannable: high-contrast editorial ink on cool alabaster paper, anchored by a deep obsidian top command band.
- **Visual Direction Rule:** This document adapts ONLY the visual language (surface contrast, single-font editorial KPI weight, diagonal-hatched data marks, segmented meters, flat hairline modularity) to an **original MoneyMind bento workspace**. Do not copy Finexa's layout, section order, copy, or currency/content.
- **Sample Data Honesty:** Any preview or demonstration view showing illustrative Rupiah figures must display a clear, persistent `Data contoh` label so illustrative numbers are never mistaken for live account balances.

---

## 2. Design Dials & Levers

```
Dial: ENERGY 2 / RHYTHM 2 / MOTION 1
```

| Dial | Level | Meaning for MoneyMind |
|---|---|---|
| **ENERGY** | **2 (Balanced)** | Strong structural contrast between the obsidian top band and cool alabaster card workspace, paired with one deliberate Cobalt Blue accent. Matte surfaces, zero ambient glow. |
| **RHYTHM** | **2 (Balanced)** | A 12-column modular grid with deliberate span hierarchy (`col-span-4`, `col-span-5`, `col-span-7`, `col-span-3`) matched to each card's visual density, avoiding uniform identical tiles. |
| **MOTION** | **1 (Calm)** | Crisp `150ms` hover, active, and focus transitions only. Zero bounce, float, parallax, or infinite pulse loops. Fully honors `prefers-reduced-motion: reduce`. |

**Liveliness Levers:**
1. **One focal point per screen:** `Total Saldo Aktif` + primary action triggers anchor the top-left reading entry point.
2. **One deliberate accent:** Cobalt Blue (`#2563EB`) marks primary actions, key data bars, and focus rings; never flooded across borders, backgrounds, or decorative icons.
3. **Identity motif:** Diagonal 45-degree hatched fills (`2px` stripe, `4px` gap) in cash-flow bars and progress meters, paired with `font-weight: 400` tabular KPI numerals.

---

## 3. Color Palette & Strict Usage Rules

Active core palette is strictly restrained: **Obsidian Anchor + Cobalt Blue Accent + Semantic Financial States** on neutral alabaster and white surfaces.

### 3.1 Surface & Neutral Tokens

| Token | Hex | Usage Rule |
|---|---|---|
| `header-base` | `#07090D` | Solid left/center anchor behind brand mark, greeting, and nav rail. Guarantees >14:1 contrast for white text. |
| `header-surface` | `#0E131D` | Translucent/dark pill controls (`search`, icon utilities) inside the obsidian header (`rgba(255,255,255,0.06)` over `#07090D`). |
| `header-sweep` | `#0EA5E9` / `#2563EB` | Controlled atmospheric light ribbon strictly on the far-right decorative area of the top header band; never placed behind body copy without dark scrim. |
| `canvas-bg` | `#F4F6F9` | Cool Alabaster workspace canvas behind all modular cards. |
| `card-bg` | `#FFFFFF` | Pure White modular card surface. |
| `surface-subtle` | `#F1F4F8` | Meter empty tracks, compact table header strips, secondary neutral pill hover/fill. |
| `border-hairline` | `#E6E9EF` | 1px card border and subtle row dividers. |
| `border-strong` | `#D5DBE5` | Interactive chip/select borders and focused neutral boundaries. |

### 3.2 Ink & Contrast Tokens (WCAG AA >= 4.5:1 Verified)

| Token | Hex | Contrast Target & Usage |
|---|---|---|
| `ink-primary` | `#09090B` | All large KPI numerals, primary card metrics, primary headings, active pill tab text on `#FFFFFF`. (>18:1 on white) |
| `ink-secondary` | `#3F3F46` | Card titles, table row descriptions, body copy. (>9.5:1 on white) |
| `ink-muted` | `#52525B` | Axis ticks, subtitles, secondary dates, legends on `#FFFFFF` and `#F4F6F9`. (~7.4:1 on white, ~6.8:1 on alabaster; never use light grey below `#52525B` for readable text) |
| `ink-on-dark` | `#FFFFFF` | Header greeting, wordmark, active utility icons on `#07090D`. |
| `ink-on-dark-muted` | `#CBD5E1` | Inactive header nav labels and date metadata on `#07090D`. (>10:1 on `#07090D`) |

### 3.3 Brand, CTA & Semantic Financial Tokens

| Token | Hex | Usage Rule |
|---|---|---|
| `accent-cobalt` | `#2563EB` | Primary CTA fill (`#FFFFFF` text), primary hatched chart fill, active goal/progress bars, keyboard focus ring (`2px solid #2563EB`). |
| `accent-cobalt-hover` | `#1D4ED8` | Primary CTA hover state. |
| `accent-cobalt-soft` | `#EFF6FF` | Subtle bottom fade endpoint for hatched bars and active filter tint. |
| `cta-obsidian` | `#09090B` | Secondary CTA pill fill (`#FFFFFF` text, hover `#27272A`). |
| `semantic-income` | `#15803D` / `#16A34A` | Surplus deltas, positive cash flow, incoming mutasi (`#15803D` text on `#F0FDF4` surface with `#BBF7D0` border). |
| `semantic-expense` | `#DC2626` | Over-budget alert, outgoing expense nominal, payable debt (`#DC2626` text on `#FEF2F2` surface with `#FECACA` border). |
| `semantic-warning` | `#B45309` / `#D97706` | Budget usage >= 80% warning meter (`#B45309` text on `#FFFBEB` surface with `#FDE68A` border). |

### 3.4 Restrained Category Meter Hues (Data Visualizations Only)

Used exclusively inside the segmented category capsule meter, micro-matrix, and compact legends (never as card backgrounds or button fills):
1. `#2563EB` (Cobalt): Primary category (`Makan & Harian`)
2. `#818CF8` (Soft Periwinkle): Housing / Utilities (`Tagihan & Rumah`)
3. `#60A5FA` (Sky Blue): Transport / Mobility (`Transportasi`)
4. `#65A30D` (Muted Sage Lime): Discretionary / Others (`Lainnya`)

### 3.5 Dark Mode Parity (If Theme Toggle Is Active)

When `.dark` mode is active, preserve the same visual hierarchy with existing MoneyMind obsidian tokens (`#09090B` background, `#111113` surface, `#27272A` hairline borders, `#FAFAFA` primary ink, `#A1A1AA` muted ink, `#3B82F6` cobalt accent) and keep the top header band visually distinct (`#050608` with subtle `#1E293B` bottom divider).

---

## 4. Typography (Strict Single Font Family)

- **Font Family:** **Strictly 1 family: `IBM Plex Sans`** (`var(--font-ibm-plex-sans)` configured in `src/app/layout.tsx`). Do not introduce serif fonts, secondary sans fonts, or decorative monospace headings.
- **Mandatory KPI Rule:** All large KPI figures MUST use **`font-weight: 400` (`font-normal`)**, **`font-variant-numeric: tabular-nums` (`.tabular-nums`)**, and tight tracking (`-0.025em` to `-0.03em`). Bold weights (`600`/`700`) are forbidden on large Rupiah KPIs so numbers read with calm editorial clarity rather than heavy bulk.

| Role | Size / Line-Height | Weight | Tracking & Features |
|---|---|---|---|
| Header Greeting | `22px` / `28px` | `400` (normal) | `-0.02em` |
| Focal KPI (`Total Saldo Aktif`) | `30px` / `34px` | `400` (normal) | `-0.03em`, `tabular-nums` |
| Secondary Card KPI | `22px` / `26px` | `400` (normal) | `-0.025em`, `tabular-nums` |
| Card Title | `13px` / `18px` | `500` (medium) | `-0.01em` |
| Table / List Label & Amount | `12.5px` / `18px` | `400` label, `500` amount | `tabular-nums` on amounts |
| Header Nav Tab & Pill CTA | `12.5px` / `16px` | `500` (medium) | `0em` |
| Caption / Axis Tick / Badge | `11px` / `14px` | `400`–`500` | `0em`, `tabular-nums` for metrics |

---

## 5. Component Specifications

### 5.1 Modular Card Shell
- **Shape & Elevation:** `border-radius: 16px` (`rounded-2xl`), `background: #FFFFFF`, `border: 1px solid #E6E9EF`, flat elevation (`shadow-none` or at most `0 1px 2px rgba(9,9,11,0.03)`).
- **Anatomy (Strict 1-Question Contract):** Every card answers **1 MoneyMind question** using:
  1. **Header row:** Quiet relevant icon (15px, `#52525B`) + single-line question/title (`13px font-medium`) + optional compact context chip on the right (`rounded-lg`, `#F4F6F9` bg, `#E6E9EF` border).
  2. **Primary KPI:** One large `font-normal tabular-nums` number (plus optional compact semantic delta pill/text when tied to a named comparison period).
  3. **One compact visual:** Hatched bar chart, vertical segmented capsule meter, hatched horizontal progress meter, micro-matrix spark, split bar, or 4-row compact table.
- **Internal Padding:** `14px 16px` (`p-3.5` to `p-4`) to preserve crisp whitespace while fitting 3 rows cleanly in `1440x900`.

### 5.2 Diagonal-Hatched Bar Chart (Cash Flow)
- **Visual Spec:** 6 vertical bars for monthly/period cash flow (`Des`–`Mei` or 6 periods). Each bar has `rounded-t-[8px]`, top highlight border (`1.5px solid #2563EB`), and diagonal 45-degree white hatch lines (`repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0 2px, transparent 2px 6px)`) layered over a vertical fade from `#2563EB` at the top to `rgba(37, 99, 235, 0.14)` at the baseline.
- **Readability:** Direct compact `tabular-nums` value above each bar (`11px`, `#3F3F46`) and period label below (`11px`, `#52525B`), with faint dashed horizontal reference lines (`#E6E9EF`).

### 5.3 Vertical Segmented Capsule Meter (Category Spending Share)
- **Visual Spec:** A single horizontal track of `30`–`34` slim vertical rounded capsules (`w-[6px]`, `h-[22px]`, `rounded-full`, `gap-[3px]`).
- **Coloring:** Capsules are partitioned proportionally across the 4 restrained category hues (`#2563EB`, `#818CF8`, `#60A5FA`, `#65A30D`), followed by a single-line compact legend (`6px` color dot + category name + `% tabular-nums`).

### 5.4 Hatched Horizontal Progress Meter (Budgets & Savings Goals)
- **Visual Spec:** Track height `10px` (`h-2.5`), `rounded-full`, background `#F1F4F8`.
- **Fill:** Diagonal 45-degree hatched pattern (`repeating-linear-gradient(-45deg, rgba(255,255,255,0.32) 0 2px, transparent 2px 6px)`) over `#2563EB` (default/on-track), `#D97706` (warning >= 80%), or `#DC2626` (over limit >= 100%).
- **Labels:** Left title + right `Rp` / `%` readout in `12px tabular-nums` so rows stay 2-line compact.

### 5.5 Micro-Matrix Spark Indicator (Wallet Activity / Balance Spread)
- **Visual Spec:** Compact `4 rows x 6 cols` grid of `7px x 7px` squares (`rounded-[2px]`, `gap-[3px]`).
- **Color Steps:** Empty `#F1F4F8`, low `#DBEAFE`, medium `#93C5FD`, high `#2563EB`. Used beside the focal balance number to give instant visual texture without consuming chart height.

### 5.6 Pill Buttons & Radius Hierarchy (R-11 Compliance)
Radius is varied intentionally by element role so not everything is pill-shaped:
- **Pill (`9999px`):** Primary CTA (`#2563EB`), Secondary CTA (`#09090B`), Subtle Action (`#F1F4F8`), Header Active Tab (`#FFFFFF`), and Header Search input.
- **Large Rounded (`16px`):** Modular Bento Cards.
- **Medium Rounded (`8px`):** Header context chips, filter buttons, small table action menus.
- **Small Rounded (`6px` / `2px`):** Semantic status badges (`6px`), micro-matrix cells (`2px`).

### 5.7 Compact Scannable Ledger Table (`Mutasi Terbaru`)
- **Columns:** `Keterangan`, `Dompet`, `Kategori`, `Nominal`, `Status` (max 4 visible rows on 1440x900).
- **Row Styling:** Header strip `#F8FAFC` (`11px font-medium text-[#52525B] rounded-lg`), row height `34px`, hairline bottom divider `#F1F4F8`, hover tint `#F8FAFC`, right-aligned `tabular-nums` Rupiah nominal colored `#15803D` for income and `#09090B` / `#DC2626` for expense.

---

## 6. 1440x900 Viewport Budget & Modular Grid Density

The desktop overview MUST fit cleanly inside **1440x900 (`h-[900px]`) with zero vertical or horizontal clipping** on desktop (`xl`), while gracefully reflowing vertically on smaller screens (`<1280px`) with zero horizontal overflow.

### Vertical Budget (1440x900 Target = `900px`)
1. **Top Obsidian Header Band (`144px`):**
   - Row A (`44px`): `MoneyMind` brand mark + `Data contoh` badge (left); Search input + working Theme/Filter/Profile controls (right).
   - Row B (`48px`): Compact date/period caption (`11.5px`) + greeting (`22px font-normal`).
   - Row C (`36px`): Horizontal nav pills (`Ringkasan` active white pill + links to existing MoneyMind routes `/wallets`, `/transactions`, `/budgets`, `/goals`, `/debts`, or clear section tabs).
2. **Workspace Canvas (`756px` = `900px - 144px`):**
   - Outer padding: `py-3.5 px-6` (`28px` vertical overhead -> **`728px` usable grid height**).
   - Grid: **12 columns**, `gap-3` (`12px` gaps -> `24px` vertical gap overhead across 3 rows -> **`704px` net card height**).
   - **Row 1 (`228px`):**
     - `Total Saldo Aktif` (`col-span-4`): Focal balance + micro-matrix + 3 pill action buttons.
     - `Arus Kas Bulanan` (`col-span-5`): Net surplus KPI + 6-period diagonal-hatched bar chart.
     - `Hutang & Piutang` (`col-span-3`): Net position KPI + split comparison bar (`Piutang` vs `Hutang`).
   - **Row 2 (`220px`):**
     - `Porsi Pengeluaran Kategori` (`col-span-4`): Total spend + vertical segmented capsule meter + 4-item legend.
     - `Anggaran Bulanan` (`col-span-4`): Overall `% terpakai` + 3 hatched progress bars.
     - `Target Tabungan` (`col-span-4`): Total saved / progress + 2–3 goal rows with hatched progress meters.
   - **Row 3 (`256px`):**
     - `Pembagian Dompet Bebas` (`col-span-5`): Active wallet count + compact 4-wallet distribution rows (`Cash`, `QRIS GoPay`, `Bank BCA`, `Dana Darurat`).
     - `Mutasi Terbaru` (`col-span-7`): Compact 4-row scannable table with inline filter/search state and zero vertical overflow.

---

## 7. Copywriting, Accessibility & Interaction Constraints

- **No Em Dash (`—`):** Use commas, colons, periods, or parentheses in all UI text, labels, and tooltips.
- **No AI Buzzwords or Generic CTAs:** Use specific MoneyMind actions (`+ Catat Transaksi`, `Transfer Dompet`, `Atur Anggaran`), never `Get Started` or `AI Powered`.
- **Interactive Completeness:** Every tab, filter chip, search box, theme toggle, and quick action in the header or cards must perform a real action (filter data, toggle state, switch period, or navigate to an existing MoneyMind route). Never ship dead buttons.
- **Keyboard & Affordances:** Visible `2px solid #2563EB` focus-visible ring, `cursor: pointer` on enabled interactive controls, native `<button>` / `<a href>` semantics, and `aria-label` on icon-only buttons.
- **UI States:** Support clean interactive switching or deterministic handling for empty/filtered-empty and loading/error states when filters return zero results.
