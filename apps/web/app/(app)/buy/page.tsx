'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError, getToken, type OrderView } from '../../../lib/api';
import { countries } from '../../../lib/countries';
import { narrow, card, label, input, button, error, muted, link } from '../../../lib/ui';

type Config = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  product: { name: string; price: number; currency: string; days: number };
};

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
    api<Config>('/api/config', { auth: false }).then(setConfig).catch(() => setMessage('Could not load payment details.'));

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
  const price = product ? `₦${product.price.toLocaleString()}` : '₦5,000';

  return (
    <main style={narrow}>
      <h1>{renewOf ? 'Renew your plan' : 'Pay and submit'}</h1>

      {config && (
        <section style={card}>
          <p style={{ marginTop: 0 }}>Transfer {price} to:</p>
          <p style={{ margin: '0.25rem 0' }}><strong>{config.bankName || 'Bank details not set'}</strong></p>
          <p style={{ margin: '0.25rem 0' }}>{config.accountName}</p>
          <p style={{ margin: '0.25rem 0', fontSize: '1.3rem', fontWeight: 700 }}>{config.accountNumber}</p>
          <p style={{ ...muted, marginBottom: 0 }}>
            Then fill this form with the reference your bank gave you. You will be approved by hand, usually quickly.
          </p>
        </section>
      )}

      <form onSubmit={submit} style={{ marginTop: '1rem' }}>
        {renewOf ? (
          <p>
            Renewing <strong>+{renewOf.phoneNumber}</strong>
            <span style={muted}> — {renewOf.daysLeft} days left now; new days stack on top.</span>
          </p>
        ) : (
          <>
            <label style={label} htmlFor="country">Country</label>
            <select
              id="country"
              style={input}
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name} (+{country.dial})
                </option>
              ))}
            </select>

            <label style={label} htmlFor="number">WhatsApp number</label>
            <input
              id="number"
              style={input}
              value={nationalNumber}
              onChange={(e) => setNationalNumber(e.target.value)}
              placeholder="08012345678"
              inputMode="tel"
              required
            />
            <p style={muted}>Include the leading zero; it is stripped automatically.</p>
          </>
        )}

        <label style={label} htmlFor="reference">Transfer reference</label>
        <input
          id="reference"
          style={input}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. TRF-839201"
          minLength={4}
          required
        />

        <button style={button} type="submit" disabled={busy || (renewOf === null && !!renewId)}>
          {busy ? 'Submitting…' : renewOf ? 'Submit renewal' : 'Submit payment'}
        </button>
        {message && <p style={error}>{message}</p>}
      </form>

      <p style={{ ...muted, marginTop: '1.5rem' }}>
        <Link href="/orders" style={link}>My numbers</Link> · <Link href="/market" style={link}>Plans</Link>
      </p>
    </main>
  );
}
