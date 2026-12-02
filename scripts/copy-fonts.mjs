/**
 * Copies the self-hosted font files into `public/fonts` so the app can serve
 * them with `next/font/local` (no runtime dependency on Google Fonts).
 *
 * Run with `npm run fonts` (also runs automatically before `dev`/`build`).
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'public', 'fonts');

const files = [
  // Arabic display + body (Amiri): literary serif that renders Arabic beautifully.
  ['@fontsource/amiri/files/amiri-arabic-400-normal.woff2', 'amiri-arabic-400.woff2'],
  ['@fontsource/amiri/files/amiri-arabic-700-normal.woff2', 'amiri-arabic-700.woff2'],
  ['@fontsource/amiri/files/amiri-latin-400-normal.woff2', 'amiri-latin-400.woff2'],
  ['@fontsource/amiri/files/amiri-latin-700-normal.woff2', 'amiri-latin-700.woff2'],
  // Arabic UI text (IBM Plex Sans Arabic): highly readable at small sizes.
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2', 'plex-arabic-400.woff2'],
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2', 'plex-arabic-500.woff2'],
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2', 'plex-arabic-600.woff2'],
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-400-normal.woff2', 'plex-latin-400.woff2'],
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-500-normal.woff2', 'plex-latin-500.woff2'],
  ['@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-600-normal.woff2', 'plex-latin-600.woff2'],
  // Latin editorial display (Cormorant Garamond) used for French/English headings.
  ['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2', 'cormorant-400.woff2'],
  ['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2', 'cormorant-500.woff2'],
  ['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2', 'cormorant-600.woff2'],
  ['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2', 'cormorant-700.woff2'],
  // Latin UI text (Inter).
  ['@fontsource/inter/files/inter-latin-400-normal.woff2', 'inter-400.woff2'],
  ['@fontsource/inter/files/inter-latin-500-normal.woff2', 'inter-500.woff2'],
  ['@fontsource/inter/files/inter-latin-600-normal.woff2', 'inter-600.woff2'],
];

mkdirSync(target, { recursive: true });

let copied = 0;
for (const [source, name] of files) {
  const from = join(root, 'node_modules', source);
  if (!existsSync(from)) {
    console.warn(`[fonts] missing ${source} — run npm install first`);
    continue;
  }
  copyFileSync(from, join(target, name));
  copied += 1;
}

console.log(`[fonts] copied ${copied}/${files.length} font files to public/fonts`);
