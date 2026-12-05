'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Banknote, Clock, Info } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError, getToken, type OrderView } from '../../../lib/api';
import { countries } from '../../../lib/countries';
import { LIST_PRICE } from '../../../lib/utils';

type Config = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  product: { name: string; price: number; currency: string; days: number };
};

const selectClass =
  'h-11 w-full rounded-lg border border-input bg-card px-3.5 text-base outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/60 md:text-sm';

export default function Buy() {
  const router = useRouter();
  const [config, setConfig] = useState<Config | null>(null);
  const [renewId, setRenewId] = useState<string | null>(null);
  const [renewOf, setRenewOf] = useState<OrderView | null>(null);
  const [countryCode, setCountryCode] = useState('NG');
  const [nationalNumber, setNationalNumber] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api<Config>('/api/config', { auth: false })
      .then(setConfig)
      .catch(() => setMessage('Could not load payment details.'));

    const renew = new URLSearchParams(window.location.search).get('renew');
    if (!renew) return;
    setRenewId(renew);
    api<OrderView>(`/api/orders/${renew}`)
      .then(setRenewOf)
      .catch(() => setMessage('Could not load that number.'));
  }, [router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const order = renewId
        ? await api<OrderView>(`/api/orders/${renewId}/renew`, { method: 'POST', body: { reference } })
        : await api<OrderView>('/api/orders', {
            method: 'POST',
            body: {
              dialCode: countries.find((country) => country.code === countryCode)?.dial,
              nationalNumber,
              reference
            }
          });
      router.push(`/orders/${order.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'number_active') {
        setMessage('That number is already active on another account.');
      } else if (err instanceof ApiError && err.code === 'invalid_number') {
        setMessage('Enter a valid number for the selected country.');
      } else if (err instanceof ApiError && err.code === 'invalid_reference') {
        setMessage('Enter the transfer reference from your bank (at least 4 characters).');
      } else {
        setMessage('Could not submit the payment. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const product = config?.product;
  const amount = product?.price ?? 2000;
  const price = `₦${amount.toLocaleString()}`;

  return (
    <>
      <Link
        href="/marketplace"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground no-underline hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Marketplace
      </Link>

      <PageHeader
        title={renewOf ? 'Renew subscription' : 'Subscribe to a bot'}
        description={
          renewOf
            ? 'Transfer the amount, then submit the reference your bank gave you.'
            : 'Transfer the amount, then submit your WhatsApp number and bank reference.'
        }
      />

      {message && (
        <Alert variant="destructive" className="mb-4">
          {message}
        </Alert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
            <Banknote className="size-4" aria-hidden="true" />
            Step 1 · Transfer
          </div>

          <p className="mt-4 mb-1 text-sm text-muted-foreground">Amount</p>
          <p className="m-0 flex items-baseline gap-2 font-heading">
            {amount < LIST_PRICE && (
              <span className="text-base font-medium text-muted-foreground line-through">
                ₦{LIST_PRICE.toLocaleString()}
              </span>
            )}
            <span className="text-3xl font-semibold">{price}</span>
          </p>
          <p className="mt-1 mb-0 text-xs text-muted-foreground">
            {product?.days ?? 30} days from approval
          </p>

          <div className="mt-5 flex flex-col divide-y divide-border rounded-xl border border-border">
            {[
              { label: 'Bank', value: config?.bankName || 'Not set' },
              { label: 'Account name', value: config?.accountName || '—' },
              { label: 'Account number', value: config?.accountNumber || '—' }
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="m-0 text-xs text-muted-foreground">{row.label}</p>
                  <p className="m-0 truncate text-sm font-medium">{row.value}</p>
                </div>
                {row.value !== '—' && row.value !== 'Not set' && (
                  <CopyButton value={row.value} label="Copy" />
                )}
              </div>
            ))}
          </div>

          <p className="mt-4 mb-0 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Use the transfer reference in the form. Approval is manual, usually within 24 hours.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
            <Clock className="size-4" aria-hidden="true" />
            Step 2 · Submit
          </div>

          <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
            {renewOf ? (
              <div className="rounded-xl bg-secondary p-4">
                <p className="m-0 text-xs text-muted-foreground">Renewing</p>
                <p className="m-0 font-heading text-lg font-semibold tabular-nums">+{renewOf.phoneNumber}</p>
                <p className="mt-1 mb-0 text-xs text-muted-foreground">
                  {renewOf.daysLeft} day{renewOf.daysLeft === 1 ? '' : 's'} left now; new days stack on top.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="country">Country</Label>
                  <select
                    id="country"
                    className={selectClass}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                  >
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.name} (+{country.dial})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="number">WhatsApp number</Label>
                  <Input
                    id="number"
                    value={nationalNumber}
                    onChange={(e) => setNationalNumber(e.target.value)}
                    placeholder="08012345678"
                    inputMode="tel"
                    required
                  />
                  <p className="m-0 text-xs text-muted-foreground">
                    Include the leading zero; it is stripped automatically.
                  </p>
                </div>
              </>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="reference">Transfer reference</Label>
              <Input
                id="reference"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. TRF-839201"
                minLength={4}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-1 w-full"
              disabled={busy || (renewOf === null && !!renewId)}
            >
              {busy ? 'Submitting…' : renewOf ? 'Submit renewal' : 'Submit payment'}
            </Button>
          </form>
        </section>
      </div>
    </>
  );
}
