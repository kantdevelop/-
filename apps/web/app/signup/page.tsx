'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError, setToken, setAccount } from '../../lib/api';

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
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden="true">VO</span>
          <span className="brand__name">View Once</span>
        </Link>

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-sub">One account, as many numbers as you want to unlock.</p>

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
              autoComplete="new-password"
              placeholder="At least 8 characters"
              aria-describedby="password-hint"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            <p className="hint" id="password-hint">Use 8 characters or more.</p>
          </div>

          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
          {message && <p className="form-error" role="alert">{message}</p>}
        </form>

        <p className="auth-foot">
          Already have an account? <Link href="/login" className="link">Log in</Link>
        </p>
      </section>
    </main>
  );
}
