# Changelog

All notable changes to **MoneyMind** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Automated testing infrastructure with **Vitest**, **React Testing Library**, `jsdom`, and V8 coverage reporting (`npm run test`, `npm run test:coverage`).
- Comprehensive test suites covering currency/date formatters, Supabase config & pagination helpers, Pino structured logger, `/api/health`, Zod validation schemas, all 7 Server Actions, report export generators, dashboard metric calculators, dashboard UI cards, wallet helpers, and transaction filters.
- Structured JSON server-side logging via **Pino** (`src/lib/logger.ts`) with secret redaction, error normalization, and pluggable error-reporting hook.
- Next.js React Error Boundaries (`src/app/error.tsx`, `src/app/(app)/error.tsx`, `src/app/global-error.tsx`) and `/api/health` readiness endpoint.
- GitHub Actions CI pipeline (`.github/workflows/ci.yml`) running `typecheck`, `lint`, `test:coverage`, `build`, and production `npm audit`.
- Dependabot configuration (`.github/dependabot.yml`) for automated weekly npm and GitHub Actions updates.
- Multi-stage non-root `Dockerfile`, `.dockerignore`, and architecture/contributor/security documentation (`docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `SECURITY.md`).

### Changed
- Extracted shared Zod validation schemas into `src/lib/validation/` and instrumented all Server Actions and `/auth/callback` with structured server error logging.
- Replaced vulnerable `xlsx` export library with `write-excel-file` (`write-excel-file/browser`) and modularized CSV/Excel/PDF report export logic into `src/lib/reports/export.ts`.
- Modularized dashboard (`live-bento-dashboard.tsx`), preview (`bento-overview.tsx`), and manager screens (`wallets`, `transactions`, `debts`, `savings`) into focused modules under 350 LOC each.
- Hardened HTTP security headers in `next.config.ts` and documented all referenced environment variables in `.env.example`.

### Fixed
- Prevented `"Dana Darurat"` (emergency fund) wallet names from being misclassified as the `DANA` QRIS e-wallet in `inferWalletType`.

## [1.0.0] - 2026-12-09

### Added
- Initial production release of MoneyMind with Nordic Pocket Light & Obsidian Dark themes.
- Empty-by-default multi-wallet setup with free custom wallet naming, batch balance allocation ("Bagi Saldo"), and atomic wallet transfers.
- Full personal finance workspace: Dashboard, Wallets, Transactions, Budgets, Savings Goals, Debts & Receivables, Categories, and Reports (CSV/Excel/PDF).
- Supabase PostgreSQL schema with Row Level Security, `BIGINT` IDR precision, and atomic balance RPCs.
- Progressive Web App (PWA) manifest, offline service worker, Digital Asset Links, and Android TWA APK distribution.
