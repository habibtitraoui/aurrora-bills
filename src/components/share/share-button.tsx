'use client';

import { useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ShareButton({
  title,
  label,
  copiedLabel,
  path,
}: {
  title: string;
  label: string;
  copiedLabel: string;
  path: string;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled the share sheet */
    }
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={share} aria-live="polite">
      {copied ? <Check aria-hidden /> : <Share2 aria-hidden />}
      {copied ? copiedLabel : label}
      <Link2 className="sr-only" aria-hidden />
    </Button>
  );
}
