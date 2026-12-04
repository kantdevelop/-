'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Check, Clock, QrCode, RefreshCw, Smartphone } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StatusPill, type OrderStatus } from '@/components/status-pill';
import { CopyButton } from '@/components/copy-button';
import { Button } from '@/components/ui/button';
import { api, getToken, type OrderView } from '../../../../lib/api';

type QrResult = {
  qr?: string;
  connecting?: boolean;
  reconnecting?: boolean;
  pairing?: boolean;
  alreadyLinked?: boolean;
};
type PairResult = { code?: string; reconnecting?: boolean; alreadyLinked?: boolean };

function statusOf(order: OrderView): OrderStatus {
  if (order.status === 'rejected') return 'rejected';
  if (order.status === 'pending') return 'pending';
  if (order.daysLeft <= 0) return 'expired';
  return order.linked ? 'connected' : 'approved';
}

function Step({
  label,
  detail,
  state
}: {
  label: string;
  detail: string;
  state: 'done' | 'current' | 'waiting';
}) {
  return (
    <li className="flex gap-3">
      <span
        className={
          state === 'done'
            ? 'grid size-7 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700'
            : state === 'current'
              ? 'grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-primary'
              : 'grid size-7 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground'
        }
      >
        {state === 'done' ? (
          <Check className="size-4" aria-hidden="true" />
        ) : state === 'current' ? (
          <Clock className="size-4" aria-hidden="true" />
        ) : (
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 pb-5">
        <p className="m-0 text-sm font-medium">{label}</p>
        <p className="m-0 text-xs text-muted-foreground">{detail}</p>
      </div>
    </li>
  );
}

export default function OrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [order, setOrder] = useState<OrderView | null>(null);
  const [qr, setQr] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [alreadyLinked, setAlreadyLinked] = useState(false);
  const [codeFailed, setCodeFailed] = useState(false);
  const [pairCode, setPairCode] = useState('');
  const [pairMode, setPairMode] = useState(false);
  const [pairBusy, setPairBusy] = useState(false);
  const [pairError, setPairError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const next = await api<OrderView>(`/api/orders/${id}`);
    setOrder(next);

    if (next.status === 'approved' && !next.linked && next.daysLeft > 0 && !alreadyLinked && !codeFailed && !pairMode && !pairBusy) {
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
  }, [id, alreadyLinked, codeFailed, pairMode, pairBusy]);

  async function switchToQr() {
    setQr('');
    setPairMode(false);
    setPairError('');
    try {
      const result = await api<QrResult>(`/api/orders/${id}/qr`, {
        method: 'POST',
        body: { restart: true }
      });
      if (result.qr) setQr(result.qr);
      if (result.alreadyLinked) setAlreadyLinked(true);
      if (result.reconnecting) setReconnecting(true);
    } catch {
      setCodeFailed(true);
    }
  }

  async function requestPairCode() {
    setPairBusy(true);
    setPairError('');
    try {
      const result = await api<PairResult>(`/api/orders/${id}/pair`, { method: 'POST' });
      if (result.alreadyLinked) {
        setAlreadyLinked(true);
        return;
      }
      if (!result.code) {
        setPairError('This number is reconnecting. Try the QR code or refresh in a moment.');
        return;
      }
      setPairMode(true);
      setPairCode(result.code);
      setQr('');
    } catch {
      setPairError('Could not create a pairing code. Try again.');
    } finally {
      setPairBusy(false);
    }
  }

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
    <>
      <Link
        href="/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground no-underline hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        My numbers
      </Link>

      <PageHeader
        title={order ? `+${order.phoneNumber}` : 'Number status'}
        description="Pairing, approval and plan dates for this number."
        action={order ? <StatusPill status={statusOf(order)} /> : undefined}
      />

      {message && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>
      )}

      {!order && !message && (
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
      )}

      {order && (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-5">
            {order.status === 'pending' && (
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-1 text-base font-semibold">Waiting for approval</h2>
                <p className="m-0 text-sm text-muted-foreground">
                  A person is checking your transfer. This page refreshes every few seconds, or come back later
                  from My numbers.
                </p>
              </section>
            )}

            {order.status === 'rejected' && (
              <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
                <h2 className="mb-1 text-base font-semibold text-red-800">Payment not approved</h2>
                <p className="m-0 text-sm text-red-700">
                  That transfer could not be confirmed. Renew with a new transfer reference.
                </p>
              </section>
            )}

            {order.status === 'approved' && (
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-1 text-base font-semibold">
                  {order.linked ? 'Connected' : alreadyLinked ? 'Already connected' : 'Pair this number'}
                </h2>

                {order.linked && (
                  <p className="m-0 text-sm text-muted-foreground">
                    View-once messages sent to this number are captured. {order.daysLeft} day
                    {order.daysLeft === 1 ? '' : 's'} left on this plan.
                  </p>
                )}

                {!order.linked && alreadyLinked && (
                  <p className="m-0 text-sm text-muted-foreground">
                    This number is already connected under a newer plan.{' '}
                    <Link href="/orders" className="font-medium text-primary">
                      See my numbers
                    </Link>
                    .
                  </p>
                )}

                {!order.linked && !alreadyLinked && (
                  <>
                    <p className="m-0 text-sm text-muted-foreground">
                      Link the WhatsApp number on this order. {order.daysLeft} day
                      {order.daysLeft === 1 ? '' : 's'} left on this plan.
                    </p>

                    {pairMode ? (
                      <div className="mt-5">
                        <div className="rounded-2xl border border-primary/25 bg-secondary/60 p-4">
                          <p className="m-0 text-sm font-medium">Enter this code in WhatsApp</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <code className="text-2xl font-semibold tracking-[0.2em]">
                              {pairCode.replace(/(.{4})/, '$1-')}
                            </code>
                            <CopyButton value={pairCode} label="Copy code" />
                          </div>
                        </div>
                        <ol className="mt-4 mb-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
                          <li>Open WhatsApp → Settings → Linked devices.</li>
                          <li>Tap “Link a device”, then “Link with phone number instead”.</li>
                          <li>Enter the 8-character code above.</li>
                        </ol>
                        <p className="mt-3 mb-0 text-xs text-muted-foreground">
                          The code expires after about a minute. Get a fresh one if it stops working.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button variant="outline" onClick={requestPairCode} disabled={pairBusy}>
                            <RefreshCw className={pairBusy ? 'size-4 animate-spin' : 'size-4'} aria-hidden="true" />
                            {pairBusy ? 'Getting a new code…' : 'Get a new code'}
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={switchToQr}
                          >
                            Scan a QR instead
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="mt-4 rounded-xl border border-primary/20 bg-secondary/50 p-4">
                          <p className="m-0 text-sm font-medium">Only one phone?</p>
                          <p className="mt-1 mb-3 text-sm text-muted-foreground">
                            Link with a code instead of scanning a QR. It works entirely on the phone that
                            has this number.
                          </p>
                          <Button onClick={requestPairCode} disabled={pairBusy}>
                            <Smartphone className="size-4" aria-hidden="true" />
                            {pairBusy ? 'Creating a code…' : 'Link with phone number'}
                          </Button>
                          {pairError && <p className="mt-2 mb-0 text-sm text-red-700">{pairError}</p>}
                        </div>

                        {qr ? (
                          <div className="mt-5">
                            <p className="m-0 mb-3 text-sm text-muted-foreground">
                              Or scan this from a second device:
                            </p>
                            <div className="inline-flex rounded-2xl border border-border bg-white p-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={qr}
                                alt="WhatsApp pairing QR code"
                                width={320}
                                height={320}
                                className="block h-auto w-full max-w-[320px]"
                              />
                            </div>
                            <ol className="mt-4 mb-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
                              <li>Open WhatsApp → Settings → Linked devices.</li>
                              <li>Tap “Link a device”.</li>
                              <li>Point the phone at this code.</li>
                            </ol>
                            <p className="mt-3 mb-0 text-xs text-muted-foreground">
                              The code refreshes by itself. This page updates once the phone connects.
                            </p>
                          </div>
                        ) : codeFailed ? (
                          <div className="mt-4">
                            <p className="m-0 mb-3 text-sm text-red-700">Could not generate a pairing QR.</p>
                            <Button variant="outline" onClick={() => window.location.reload()}>
                              <RefreshCw className="size-4" aria-hidden="true" />
                              Try again
                            </Button>
                          </div>
                        ) : (
                          <p className="mt-4 mb-0 flex items-center gap-2 text-sm text-muted-foreground">
                            <QrCode className="size-4" aria-hidden="true" />
                            {reconnecting ? 'Reconnecting your number…' : 'Preparing your pairing QR…'}
                          </p>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            )}

            {order.daysLeft === 0 && order.status === 'approved' && (
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-1 text-base font-semibold">Plan expired</h2>
                <p className="m-0 text-sm text-muted-foreground">
                  Renew to reconnect. You will not need to scan a QR again.
                </p>
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-5">
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-4 text-sm font-semibold text-muted-foreground">Progress</h2>
              <ol className="m-0 flex list-none flex-col p-0">
                <Step
                  label="Submitted"
                  detail={new Date(order.createdAt).toLocaleDateString()}
                  state="done"
                />
                <Step
                  label="Approved"
                  detail={order.approvedAt ? new Date(order.approvedAt).toLocaleDateString() : 'Waiting for payment'}
                  state={order.status === 'approved' ? 'done' : order.status === 'pending' ? 'current' : 'waiting'}
                />
                <Step
                  label="Connected"
                  detail={order.linked ? 'WhatsApp linked' : 'Link with a code or QR when approved'}
                  state={order.linked ? 'done' : order.status === 'approved' ? 'current' : 'waiting'}
                />
              </ol>

              <div className="mt-2 border-t border-border pt-4 text-sm">
                <p className="m-0 flex items-center justify-between">
                  <span className="text-muted-foreground">Days left</span>
                  <span className="font-semibold tabular-nums">{order.daysLeft}</span>
                </p>
                {order.expiresAt && (
                  <p className="mt-1.5 mb-0 flex items-center justify-between">
                    <span className="text-muted-foreground">Ends</span>
                    <span className="font-medium">{new Date(order.expiresAt).toLocaleDateString()}</span>
                  </p>
                )}
              </div>
            </section>

            {order.status !== 'pending' && (
              <Button size="lg" render={<Link href={`/buy?renew=${order.id}`} />}>
                {order.daysLeft === 0 ? 'Renew this number' : 'Renew early'}
              </Button>
            )}

            <div className="rounded-2xl border border-dashed border-border p-4 text-xs text-muted-foreground">
              <Smartphone className="mb-2 size-4" aria-hidden="true" />
              Keep this number linked. Removing it from Linked devices stops capture until you pair again.
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
