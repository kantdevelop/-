'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, getToken, type OrderView } from '../../../../lib/api';
import { page, card, button, error, ok, muted, link } from '../../../../lib/ui';

type QrResult = { qr?: string; connecting?: boolean; reconnecting?: boolean; alreadyLinked?: boolean };

export default function OrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [order, setOrder] = useState<OrderView | null>(null);
  const [qr, setQr] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [alreadyLinked, setAlreadyLinked] = useState(false);
  const [codeFailed, setCodeFailed] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const next = await api<OrderView>(`/api/orders/${id}`);
    setOrder(next);

    if (next.status === 'approved' && !next.linked && next.daysLeft > 0 && !alreadyLinked && !codeFailed) {
      try {
        const result = await api<QrResult>(`/api/orders/${id}/qr`, { method: 'POST' });
        if (result.qr) setQr(result.qr);
        if (result.alreadyLinked) setAlreadyLinked(true);
        else if (result.reconnecting) setReconnecting(true);
      } catch {
        setCodeFailed(true);
      }
    }
    return next;
  }, [id, alreadyLinked, codeFailed]);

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
              ) : qr ? (
                <>
                  <p style={{ marginBottom: '0.25rem' }}>Scan this with the phone that has that WhatsApp number:</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qr}
                    alt="WhatsApp pairing QR code"
                    width={320}
                    height={320}
                    style={{ display: 'block', margin: '0.5rem 0' }}
                  />
                  <ol style={{ paddingLeft: '1.2rem' }}>
                    <li>Open WhatsApp → Settings → Linked devices.</li>
                    <li>Tap “Link a device”.</li>
                    <li>Point the phone at this code.</li>
                  </ol>
                  <p style={muted}>The code refreshes by itself. This page updates once the phone connects.</p>
                </>
              ) : codeFailed ? (
                <>
                  <p style={error}>Could not generate a pairing QR.</p>
                  <button style={button} type="button" onClick={() => window.location.reload()}>
                    Try again
                  </button>
                </>
              ) : reconnecting ? (
                <p style={muted}>Reconnecting your number… this page updates by itself.</p>
              ) : (
                <p style={muted}>Preparing your pairing QR…</p>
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
