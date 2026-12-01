'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { narrow, error, ok, muted, link } from '../../lib/ui';

export default function Verify() {
  const [state, setState] = useState<'checking' | 'ok' | 'bad'>('checking');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      setState('bad');
      return;
    }
    api('/api/auth/verify', { method: 'POST', auth: false, body: { token } })
      .then(() => setState('ok'))
      .catch(() => setState('bad'));
  }, []);

  return (
    <main style={narrow}>
      <h1>Email verification</h1>
      {state === 'checking' && <p style={muted}>Checking your link…</p>}
      {state === 'ok' && (
        <>
          <p style={ok}>Your email is verified.</p>
          <p><Link href="/login" style={link}>Log in to continue</Link>.</p>
        </>
      )}
      {state === 'bad' && (
        <>
          <p style={error}>This link is invalid or has expired.</p>
          <p style={muted}>
            Log in with your email and use “Resend verification email”, or <Link href="/signup" style={link}>sign up again</Link>.
          </p>
          <p><Link href="/login" style={link}>Go to login</Link></p>
        </>
      )}
    </main>
  );
}
