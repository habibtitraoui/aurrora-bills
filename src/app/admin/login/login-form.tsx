'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, Input, Label } from '@/components/ui/form';
import { adminDict } from '@/i18n/admin';
import { requestJson } from '@/lib/http-client';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const result = await requestJson<{ ok?: boolean; error?: string }>('/api/admin/login', {
      method: 'POST',
      body: { email, password },
    });

    if (!result.ok || !result.data?.ok) {
      const code = result.ok ? result.data?.error : result.error;
      setError(
        code === 'RATE_LIMITED'
          ? adminDict.auth.rateLimited
          : code === 'INACTIVE'
            ? adminDict.auth.inactive
            : code === 'INVALID'
              ? adminDict.auth.invalid
              : adminDict.auth.serverError,
      );
      setLoading(false);
      return;
    }

    router.replace('/admin');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="email">{adminDict.auth.email}</Label>
        <Input
          id="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="password">{adminDict.auth.password}</Label>
        <Input
          id="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <FieldError>{error}</FieldError>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" aria-hidden /> : <LockKeyhole aria-hidden />}
        {loading ? adminDict.auth.submitting : adminDict.auth.submit}
      </Button>
    </form>
  );
}
