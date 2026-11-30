'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError, setToken, setAccount } from '../../lib/api';
import { narrow, label, input, button, secondaryButton, error, ok, muted, link } from '../../lib/ui';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setNotice('');
    setNeedsVerify(false);
    try {
      const data = await api<{ token: string; account: { id: string; email: string } }>(
        '/api/auth/login',
        { method: 'POST', auth: false, body: { email, password } }
      );
      setToken(data.token);
      setAccount(data.account);
      router.push('/orders');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'verify') {
        setNeedsVerify(true);
        setMessage('Verify your email before logging in.');
      } else if (err instanceof ApiError && err.code === 'invalid_credentials') {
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

  async function resend() {
    setNotice('');
    try {
      await api('/api/auth/resend', { method: 'POST', auth: false, body: { email } });
      setNotice('If that address exists, a new link is on its way.');
    } catch {
      setNotice('Could not resend right now. Try again shortly.');
    }
  }

  return (
    <main style={narrow}>
      <h1>Log in</h1>
      <form onSubmit={submit}>
        <label style={label} htmlFor="email">Email</label>
        <input id="email" style={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label style={label} htmlFor="password">Password</label>
        <input id="password" style={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <button style={button} type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        {message && <p style={error}>{message}</p>}
        {notice && <p style={ok}>{notice}</p>}
        {needsVerify && (
          <button style={secondaryButton} type="button" onClick={resend}>Resend verification email</button>
        )}
      </form>
      <p style={muted}>
        <Link href="/forgot" style={link}>Forgot your password?</Link>
      </p>
      <p style={muted}>New here? <Link href="/signup" style={link}>Create an account</Link>.</p>
    </main>
  );
}
