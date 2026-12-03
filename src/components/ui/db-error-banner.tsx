import React from "react";
import { AlertCircle } from "lucide-react";
import { isPermissionDeniedError } from "@/lib/supabase/queries";

export interface DbQueryIssue {
  source: string;
  message: string;
}

interface DbErrorBannerProps {
  issues: Array<DbQueryIssue | null | undefined>;
  className?: string;
}

export function DbErrorBanner({ issues, className }: DbErrorBannerProps) {
  const activeIssues = issues.filter(
    (item): item is DbQueryIssue => Boolean(item && item.message.trim().length > 0)
  );

  if (activeIssues.length === 0) return null;

  const hasPermissionError = activeIssues.some((item) =>
    isPermissionDeniedError(item.message)
  );

  return (
    <div
      role="alert"
      className={`rounded-2xl border border-expense-border bg-expense-bg px-4 py-3 text-sm text-expense ${className ?? ""}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="font-medium">
            {hasPermissionError
              ? "Izin akses database belum aktif untuk akun ini"
              : "Sebagian data gagal dimuat dari database"}
          </p>
          {hasPermissionError && (
            <p className="text-xs leading-5">
              Jalankan file migrasi{" "}
              <code className="rounded bg-surface/70 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                supabase/migrations/0003_grant_authenticated_permissions.sql
              </code>{" "}
              di Supabase SQL Editor untuk memberikan izin tabel dan fungsi ke role{" "}
              <code className="rounded bg-surface/70 px-1 py-0.5 font-mono text-[11px] text-foreground">
                authenticated
              </code>
              .
            </p>
          )}
          <ul className="list-disc pl-4 text-xs space-y-0.5">
            {activeIssues.map((issue, idx) => (
              <li key={`${issue.source}-${idx}`}>
                <span className="font-medium">{issue.source}:</span> {issue.message}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
