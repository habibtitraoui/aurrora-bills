import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { logger } from '@/lib/logger';

export const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export type UploadResult = { ok: true; url: string } | { ok: false; error: 'TYPE' | 'TOO_LARGE' | 'FAILED' };

/**
 * Stores an uploaded image, re-encoding it to a web-friendly JPEG and
 * generating a `.thumb.jpg` next to it. Files land in `public/uploads`,
 * which is intentionally git-ignored (see README for durable storage options).
 */
export async function saveUpload(file: File): Promise<UploadResult> {
  if (!ALLOWED.has(file.type)) return { ok: false, error: 'TYPE' };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'TOO_LARGE' };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const image = sharp(buffer, { failOn: 'none' }).rotate();
    const metadata = await image.metadata();
    const width = Math.min(metadata.width ?? 1600, 1600);

    await mkdir(UPLOAD_DIR, { recursive: true });

    const name = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
    const full = `${name}.jpg`;
    await image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toFile(path.join(UPLOAD_DIR, full));

    await image
      .clone()
      .resize({ width: 480, withoutEnlargement: true })
      .jpeg({ quality: 75, progressive: true })
      .toFile(path.join(UPLOAD_DIR, `${name}.thumb.jpg`));

    return { ok: true, url: `/uploads/${full}` };
  } catch (error) {
    logger.error('image upload failed', error, { size: file.size, type: file.type });
    return { ok: false, error: 'FAILED' };
  }
}

export type LibraryImage = { url: string; name: string; size: number };

/** Lists the uploaded images newest first, plus the bundled artwork. */
export async function listLibraryImages(): Promise<LibraryImage[]> {
  const images: LibraryImage[] = [];

  try {
    const files = await readdir(UPLOAD_DIR);
    for (const file of files) {
      if (!file.endsWith('.jpg') || file.includes('.thumb.')) continue;
      images.push({ url: `/uploads/${file}`, name: file, size: 0 });
    }
  } catch {
    // No uploads directory yet.
  }

  const builtIn = path.join(process.cwd(), 'public', 'images');
  try {
    const files = await readdir(builtIn);
    for (const file of files.sort()) {
      if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
      images.push({ url: `/images/${file}`, name: file, size: 0 });
    }
  } catch {
    // Public images are always present in the repo.
  }

  return images;
}

export async function writePublicFile(relative: string, data: Buffer): Promise<string> {
  const target = path.join(process.cwd(), 'public', relative);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return `/${relative}`;
}
