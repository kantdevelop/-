'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError, setToken, setAccount } from '../../lib/api';
import { narrow, label, input, button, error, muted, link } from '../../lib/ui';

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
      router.push('/orders');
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
    <main style={narrow}>
      <h1>Create an account</h1>
      <form onSubmit={submit}>
        <label style={label} htmlFor="email">Email</label>
        <input id="email" style={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label style={label} htmlFor="password">Password</label>
        <input id="password" style={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
        <p style={muted}>At least 8 characters.</p>

        <button style={button} type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        {message && <p style={error}>{message}</p>}
      </form>
      <p style={muted}>Already have an account? <Link href="/login" style={link}>Log in</Link>.</p>
    </main>
  );
}
