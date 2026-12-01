'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError, setToken, setAccount } from '../../lib/api';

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
      router.push('/orders');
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
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden="true">VO</span>
          <span className="brand__name">View Once</span>
        </Link>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Log in to see your numbers and pairing codes.</p>

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          {message && <p className="form-error" role="alert">{message}</p>}
        </form>

        <p className="auth-foot">
          New here? <Link href="/signup" className="link">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
