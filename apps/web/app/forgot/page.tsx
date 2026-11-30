'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { narrow, label, input, button, ok, muted, link } from '../../lib/ui';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api('/api/auth/forgot', { method: 'POST', auth: false, body: { email } });
    } catch {
      // The endpoint answers the same either way; a network failure still shows the neutral message.
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  return (
    <main style={narrow}>
      <h1>Forgot your password?</h1>
      {sent ? (
        <>
          <p style={ok}>If that address exists, a reset link is on its way.</p>
          <p style={muted}>Check spam too. The link is valid for one hour.</p>
          <p><Link href="/login" style={link}>Back to login</Link></p>
        </>
      ) : (
        <form onSubmit={submit}>
          <label style={label} htmlFor="email">Email</label>
          <input id="email" style={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button style={button} type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p style={muted}><Link href="/login" style={link}>Back to login</Link></p>
        </form>
      )}
    </main>
  );
}
