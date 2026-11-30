'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '../../lib/api';
import { narrow, label, input, button, error, muted, link } from '../../lib/ui';

export default function Reset() {
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    setToken(new URLSearchParams(window.location.search).get('token'));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setMessage('The two passwords do not match.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await api('/api/auth/reset', { method: 'POST', auth: false, body: { token, password } });
      router.push('/login');
    } catch (err) {
      setMessage(
        err instanceof ApiError && err.code === 'invalid_input'
          ? 'Use a password of at least 8 characters.'
          : 'This reset link is invalid or has expired.'
      );
    } finally {
      setBusy(false);
    }
  }

  if (token === undefined) {
    return (
      <main style={narrow}>
        <h1>Choose a new password</h1>
        <p style={muted}>Checking your link…</p>
      </main>
    );
  }

  if (token === null) {
    return (
      <main style={narrow}>
        <h1>Choose a new password</h1>
        <p style={error}>This link is missing its token.</p>
        <p><Link href="/forgot" style={link}>Request a new link</Link></p>
      </main>
    );
  }

  return (
    <main style={narrow}>
      <h1>Choose a new password</h1>
      <form onSubmit={submit}>
        <label style={label} htmlFor="password">New password</label>
        <input id="password" style={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />

        <label style={label} htmlFor="confirm">Repeat password</label>
        <input id="confirm" style={input} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />

        <button style={button} type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        {message && <p style={error}>{message}</p>}
        <p style={muted}><Link href="/login" style={link}>Back to login</Link></p>
      </form>
    </main>
  );
}
