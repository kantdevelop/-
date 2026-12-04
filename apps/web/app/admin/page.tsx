'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, Power, RefreshCw, X } from 'lucide-react';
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
  linked: boolean;
  accountEmail: string;
};

type Filter = 'all' | 'live' | 'pending' | 'approved' | 'rejected';

function stateOf(order: AdminOrder) {
  if (order.status === 'pending') {
    return { label: 'Pending', className: 'bg-amber-100 text-amber-800' };
  }
  if (order.status === 'rejected') {
    return { label: 'Rejected', className: 'bg-red-100 text-red-700' };
  }
  if (order.daysLeft <= 0) {
    return { label: 'Expired', className: 'bg-secondary text-muted-foreground' };
  }
  if (order.linked) {
    return { label: 'Live', className: 'bg-emerald-100 text-emerald-700' };
  }
  return { label: 'Approved', className: 'bg-primary/10 text-primary' };
}

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All orders' },
  { value: 'live', label: 'Live sessions' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' }
];

export default function Admin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load(secret = password) {
    const res = await fetch(`${BASE}/api/admin/orders`, {
      headers: { 'x-admin-password': secret }
    });
    if (res.status === 401) {
      router.replace('/');
      return false;
    }
    if (!res.ok) {
      setMessage('Could not load orders.');
      return false;
    }
    setOrders(await res.json());
    setMessage('');
    return true;
  }

  async function authenticate(event: FormEvent) {
    event.preventDefault();
    if (checking) return;
    setChecking(true);
    setMessage('');
    try {
      const res = await fetch(`${BASE}/api/admin/ping`, {
        headers: { 'x-admin-password': password }
      });
      if (!res.ok) {
        router.replace('/');
        return;
      }
      setAuthed(true);
      await load(password);
    } catch {
      setMessage('Could not reach the server. Try again.');
    } finally {
      setChecking(false);
    }
  }

  async function act(order: AdminOrder, action: 'approve' | 'reject') {
    setBusyId(order.id);
    setNotice('');
    setMessage('');
    try {
      const res = await fetch(`${BASE}/api/admin/orders/${order.id}/${action}`, {
        method: 'POST',
        headers: { 'x-admin-password': password }
      });
      if (res.status === 401) {
        router.replace('/');
        return;
      }
      if (!res.ok) {
        const error = (await res.json().catch(() => ({}))).error;
        setMessage(
          error === 'number_active'
            ? 'That number is now held by another order.'
            : 'Could not update that order.'
        );
        return;
      }
      const loaded = await load();
      if (loaded) {
        setNotice(
          action === 'approve' ? `Approved +${order.phoneNumber}.` : `Rejected +${order.phoneNumber}.`
        );
      }
    } finally {
      setBusyId('');
    }
  }

  async function terminate(order: AdminOrder) {
    if (!window.confirm(`End the subscription for +${order.phoneNumber}? The bot will be unlinked immediately.`)) {
      return;
    }
    setBusyId(order.id);
    setNotice('');
    setMessage('');
    try {
      const res = await fetch(`${BASE}/api/admin/orders/${order.id}/terminate`, {
        method: 'POST',
        headers: { 'x-admin-password': password }
      });
      if (res.status === 401) {
        router.replace('/');
        return;
      }
      if (!res.ok) {
        setMessage('Could not terminate that subscription.');
        return;
      }
      const loaded = await load();
      if (loaded) setNotice(`Subscription ended for +${order.phoneNumber}.`);
    } finally {
      setBusyId('');
    }
  }

  if (!authed) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur-sm">
        <form
          onSubmit={authenticate}
          className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
        >
          <h1 className="font-heading text-xl font-semibold">Admin access</h1>
          <p className="mt-1 mb-0 text-sm text-muted-foreground">
            Enter the admin password to open the dashboard.
          </p>

          <Label htmlFor="admin-password" className="mt-5">
            Password
          </Label>
          <Input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="off"
            autoFocus
            required
          />

          {message && <p className="mt-2 mb-0 text-sm text-red-700">{message}</p>}

          <Button type="submit" className="mt-5 w-full" disabled={checking}>
            {checking && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {checking ? 'Validating password…' : 'Open dashboard'}
          </Button>
        </form>
      </div>
    );
  }

  const rows = (orders ?? []).filter((order) => {
    if (filter === 'all') return true;
    if (filter === 'live') return order.status === 'approved' && order.daysLeft > 0 && order.linked;
    return order.status === filter;
  });

  return (
    <>
      <PageHeader
        title="Admin"
        description="Live sessions, payment approvals and active subscriptions."
      />

      {message && (
        <Alert variant="destructive" className="mt-4">
          {message}
        </Alert>
      )}

      {notice && (
        <Alert className="mt-4 border-emerald-200 bg-emerald-50 text-emerald-800">{notice}</Alert>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Label htmlFor="filter" className="sr-only">
          Filter by status
        </Label>
        <select
          id="filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
          className="h-11 rounded-lg border border-input bg-card px-3 text-sm"
        >
          {filters.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <p className="m-0 text-sm text-muted-foreground">
          {rows.length} order{rows.length === 1 ? '' : 's'}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={busyId !== ''}
          onClick={() => load()}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {orders === null && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}

      {orders !== null && rows.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">No orders match this filter.</p>
      )}

      {rows.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Number</th>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Linked</th>
                <th className="px-4 py-3 font-medium">Days left</th>
                <th className="px-4 py-3 font-medium">Expires</th>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => {
                const state = stateOf(order);
                const pending = order.status === 'pending';
                const canTerminate = order.status === 'approved' && order.daysLeft > 0;
                const busy = busyId === order.id;

                return (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium tabular-nums">+{order.phoneNumber}</td>
                    <td className="max-w-[200px] break-all px-4 py-3 text-muted-foreground">
                      {order.accountEmail}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${state.className}`}
                      >
                        {state.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{order.linked ? 'Yes' : '—'}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {order.status === 'approved' ? order.daysLeft : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {order.expiresAt ? new Date(order.expiresAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="max-w-[140px] break-all px-4 py-3 text-muted-foreground">
                      {order.reference}
                    </td>
                    <td className="px-4 py-3 tabular-nums">₦{order.amount.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={!pending || busy}
                          onClick={() => act(order, 'approve')}
                        >
                          <Check className="size-4" aria-hidden="true" />
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={!pending || busy}
                          onClick={() => act(order, 'reject')}
                        >
                          <X className="size-4" aria-hidden="true" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={!canTerminate || busy}
                          onClick={() => terminate(order)}
                        >
                          <Power className="size-4" aria-hidden="true" />
                          Terminate
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
