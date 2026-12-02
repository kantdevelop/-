'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BASE } from '@/lib/api';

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
    <>
      <PageHeader
        title="Admin"
        description="Approvals only. The password stays in this tab; it is never stored."
      />

      <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="admin-password">Admin password</Label>
          <Input
            id="admin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            required
          />
        </div>
        <Button type="submit" className="sm:w-auto">
          Load
        </Button>
      </form>

      {message && (
        <Alert variant="destructive" className="mt-4">
          {message}
        </Alert>
      )}

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Order status">
        {tabs.map((name) => (
          <Button
            key={name}
            type="button"
            size="sm"
            variant={tab === name ? 'default' : 'secondary'}
            aria-pressed={tab === name}
            onClick={() => selectTab(name)}
          >
            {name[0].toUpperCase() + name.slice(1)}
          </Button>
        ))}
      </div>

      {orders === null && authed && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {orders?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Nothing in this tab.</p>}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {orders?.map((order) => (
          <section key={order.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="m-0 font-heading text-lg font-semibold tabular-nums">+{order.phoneNumber}</p>
              <p className="m-0 text-sm font-medium">{money(order.amount)}</p>
            </div>

            <p className="mt-1 mb-0 break-all text-sm text-muted-foreground">{order.accountEmail}</p>

            <p className="mt-3 mb-0 text-sm">
              Ref: <strong className="break-all">{order.reference}</strong>
            </p>

            <p className="mt-2 mb-0 text-xs text-muted-foreground">
              Created {new Date(order.createdAt).toLocaleString()}
              {order.approvedAt ? ` · approved ${new Date(order.approvedAt).toLocaleString()}` : ''}
              {order.status === 'approved'
                ? ` · ${order.daysLeft} day${order.daysLeft === 1 ? '' : 's'} left`
                : ''}
            </p>

            {order.status === 'pending' && (
              <div className="mt-4 flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={busyId === order.id}
                  onClick={() => act(order, 'approve')}
                >
                  <Check className="size-4" aria-hidden="true" />
                  Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busyId === order.id}
                  onClick={() => act(order, 'reject')}
                >
                  <X className="size-4" aria-hidden="true" />
                  Reject
                </Button>
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
