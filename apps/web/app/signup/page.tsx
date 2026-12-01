'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { narrow, label, input, button, error, muted, link } from '../../lib/ui';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api('/api/auth/signup', { method: 'POST', auth: false, body: { email, password } });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_input') {
        setMessage('Enter a valid email and a password of at least 8 characters.');
      } else if (err instanceof ApiError && err.code === 'mail_failed') {
        setMessage('We could not send the verification email. Try again in a moment.');
      } else {
        setMessage('Something went wrong. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main style={narrow}>
        <h1>Check your email</h1>
        <p>We sent a verification link to <strong>{email}</strong>. Open it to finish setting up your account.</p>
        <p style={muted}>Nothing after a few minutes? Check spam, then <Link href="/login" style={link}>log in</Link> and resend it.</p>
      </main>
    );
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
