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

export default function Login() {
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
        '/api/auth/login',
        { method: 'POST', auth: false, body: { email, password } }
      );
      setToken(data.token);
      setAccount(data.account);
      router.push('/overview');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_credentials') {
        setMessage('Wrong email or password.');
      } else if (err instanceof ApiError && err.code === 'rate_limited') {
        setMessage('Too many attempts. Wait a minute and try again.');
      } else {
        setMessage('Something went wrong. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to your Bot_marketplace account."
      reversed
      panelMode="dispatch"
      footer={
        <>
          New here?{' '}
          <Link href="/signup" className="font-medium text-primary">
            Create an account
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
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </Button>

        {message && <Alert variant="destructive">{message}</Alert>}
      </form>
    </AuthShell>
  );
}
