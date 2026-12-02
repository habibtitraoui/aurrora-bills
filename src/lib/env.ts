/**
 * Server-side environment access with safe development fallbacks.
 *
 * In production every value that the app cannot invent is validated once, at
 * module load, and `validateEnvironment()` is called from `instrumentation.ts`
 * so a misconfigured deploy fails at start-up instead of at the first checkout.
 *
 * Validation deliberately lives in a function rather than at import time:
 * `appTimeZone` is imported by pure formatting helpers that unit tests exercise
 * without an environment, so importing this module must stay side-effect free.
 */

const isProduction = process.env.NODE_ENV === 'production';

function requiredInProduction(name: string, fallback: string): string {
  const value = process.env[name];
  if (value && value.length > 0) return value;
  if (isProduction) {
    throw new Error(`Missing required environment variable ${name}.`);
  }
  return fallback;
}

export const env = {
  isProduction,
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  authSecret: requiredInProduction(
    'AUTH_SECRET',
    'aurora-bills-dev-secret-change-me-please-aurora-bills-dev-secret',
  ),
  storageProvider: (process.env.STORAGE_PROVIDER ?? 'local') as 'local' | 'imagekit',
  imagekit: {
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY ?? '',
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY ?? '',
    folder: process.env.IMAGEKIT_FOLDER ?? '/aurora-bills',
  },
  smtp: {
    host: (process.env.SMTP_HOST ?? '').trim(),
    port: Number(process.env.SMTP_PORT ?? 587),
    user: (process.env.SMTP_USER ?? '').trim(),
    password: process.env.SMTP_PASSWORD ?? '',
    from: process.env.SMTP_FROM ?? 'Aurora Bills <no-reply@aurorabills.dz>',
    notificationEmail: process.env.NOTIFICATION_EMAIL ?? '',
  },
  poolMax: Number(process.env.DATABASE_POOL_MAX ?? 10),
};

export const appTimeZone = 'Africa/Algiers';

type ValidationResult = { problems: string[]; warnings: string[] };

/**
 * Checks the values a deploy cannot invent (URL format, secret strength, ports,
 * pool size) and flags values that are legal but almost certainly wrong.
 *
 * Returns the findings instead of throwing so the caller decides; `assertEnv`
 * throws and is what the server calls at start-up.
 */
export function validateEnvironment(): ValidationResult {
  const problems: string[] = [];
  const warnings: string[] = [];

  // Read process.env here (not the frozen `env` object) so the check reflects
  // the live process and stays testable.
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? env.siteUrl).replace(/\/$/, '');
  const authSecret = process.env.AUTH_SECRET ?? '';
  const smtpHost = (process.env.SMTP_HOST ?? env.smtp.host).trim();
  const smtpUser = (process.env.SMTP_USER ?? env.smtp.user).trim();
  const smtpPassword = process.env.SMTP_PASSWORD ?? env.smtp.password;
  const smtpPort = Number(process.env.SMTP_PORT ?? env.smtp.port);
  const storageProvider = process.env.STORAGE_PROVIDER ?? env.storageProvider;
  const imagekitKey = process.env.IMAGEKIT_PRIVATE_KEY ?? env.imagekit.privateKey;
  const poolMax = Number(process.env.DATABASE_POOL_MAX ?? env.poolMax);

  const databaseUrl = (process.env.DATABASE_URL ?? '').trim();
  if (!databaseUrl) {
    problems.push('DATABASE_URL is required (PostgreSQL connection string).');
  } else if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
    problems.push('DATABASE_URL must be a postgres:// or postgresql:// connection string.');
  }

  if (env.isProduction) {
    if (!/^https?:\/\/[^/]+/.test(siteUrl)) {
      problems.push('NEXT_PUBLIC_SITE_URL must be an absolute http(s) URL.');
    }
    if (siteUrl.startsWith('http://')) {
      warnings.push('NEXT_PUBLIC_SITE_URL uses http:// in production.');
    }
    if (/localhost|127\.0\.0\.1/.test(siteUrl)) {
      warnings.push('NEXT_PUBLIC_SITE_URL still points at localhost.');
    }
    if (authSecret.length < 32) {
      problems.push('AUTH_SECRET must be at least 32 characters (openssl rand -hex 32).');
    }
  }

  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    problems.push(`SMTP_PORT must be a port between 1 and 65535 (got ${process.env.SMTP_PORT}).`);
  }
  if (smtpHost && Boolean(smtpUser) !== Boolean(smtpPassword)) {
    warnings.push('SMTP_USER and SMTP_PASSWORD must be set together; e-mail sending will fail.');
  }

  if (storageProvider !== 'local' && storageProvider !== 'imagekit') {
    problems.push(`STORAGE_PROVIDER must be "local" or "imagekit" (got ${storageProvider}).`);
  }
  if (storageProvider === 'imagekit' && !imagekitKey) {
    warnings.push('STORAGE_PROVIDER=imagekit but IMAGEKIT_PRIVATE_KEY is empty; uploads use local disk.');
  }

  if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 100) {
    problems.push(`DATABASE_POOL_MAX must be an integer between 1 and 100 (got ${process.env.DATABASE_POOL_MAX}).`);
  }

  return { problems, warnings };
}

/** Throws when the environment cannot serve traffic correctly. */
export function assertEnv(): ValidationResult {
  const result = validateEnvironment();
  if (result.problems.length > 0) {
    throw new Error(`Invalid environment:\n- ${result.problems.join('\n- ')}`);
  }
  return result;
}
