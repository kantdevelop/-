'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Smartphone } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { StatusPill, type OrderStatus } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, getAccount, getToken, type OrderView } from '@/lib/api';

function statusOf(order: OrderView): OrderStatus {
  if (order.status === 'rejected') return 'rejected';
  if (order.status === 'pending') return 'pending';
  if (order.daysLeft <= 0) return 'expired';
  return order.linked ? 'connected' : 'approved';
}

export default function Overview() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[] | null>(null);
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
      .catch(() => setMessage('Could not load your numbers.'));
  }, [router]);

  const active = orders?.filter((order) => order.status === 'approved' && order.daysLeft > 0) ?? [];
  const pending = orders?.filter((order) => order.status === 'pending') ?? [];
  const nearest = active.reduce<number | null>(
    (min, order) => (min === null || order.daysLeft < min ? order.daysLeft : min),
    null
  );

  return (
    <>
      <PageHeader
        title="Overview"
        description={email ? `Signed in as ${email}.` : 'Everything running on your account.'}
        action={
          <Button render={<Link href="/buy" />}>
            Buy a plan
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      {message && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}

      {orders === null && !message ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active numbers" value={active.length} hint="Approved and not expired" />
          <StatCard
            label="Days left"
            value={nearest === null ? '—' : nearest}
            hint={nearest === null ? 'No active plan yet' : 'On your nearest plan'}
          />
          <StatCard label="Pending" value={pending.length} hint="Waiting for approval" />
        </div>
      )}

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="m-0 text-lg font-semibold">Your numbers</h2>
          {!!orders?.length && (
            <Link href="/orders" className="text-sm font-medium text-primary">
              View all
            </Link>
          )}
        </div>

        {orders === null && !message && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
        )}

        {orders?.length === 0 && (
          <EmptyState
            icon={Smartphone}
            title="No numbers yet"
            body="Buy a plan, submit the WhatsApp number you want to unlock, and link it with a code or QR."
            action={
              <Button render={<Link href="/buy" />}>
                Buy your first plan
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            }
          />
        )}

        <div className="flex flex-col gap-3">
          {orders?.slice(0, 3).map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 no-underline transition-colors hover:border-[var(--violet-300)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="m-0 font-heading text-lg font-semibold tabular-nums">+{order.phoneNumber}</p>
                <p className="m-0 text-sm text-muted-foreground">
                  {order.status === 'pending'
                    ? 'Waiting for payment approval'
                    : order.daysLeft > 0
                      ? `${order.daysLeft} day${order.daysLeft === 1 ? '' : 's'} left`
                      : 'Expired — renew to reconnect'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={statusOf(order)} />
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
