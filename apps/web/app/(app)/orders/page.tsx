'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, getToken, type OrderView } from '../../../lib/api';
import { page, card, button, error, muted, link } from '../../../lib/ui';

const statusText: Record<OrderView['status'], string> = {
  pending: 'Waiting for approval',
  approved: 'Approved',
  rejected: 'Rejected'
};

export default function Orders() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api<OrderView[]>('/api/orders').then(setOrders).catch(() => setMessage('Could not load your numbers.'));
  }, [router]);

  return (
    <main style={page}>
      <h1>My numbers</h1>
      <p style={muted}>Each number has its own plan and its own clock.</p>

      {message && <p style={error}>{message}</p>}
      {orders === null && !message && <p style={muted}>Loading…</p>}

      {orders?.length === 0 && (
        <section style={card}>
          <p style={{ marginTop: 0 }}>No numbers yet.</p>
          <Link href="/buy" style={{ textDecoration: 'none' }}>
            <span style={button}>Buy your first plan</span>
          </Link>
        </section>
      )}

      {orders?.map((order) => (
        <section key={order.id} style={{ ...card, marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link href={`/orders/${order.id}`} style={{ ...link, fontWeight: 700, fontSize: '1.15rem' }}>
              +{order.phoneNumber}
            </Link>
            <span style={{ ...muted, fontWeight: 600 }}>
              {statusText[order.status]}
              {order.linked ? ' · connected' : ''}
            </span>
          </div>
          <p style={{ ...muted, margin: '0.5rem 0' }}>
            {order.status === 'approved'
              ? order.daysLeft > 0
                ? `${order.daysLeft} day${order.daysLeft === 1 ? '' : 's'} left`
                : 'Expired'
              : order.status === 'rejected'
                ? 'Payment was not approved'
                : 'A person will confirm your transfer shortly'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link href={`/orders/${order.id}`} style={link}>Track / pair</Link>
            {order.status !== 'pending' && <Link href={`/buy?renew=${order.id}`} style={link}>Renew</Link>}
          </div>
        </section>
      ))}

      <div style={{ marginTop: '1.5rem' }}>
        <Link href="/buy" style={{ ...link, fontWeight: 600 }}>+ Buy for another number</Link>
      </div>
      <p style={{ ...muted, marginTop: '1.5rem' }}>
        <Link href="/market" style={link}>Plans</Link> · <Link href="/" style={link}>Home</Link>
      </p>
    </main>
  );
}
