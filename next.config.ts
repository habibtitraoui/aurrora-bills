import type { NextConfig } from 'next';

/**
 * Content-Security-Policy.
 *
 * `'unsafe-inline'` is required for `style-src` because React sets inline
 * `style` attributes, and for `script-src` because Next.js bootstraps hydration
 * with inline scripts; a nonce-based policy would need proxy-side nonce
 * injection on every request, which conflicts with the ISR caching enabled for
 * the public pages. `'unsafe-eval'` is dev-only (React Refresh).
 *
 * Everything else is locked to the origin: the site loads no third-party
 * scripts, fonts are self-hosted, and outbound images come from ImageKit.
 */
function contentSecurityPolicy(isProduction: boolean): string {
  const scriptSrc = isProduction
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://ik.imagekit.io https://*.imagekit.io",
    "font-src 'self' data:",
    "connect-src 'self' https://ik.imagekit.io https://*.imagekit.io",
    "media-src 'self'",
    "manifest-src 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'ik.imagekit.io' },
      { protocol: 'https', hostname: '**.imagekit.io' },
    ],
  },
  serverExternalPackages: ['@react-pdf/renderer', 'nodemailer'],
  poweredByHeader: false,
  async headers() {
    const isProduction = process.env.NODE_ENV === 'production';
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: contentSecurityPolicy(isProduction) },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    ];

    // HSTS is only meaningful (and only safe to send) over HTTPS.
    if (isProduction) {
      securityHeaders.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
      });
    }

    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
