# MoneyMind Architecture

MoneyMind is a full-stack personal finance web application built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL + Auth + RLS)**. It also ships as a PWA and Android Trusted Web Activity (TWA) APK synced against the same backend.

## System Overview

```mermaid
flowchart LR
  User["Browser / PWA / Android TWA"] --> MW["Next.js Middleware<br/>(Supabase SSR Session Guard)"]
  MW --> RSC["App Router Server Components<br/>(src/app/(app)/*)"]
  MW --> Actions["Server Actions<br/>(src/app/actions/*)"]
  MW --> Health["Health Endpoint<br/>(GET /api/health)"]

  Actions --> Zod["Zod Validation<br/>(src/lib/validation/*)"]
  Actions --> Logger["Pino Structured Logger<br/>(src/lib/logger.ts)"]
  RSC --> DB["Supabase PostgreSQL<br/>(RLS + Atomic RPCs)"]
  Actions --> DB
```

## Layer Responsibilities

### 1. Routing, Auth & Session Middleware (`src/middleware.ts`, `src/lib/supabase/middleware.ts`)
- Every incoming request refreshes the Supabase auth session cookie via `@supabase/ssr`.
- Public routes (`/login`, `/register`, `/forgot-password`, `/auth/callback`, `/preview`, `/api/health`) remain accessible without a session; authenticated workspace routes redirect unauthenticated users to `/login`.

### 2. Server Components & Data Fetching (`src/app/(app)/*/page.tsx`)
- Workspace pages load user-scoped data directly on the server in parallel (`Promise.all`) using the authenticated Supabase server client.
- Multi-page datasets (such as 6-month cashflow aggregations) use `fetchAllSupabaseRows` (`src/lib/supabase/queries.ts`) to avoid Supabase's default 1,000-row response cap.
- Query failures are surfaced cleanly via `DbErrorBanner` without crashing the shell.

### 3. Validation & Atomic Mutations (`src/lib/validation/`, `src/app/actions/`)
- Every Server Action validates payloads through domain-specific Zod schemas (`wallets`, `transactions`, `budgets`, `savings`, `debts`, `categories`, `auth`).
- Balance-mutating actions invoke PostgreSQL atomic RPCs (`create_transaction_atomic`, `update_transaction_atomic`, `delete_transaction_atomic`, `add_savings_contribution_atomic`, `record_debt_payment_atomic`) so ledger rows and wallet balances never drift out of sync.
- All currency values use integer `BIGINT` columns in PostgreSQL to eliminate floating-point rounding drift.

### 4. Modular UI & Pure Domain Logic (`src/components/`, `src/lib/`)
- Pure domain calculations and formatters live in `src/lib/` (`dashboard/metrics.ts`, `reports/export.ts`, `wallets/helpers.ts`, `transactions/filters.ts`, `format.ts`) with Vitest unit test coverage.
- Shared dashboard presentation cards (`HeroBalanceCard`, `WalletGridCard`, `CashflowChartCard`, `BudgetDebtColumn`, `ActivityFeedCard`) are reused across both the authenticated workspace (`/`) and the public interactive preview (`/preview`), keeping every source file under 350 LOC.
- Client-side exports generate UTF-8 BOM CSV (with spreadsheet formula-injection neutralization), multi-sheet `.xlsx` via `write-excel-file/browser`, and printable PDF tables via `jspdf` + `jspdf-autotable`.

### 5. Observability & Error Handling
- `src/lib/logger.ts` provides a structured **Pino** JSON logger with automatic redaction of credentials/tokens and an extensible `setErrorReporter(...)` hook for external trackers (e.g., Sentry).
- Route-level and root-level Next.js error boundaries (`src/app/(app)/error.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`) catch unexpected UI failures gracefully with retry actions.
- `GET /api/health` returns service liveness, uptime, version, and Supabase configuration readiness (`Cache-Control: no-store`) for container healthchecks and uptime monitors.

## Database Schema & Migrations (`supabase/migrations/`)

1. `0001_initial_schema.sql`: Core tables (`profiles`, `wallets`, `categories`, `transactions`, `budgets`, `savings_goals`, `savings_contributions`, `debts`, `debt_payments`), Row Level Security policies, triggers, and atomic RPCs.
2. `0002_empty_default_wallets.sql`: Ensures newly registered accounts start with zero pre-populated wallets so users can design their own wallet allocation from scratch.
3. `0003_grant_authenticated_permissions.sql`: Grants required table/sequence/function privileges to the `authenticated` PostgreSQL role.
