'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { BASE } from '../../lib/api';
import { page, card, label, input, button, error, muted, link } from '../../lib/ui';

type AdminOrder = {
  id: string;
  phoneNumber: string;
  reference: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt: string | null;
  expiresAt: string | null;
  daysLeft: number;
  accountEmail: string;
};

const tabs = ['pending', 'approved', 'rejected'] as const;
type Tab = (typeof tabs)[number];

export default function Admin() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>('pending');
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load(status: Tab, secret = password) {
    const res = await fetch(`${BASE}/api/admin/orders?status=${status}`, {
      headers: { 'x-admin-password': secret }
    });
    if (res.status === 401) {
      setMessage('Wrong password.');
      setAuthed(false);
      return false;
    }
    if (!res.ok) {
      setMessage('Could not load orders.');
      return false;
    }
    setOrders(await res.json());
    setMessage('');
    setAuthed(true);
    return true;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    load(tab);
  }

  function selectTab(next: Tab) {
    setTab(next);
    if (authed) load(next);
  }

  async function act(order: AdminOrder, action: 'approve' | 'reject') {
    setBusyId(order.id);
    try {
      const res = await fetch(`${BASE}/api/admin/orders/${order.id}/${action}`, {
        method: 'POST',
        headers: { 'x-admin-password': password }
      });
      if (res.status === 401) {
        setMessage('Wrong password.');
        setAuthed(false);
        return;
      }
      const failure = res.ok
        ? ''
        : res.status === 409
          ? ((await res.json().catch(() => ({}))).error === 'number_active'
              ? 'That number is now held by another order.'
              : 'This order is no longer pending. The list has been refreshed.')
          : 'Could not update the order.';
      const loaded = await load(tab);
      if (loaded && failure) setMessage(failure);
    } finally {
      setBusyId('');
    }
  }

  const money = (value: number) => `₦${value.toLocaleString()}`;

  return (
    <main style={page}>
      <h1>Admin</h1>
      <p style={muted}>Approvals only. The password stays in this tab; it is never stored.</p>

      <form onSubmit={submit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 16rem' }}>
          <label style={label} htmlFor="admin-password">Admin password</label>
          <input
            id="admin-password"
            style={input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            required
          />
        </div>
        <button style={{ ...button, marginTop: 0 }} type="submit">Load</button>
      </form>

      {message && <p style={error}>{message}</p>}

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => selectTab(name)}
            style={{
              ...button,
              marginTop: 0,
              background: tab === name ? '#6d28d9' : '#f2ebff',
              color: tab === name ? '#fff' : '#3b0f6f'
            }}
          >
            {name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {orders === null && authed && <p style={muted}>Loading…</p>}
      {orders?.length === 0 && <p style={muted}>Nothing in this tab.</p>}

      {orders?.map((order) => (
        <section key={order.id} style={{ ...card, marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <strong>+{order.phoneNumber}</strong>
            <span style={muted}>{money(order.amount)}</span>
          </div>
          <p style={{ margin: '0.4rem 0' }}>{order.accountEmail}</p>
          <p style={{ margin: '0.4rem 0' }}>
            Ref: <strong>{order.reference}</strong>
          </p>
          <p style={{ ...muted, margin: '0.4rem 0' }}>
            Created {new Date(order.createdAt).toLocaleString()}
            {order.approvedAt ? ` · approved ${new Date(order.approvedAt).toLocaleString()}` : ''}
            {order.status === 'approved' ? ` · ${order.daysLeft} day${order.daysLeft === 1 ? '' : 's'} left` : ''}
          </p>

          {order.status === 'pending' && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                style={{ ...button, marginTop: '0.5rem' }}
                disabled={busyId === order.id}
                onClick={() => act(order, 'approve')}
              >
                Approve
              </button>
              <button
                type="button"
                style={{ ...button, marginTop: '0.5rem', background: '#f2ebff', color: '#3b0f6f' }}
                disabled={busyId === order.id}
                onClick={() => act(order, 'reject')}
              >
                Reject
              </button>
            </div>
          )}
        </section>
      ))}

      <p style={{ ...muted, marginTop: '1.5rem' }}>
        <Link href="/" style={link}>Home</Link>
      </p>
    </main>
  );
}
