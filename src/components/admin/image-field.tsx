'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { cn } from '@/lib/utils';

type LibraryImage = { url: string; name: string };

/** Image URL field with upload, media-library picker and live preview. */
export function ImageField({
  label,
  value,
  onChange,
  library = [],
  hint,
  aspect = 'aspect-[2/3]',
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  library?: LibraryImage[];
  hint?: string;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(60_000),
      });
      const data = (await response.json()) as { ok?: boolean; url?: string; error?: string };
      if (!response.ok || !data.ok || !data.url) {
        setError(data.error === 'TOO_LARGE' ? adminDict.upload.tooLarge : adminDict.upload.failed);
        return;
      }
      onChange(data.url);
    } catch {
      setError(adminDict.upload.failed);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className="admin-label">{label}</span>
      <div className="flex gap-3">
        <div
          className={cn(
            'relative w-24 shrink-0 overflow-hidden rounded-xs border border-border-subtle bg-void',
            aspect,
          )}
        >
          {value ? (
            <Image src={value} alt="" fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-gold/30">
              <ImagePlus className="size-5" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="admin-input text-[0.75rem]"
            dir="ltr"
            placeholder="/uploads/..."
            aria-label={label}
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-8 items-center gap-1 rounded-xs border border-border-subtle px-2.5 text-[0.7rem] text-ivory hover:border-gold/40 disabled:opacity-50"
            >
              {uploading ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
              {uploading ? adminDict.common.uploading : adminDict.upload.title}
            </button>
            {library.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowLibrary((open) => !open)}
                className="inline-flex h-8 items-center gap-1 rounded-xs border border-border-subtle px-2.5 text-[0.7rem] text-ivory hover:border-gold/40"
              >
                {adminDict.upload.chooseExisting}
              </button>
            ) : null}
            {value ? (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex h-8 items-center gap-1 rounded-xs border border-border-subtle px-2.5 text-[0.7rem] text-[#ffb3ad] hover:border-crimson/50"
              >
                <Trash2 className="size-3" />
                {adminDict.common.remove}
              </button>
            ) : null}
          </div>
          {hint ? <p className="text-[0.65rem] text-smoke">{hint}</p> : null}
          {error ? <p className="text-[0.65rem] text-[#ffb3ad]">{error}</p> : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = '';
        }}
      />

      {showLibrary ? (
        <div className="mt-2 grid max-h-56 grid-cols-4 gap-2 overflow-y-auto rounded-xs border border-border-subtle p-2">
          {library.map((image) => (
            <button
              key={image.url}
              type="button"
              onClick={() => {
                onChange(image.url);
                setShowLibrary(false);
              }}
              className="relative aspect-[2/3] overflow-hidden rounded-xs border border-transparent hover:border-gold/60"
            >
              <Image src={image.url} alt={image.name} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
