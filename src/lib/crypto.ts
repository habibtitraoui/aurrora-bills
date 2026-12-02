import { createHash, randomBytes } from 'node:crypto';

/**
 * Server-only crypto helpers.
 *
 * These live apart from `lib/utils.ts` on purpose: `utils.ts` is imported by
 * client components (Button, SiteHeader, CartView …), and pulling `node:crypto`
 * into that graph made the bundler ship a ~471 KB crypto polyfill to every
 * visitor. Nothing in this file may be imported from a `'use client'` module.
 */

export function generateToken(bytes = 24): string {
  return randomBytes(bytes).toString('hex');
}

export function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}
