'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Smartphone } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusPill, type OrderStatus } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { api, getToken, type OrderView } from '@/lib/api';

function statusOf(order: OrderView): OrderStatus {
  if (order.status === 'rejected') return 'rejected';
  if (order.status === 'pending') return 'pending';
  if (order.daysLeft <= 0) return 'expired';
  return order.linked ? 'connected' : 'approved';
}

export default function Orders() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api<OrderView[]>('/api/orders')
      .then(setOrders)
      .catch(() => setMessage('Could not load your numbers.'));
  }, [router]);

  return (
    <>
      <PageHeader
        title="My numbers"
        description="Each number has its own plan and its own clock."
        action={
          <Button render={<Link href="/buy" />}>
            <Plus className="size-4" aria-hidden="true" />
            Buy for another number
          </Button>
        }
      />

      {message && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>
      )}

      {orders === null && !message && (
        <div className="flex flex-col gap-3">
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      )}

      {orders?.length === 0 && (
        <EmptyState
          icon={Smartphone}
          title="No numbers yet"
          body="Buy a plan for the WhatsApp number you want to unlock. You can add more numbers later."
          action={
            <Button render={<Link href="/buy" />}>
              Buy your first plan
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      )}

      <div className="flex flex-col gap-4">
        {orders?.map((order) => (
          <section key={order.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/orders/${order.id}`}
                  className="font-heading text-xl font-semibold text-foreground no-underline tabular-nums hover:text-primary"
                >
                  +{order.phoneNumber}
                </Link>
                <p className="mt-1 mb-0 text-sm text-muted-foreground">
                  {order.status === 'approved'
                    ? order.daysLeft > 0
                      ? `${order.daysLeft} day${order.daysLeft === 1 ? '' : 's'} left`
                      : 'Expired'
                    : order.status === 'rejected'
                      ? 'Payment was not approved'
                      : 'A person will confirm your transfer shortly'}
                </p>
              </div>
              <StatusPill status={statusOf(order)} />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" render={<Link href={`/orders/${order.id}`} />}>
                Track / pair
              </Button>
              {order.status !== 'pending' && (
                <Button size="sm" variant="secondary" render={<Link href={`/buy?renew=${order.id}`} />}>
                  Renew
                </Button>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
