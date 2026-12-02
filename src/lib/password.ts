import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Password hashing with scrypt and a per-password random salt.
 * Kept free of framework imports so scripts (seed, CLI) can use it too.
 */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algorithm, salt, key] = stored.split(':');
  if (algorithm !== 'scrypt' || !salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  return derived.length === keyBuffer.length && timingSafeEqual(derived, keyBuffer);
}
