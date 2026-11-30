'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, getToken, type OrderView } from '../../../lib/api';
import { page, card, button, error, ok, muted, link } from '../../../lib/ui';

type CodeResult = { pairingCode?: string; reconnecting?: boolean; alreadyLinked?: boolean };

export default function OrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [order, setOrder] = useState<OrderView | null>(null);
  const [pairingCode, setPairingCode] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [alreadyLinked, setAlreadyLinked] = useState(false);
  const [codeFailed, setCodeFailed] = useState(false);
  const [message, setMessage] = useState('');
  const requestedCode = useRef(false);

  const load = useCallback(async () => {
    const next = await api<OrderView>(`/api/orders/${id}`);
    setOrder(next);

    if (next.status === 'approved' && !next.linked && next.daysLeft > 0 && !requestedCode.current) {
      requestedCode.current = true;
      try {
        const result = await api<CodeResult>(`/api/orders/${id}/code`, { method: 'POST' });
        if (result.pairingCode) setPairingCode(result.pairingCode);
        if (result.alreadyLinked) setAlreadyLinked(true);
        else if (result.reconnecting) setReconnecting(true);
      } catch {
        setCodeFailed(true);
      }
    }
    return next;
  }, [id]);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    async function tick() {
      try {
        const next = await load();
        if (cancelled) return;
        const waiting =
          next.status === 'pending' ||
          (next.status === 'approved' && !next.linked && next.daysLeft > 0 && !alreadyLinked && !codeFailed);
        if (waiting) timer = setTimeout(tick, 5000);
      } catch {
        if (!cancelled) setMessage('Could not load this number. Log in again if this keeps happening.');
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [load, router]);

  return (
    <main style={page}>
      <h1>Number status</h1>
      {message && <p style={error}>{message}</p>}
      {!order && !message && <p style={muted}>Loading…</p>}

      {order && (
        <section style={card}>
          <p style={{ marginTop: 0, fontSize: '1.3rem', fontWeight: 700 }}>+{order.phoneNumber}</p>

          {order.status === 'pending' && (
            <>
              <p>Waiting for approval. This page refreshes every few seconds.</p>
              <p style={muted}>Keep this page open, or come back later from “My numbers”.</p>
            </>
          )}

          {order.status === 'rejected' && (
            <p style={error}>That payment was not approved. Renew with a new transfer reference.</p>
          )}

          {order.status === 'approved' && order.linked && (
            <>
              <p style={ok}>Connected. View-once messages sent to this number are captured.</p>
              <p style={muted}>{order.daysLeft} day{order.daysLeft === 1 ? '' : 's'} left on this plan.</p>
            </>
          )}

          {order.status === 'approved' && !order.linked && (
            <>
              <p style={muted}>{order.daysLeft} day{order.daysLeft === 1 ? '' : 's'} left on this plan.</p>
              {alreadyLinked ? (
                <p style={ok}>
                  This number is already connected under a newer plan.{' '}
                  <Link href="/orders" style={link}>See my numbers</Link>.
                </p>
              ) : pairingCode ? (
                <>
                  <p style={{ marginBottom: '0.25rem' }}>Your pairing code:</p>
                  <p style={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '0.15em', margin: '0.25rem 0' }}>
                    {pairingCode}
                  </p>
                  <p style={muted}>On the phone with that WhatsApp number:</p>
                  <ol style={{ paddingLeft: '1.2rem' }}>
                    <li>Open WhatsApp → Settings → Linked devices.</li>
                    <li>Tap “Link a device”.</li>
                    <li>Tap “Link with phone number instead”.</li>
                    <li>Enter the code above.</li>
                  </ol>
                  <p style={muted}>This page updates by itself once the phone connects.</p>
                </>
              ) : codeFailed ? (
                <>
                  <p style={error}>Could not generate a pairing code.</p>
                  <button style={button} type="button" onClick={() => window.location.reload()}>
                    Try again
                  </button>
                </>
              ) : reconnecting ? (
                <p style={muted}>Reconnecting your number… this page updates by itself.</p>
              ) : (
                <p style={muted}>Preparing your pairing code…</p>
              )}
            </>
          )}

          {order.daysLeft === 0 && order.status === 'approved' && (
            <p style={muted}>This plan has expired. Renew to reconnect without pairing again.</p>
          )}
        </section>
      )}

      {order && order.status !== 'pending' && (
        <div style={{ marginTop: '1.25rem' }}>
          <Link href={`/buy?renew=${order.id}`} style={{ textDecoration: 'none' }}>
            <span style={button}>{order.daysLeft === 0 ? 'Renew this number' : 'Renew early'}</span>
          </Link>
        </div>
      )}

      <p style={{ ...muted, marginTop: '1.5rem' }}>
        <Link href="/orders" style={link}>My numbers</Link> · <Link href="/buy" style={link}>Buy for another number</Link>
      </p>
    </main>
  );
}
