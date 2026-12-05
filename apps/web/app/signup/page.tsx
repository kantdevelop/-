'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/auth-shell';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError, setToken, setAccount } from '@/lib/api';

export default function Signup() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const data = await api<{ token: string; account: { id: string; email: string } }>(
        '/api/auth/signup',
        { method: 'POST', auth: false, body: { email, password } }
      );
      setToken(data.token);
      setAccount(data.account);
      router.push('/overview');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_input') {
        setMessage('Enter a valid email and a password of at least 8 characters.');
      } else if (err instanceof ApiError && err.code === 'email_taken') {
        setMessage('That email already has an account. Log in instead.');
      } else {
        setMessage('Something went wrong. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start deploying social media bots in minutes."
      panelMode="connect"
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            aria-describedby="password-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
          <p id="password-hint" className="m-0 text-xs text-muted-foreground">
            Use 8 characters or more.
          </p>
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </Button>

        {message && <Alert variant="destructive">{message}</Alert>}
      </form>
    </AuthShell>
  );
}
