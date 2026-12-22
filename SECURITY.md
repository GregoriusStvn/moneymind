# Security Policy

## Supported Versions

Security fixes are applied to the latest commit on the `main` branch and published automatically to the production web deployment.

| Version | Supported |
| ------- | --------- |
| `main` (latest) | Yes |
| Older releases | No |

## Reporting a Vulnerability

If you discover a security issue in MoneyMind (such as an authentication bypass, Row Level Security misconfiguration, injection flaw, or vulnerable dependency):

1. **Do not** open a public GitHub issue with exploit details.
2. Report it privately using GitHub Security Advisories (**Security → Advisories → Report a vulnerability**) on [`GregoriusStvn/moneymind`](https://github.com/GregoriusStvn/moneymind/security).
3. Include steps to reproduce, the affected route or SQL policy, and any suggested remediation.

Reports are reviewed promptly and acknowledged within 72 hours.

## Security Architecture Highlights

- **Database Row Level Security (RLS):** Every user-owned table (`profiles`, `wallets`, `categories`, `transactions`, `budgets`, `savings_goals`, `debts`, `savings_contributions`, `debt_payments`) enforces `auth.uid() = user_id` in PostgreSQL.
- **Atomic Financial RPCs:** Balance-affecting operations execute inside PostgreSQL `SECURITY DEFINER` RPCs that verify `auth.uid()` ownership and perform debit/credit changes atomically.
- **Server-Side Input Validation:** All Server Actions validate payloads via strict Zod schemas (`src/lib/validation/`) before calling Supabase, and auth redirect URLs are sanitized against open redirects.
- **Spreadsheet Export Hardening:** CSV exports neutralize leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) to prevent spreadsheet formula injection, and Excel exports use `write-excel-file` with explicit cell types.
- **Structured Log Redaction:** Server-side Pino logs automatically redact sensitive keys (`password`, `token`, `authorization`, `cookie`, `apikey`).
- **HTTP Security Headers & Dependency Hygiene:** `next.config.ts` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. GitHub Actions runs `npm audit --omit=dev --audit-level=high`, and Dependabot checks dependencies weekly.
