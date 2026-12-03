export interface DbErrorLike {
  code?: string | null;
  message?: string | null;
}

export function isPermissionDeniedError(message?: string | null, code?: string | null): boolean {
  if (code === "42501") return true;
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("permission denied") || lower.includes("insufficient_privilege");
}

export function formatDbError(
  error: DbErrorLike | null | undefined,
  fallback = "Terjadi kesalahan saat memproses data."
): string {
  if (!error) return fallback;
  const msg = error.message ?? "";
  if (isPermissionDeniedError(msg, error.code)) {
    return "Akses database ditolak (permission denied). Jalankan migrasi supabase/migrations/0003_grant_authenticated_permissions.sql di Supabase SQL Editor.";
  }
  if (error.code === "22P02") {
    return "Format data atau ID tidak valid.";
  }
  if (error.code === "23505") {
    return "Data dengan kombinasi yang sama sudah ada.";
  }
  if (error.code === "23503") {
    return fallback;
  }
  return msg || fallback;
}

export function getJakartaDateParts(date = new Date()): {
  year: number;
  month: number;
  day: number;
  monthPrefix: string;
  todayISO: string;
} {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

  const [yStr, mStr, dStr] = formatted.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  return {
    year,
    month,
    day,
    monthPrefix: `${yStr}-${mStr}`,
    todayISO: formatted,
  };
}

export async function fetchAllSupabaseRows<T>(
  queryPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: DbErrorLike | null }>,
  pageSize = 1000,
  maxPages = 20
): Promise<{ data: T[]; error: DbErrorLike | null }> {
  const rows: T[] = [];

  for (let page = 0; page < maxPages; page++) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await queryPage(from, to);

    if (error) {
      return { data: rows, error };
    }

    const batch = data ?? [];
    rows.push(...batch);

    if (batch.length < pageSize) {
      break;
    }
  }

  return { data: rows, error: null };
}
