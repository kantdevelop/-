'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getToken } from '../lib/api';
import { page, card, button, secondaryButton, muted, link } from '../lib/ui';

type Config = {
  product: { name: string; price: number; currency: string; days: number };
};

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(!!getToken());
    api<Config>('/api/config', { auth: false }).then(setConfig).catch(() => {});
  }, []);

  const product = config?.product;
  const price = product ? `₦${product.price.toLocaleString()}` : '₦5,000';
  const days = product?.days ?? 30;

  return (
    <main style={page}>
      <h1 style={{ marginBottom: '0.25rem' }}>View Once Opener</h1>
      <p style={{ ...muted, fontSize: '1.05rem' }}>
        Open the photos and videos WhatsApp only lets people see once — and keep them.
      </p>

      <section style={{ ...card, marginTop: '1.5rem' }}>
        <h2 style={{ marginTop: 0 }}>{price} for {days} days</h2>
        <ul style={{ paddingLeft: '1.2rem', marginBottom: 0 }}>
          <li>Works on one WhatsApp number per plan.</li>
          <li>Link with a pairing code — no QR camera needed.</li>
          <li>Renew early and the extra days stack.</li>
        </ul>
      </section>

      <div style={{ marginTop: '1.5rem' }}>
        <Link href="/market" style={{ textDecoration: 'none' }}>
          <span style={button}>Buy a plan</span>
        </Link>
        <Link href={signedIn ? '/orders' : '/login'} style={{ textDecoration: 'none', marginLeft: '0.5rem' }}>
          <span style={secondaryButton}>{signedIn ? 'My numbers' : 'Log in'}</span>
        </Link>
      </div>

      <p style={{ ...muted, marginTop: '1.5rem' }}>
        Already paid? Log in to <Link href="/orders" style={link}>track your number</Link>.
      </p>
    </main>
  );
}
