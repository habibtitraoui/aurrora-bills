import type { ReactNode } from 'react';

/**
 * Top-level pass-through layout.
 *
 * The app has two identity shells, each of which owns its own `<html>` element:
 *   - `src/app/[locale]/layout.tsx` → public website (RTL/LTR per language)
 *   - `src/app/admin/**`            → admin dashboard (always Arabic / RTL)
 *
 * Keeping the root layout free of markup lets both shells set their own
 * `lang`/`dir` attributes without nesting two `<html>` elements.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
