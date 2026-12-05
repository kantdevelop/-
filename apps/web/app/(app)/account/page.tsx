'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogOut } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { api, getAccount, getToken, logout, type OrderView } from '@/lib/api';

export default function Account() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setEmail(getAccount()?.email ?? '');
    api<OrderView[]>('/api/orders')
      .then(setOrders)
      .catch(() => setMessage('Could not load your plans.'));
  }, [router]);

  const active = orders.filter((order) => order.status === 'approved' && order.daysLeft > 0);
  const since = orders.length
    ? new Date(
        orders.reduce((oldest, order) => (order.createdAt < oldest ? order.createdAt : oldest), orders[0].createdAt)
      ).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : '—';

  function signOut() {
    logout();
    router.replace('/login');
  }

  return (
    <>
      <PageHeader title="Account" description="Your login and subscription summary." />

      {message && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-muted-foreground">Login details</h2>
          <p className="m-0 text-xs text-muted-foreground">Email</p>
          <p className="mt-1 mb-0 font-medium break-all">{email || '—'}</p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-muted-foreground">Subscriptions</h2>
          <div className="flex gap-8">
            <div>
              <p className="m-0 text-xs text-muted-foreground">Active</p>
              <p className="mt-1 mb-0 font-heading text-2xl font-semibold tabular-nums">{active.length}</p>
            </div>
            <div>
              <p className="m-0 text-xs text-muted-foreground">Customer since</p>
              <p className="mt-1 mb-0 text-sm font-medium">{since}</p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" render={<Link href="/orders" />}>
          My Bots
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
        <Button variant="outline" render={<Link href="/buy" />}>
          Get a Bot
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
        <Button variant="ghost" className="text-destructive sm:ml-auto" onClick={signOut}>
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </Button>
      </div>
    </>
  );
}
