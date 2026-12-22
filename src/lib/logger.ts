import pino, { type Logger } from "pino";

export interface ErrorReporter {
  captureException: (error: unknown, context: Record<string, unknown>) => void;
}

const REDACT_PATHS = [
  "password",
  "newPassword",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "cookie",
  "anonKey",
  "apiKey",
  "*.password",
  "*.token",
  "*.authorization",
  "*.cookie",
];

function resolveLogLevel(): string {
  if (process.env.LOG_LEVEL) {
    return process.env.LOG_LEVEL;
  }
  return process.env.NODE_ENV === "test" ? "silent" : "info";
}

export const logger: Logger = pino({
  name: "moneymind",
  level: resolveLogLevel(),
  redact: {
    paths: REDACT_PATHS,
    censor: "[REDACTED]",
  },
  base: {
    env: process.env.NODE_ENV ?? "development",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

let customErrorReporter: ErrorReporter | null = null;

export function setErrorReporter(reporter: ErrorReporter | null): void {
  customErrorReporter = reporter;
}

export function normalizeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV === "production" ? undefined : error.stack,
    };
  }
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    return {
      code: typeof record.code === "string" ? record.code : undefined,
      message: typeof record.message === "string" ? record.message : "Unknown object error",
      details: typeof record.details === "string" ? record.details : undefined,
      hint: typeof record.hint === "string" ? record.hint : undefined,
    };
  }
  return { message: String(error) };
}

export function createActionLogger(
  action: string,
  context: Record<string, unknown> = {}
): Logger {
  return logger.child({ action, ...context });
}

export function reportServerError(
  action: string,
  error: unknown,
  context: Record<string, unknown> = {}
): void {
  const normalized = normalizeError(error);
  const payload = {
    action,
    ...context,
    err: normalized,
  };
  logger.error(payload, `Server error in ${action}`);

  if (customErrorReporter) {
    try {
      customErrorReporter.captureException(error, payload);
    } catch {
      // Never allow an external error sink to break application flow
    }
  }
}
