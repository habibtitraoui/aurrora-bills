/**
 * Minimal structured logger.
 *
 * One JSON object per line so a platform log drain (Vercel, Datadog, Loki) can
 * index it without a parser. Every entry carries a `requestId` when the caller
 * has one, plus the area/context that produced it.
 *
 * Privacy rules (enforced by the call sites, documented here):
 *   - never log passwords, session cookies, order access tokens or full e-mails;
 *   - e-mail addresses are masked by `maskEmail` before they reach a log line;
 *   - customer notes/addresses are logged only as lengths, never as content.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogContext = {
  requestId?: string;
  route?: string;
  method?: string;
  status?: number;
  durationMs?: number;
  [key: string]: unknown;
};

type LogEntry = {
  level: LogLevel;
  msg: string;
  time: string;
  [key: string]: unknown;
};

const LEVEL_WEIGHT: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minLevel(): LogLevel {
  const configured = process.env.LOG_LEVEL as LogLevel | undefined;
  if (configured && configured in LEVEL_WEIGHT) return configured;
  return process.env.NODE_ENV === 'production' ? 'info' : 'debug';
}

/** Redacts obvious secrets if a caller ever passes an object through. */
const SECRET_KEY = /(password|secret|token|cookie|authorization|apikey|api_key)/i;

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[deep]';
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitize(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SECRET_KEY.test(key) ? '[redacted]' : sanitize(item, depth + 1);
  }
  return out;
}

function emit(level: LogLevel, msg: string, context: LogContext = {}) {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[minLevel()]) return;

  const entry: LogEntry = {
    level,
    msg,
    time: new Date().toISOString(),
    ...(sanitize(context) as Record<string, unknown>),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (msg: string, context?: LogContext) => emit('debug', msg, context),
  info: (msg: string, context?: LogContext) => emit('info', msg, context),
  warn: (msg: string, context?: LogContext) => emit('warn', msg, context),
  error: (msg: string, error?: unknown, context?: LogContext) =>
    emit('error', msg, { ...context, error: error === undefined ? undefined : sanitize(error) }),
};

/** `someone@example.com` → `s***@example.com`, so support can still match a domain. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!domain) return '[invalid]';
  const head = local.slice(0, 1);
  return `${head}${local.length > 1 ? '***' : ''}@${domain}`;
}

/** `+213555123456` → `+2135****56` (keeps the country/prefix for triage). */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (phone.length <= 8) return `${phone.slice(0, 2)}****`;
  return `${phone.slice(0, 6)}****${phone.slice(-2)}`;
}
