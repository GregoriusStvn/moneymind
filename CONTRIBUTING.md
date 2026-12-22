# Contributing to MoneyMind

Thank you for your interest in contributing to **MoneyMind**. This guide explains how to set up a local development environment, run quality checks, and submit clean pull requests.

## Prerequisites

- **Node.js 22+** and **npm 10+**
- A free [Supabase](https://supabase.com) project (for full authentication and database flows)
- Optional: **Docker** if you want to test containerized production builds

## Local Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/GregoriusStvn/moneymind.git
   cd moneymind
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL and public anon/publishable key:
   ```bash
   cp .env.example .env.local
   ```
3. Apply the SQL migrations in `supabase/migrations/` in numeric order (`0001` → `0003`) inside the Supabase SQL Editor.
4. Start the development server:
   ```bash
   npm run dev
   ```
   You can also inspect the interactive sandbox dashboard at `/preview` without configuring Supabase credentials.

## Quality Checks

Run all checks locally before opening a pull request — the same commands are enforced automatically by GitHub Actions (`.github/workflows/ci.yml`):

```bash
npm run typecheck       # TypeScript strict mode check
npm run lint            # ESLint (Next.js Core Web Vitals + TypeScript)
npm run test            # Vitest unit & React Testing Library suite
npm run test:coverage   # Coverage report (text + lcov)
npm run build           # Production Next.js build verification
npm audit --omit=dev --audit-level=high
```

## Coding Conventions

- **Modular Components:** Keep components focused and readable (target under 350 lines). Extract pure business logic into `src/lib/<domain>/` so it can be unit tested independently of React UI.
- **Validation & Safety:** Validate all Server Action inputs with shared Zod schemas in `src/lib/validation/`. Log unexpected server/RPC failures via `reportServerError` in `src/lib/logger.ts`.
- **Financial Integrity:** All IDR currency amounts are stored as integer `BIGINT` values in PostgreSQL, and all balance-mutating mutations must go through atomic Supabase RPCs rather than client-side arithmetic.
- **Tests With Changes:** Every new feature, refactor, or bugfix should include corresponding unit or component tests in `__tests__/`.

## Commit Style & Pull Requests

- Use **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `ci:`, `chore:`).
- Keep commits small, focused, and paired with their tests.
- Never commit `.env.local`, API keys, or Android signing keystores.
