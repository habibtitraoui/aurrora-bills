/**
 * Server-side environment access with safe development fallbacks.
 * In production the secrets must be provided by the hosting platform.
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
  authSecret: requiredInProduction('AUTH_SECRET', 'aurora-bills-dev-secret-change-me-please'),
  storageProvider: (process.env.STORAGE_PROVIDER ?? 'local') as 'local' | 'imagekit',
  imagekit: {
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY ?? '',
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY ?? '',
    folder: process.env.IMAGEKIT_FOLDER ?? '/aurora-bills',
  },
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    password: process.env.SMTP_PASSWORD ?? '',
    from: process.env.SMTP_FROM ?? 'Aurora Bills <no-reply@aurorabills.dz>',
    notificationEmail: process.env.NOTIFICATION_EMAIL ?? '',
  },
};

export const appTimeZone = 'Africa/Algiers';
