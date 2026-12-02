'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type GalleryImage = { id: string; url: string; alt: string | null; kind: string };

export function BookGallery({
  coverUrl,
  title,
  images,
  galleryLabel,
}: {
  coverUrl: string | null;
  title: string;
  images: GalleryImage[];
  galleryLabel: string;
}) {
  const all = [
    ...(coverUrl ? [{ id: 'cover', url: coverUrl, altText: title, kind: 'COVER' }] : []),
    ...images
      .filter((image) => image.url !== coverUrl && image.kind !== 'SAMPLE')
      .map((image) => ({ ...image, altText: image.alt ?? title })),
  ];
  const [active, setActive] = useState(all[0]);

  if (!all.length) {
    return (
      <div className="cover-frame flex aspect-[2/3] items-center justify-center bg-gradient-to-br from-burgundy-deep to-void text-center font-display text-xl text-gold/70">
        {title}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="cover-frame relative aspect-[2/3]">
        {active ? (
          <Image
            src={active.url}
            alt={active.altText ?? title}
            fill
            priority
            sizes="(max-width: 1024px) 90vw, 40vw"
            className="object-cover"
          />
        ) : null}
      </div>

      {all.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label={galleryLabel}>
          {all.map((image) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(image)}
              className={cn(
                'relative h-20 w-14 shrink-0 overflow-hidden rounded-xs border transition-all',
                active?.id === image.id ? 'border-gold/70' : 'border-transparent opacity-60 hover:opacity-100',
              )}
              aria-label={image.altText ?? title}
              aria-pressed={active?.id === image.id}
            >
              <Image src={image.url} alt="" fill sizes="56px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
