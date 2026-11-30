'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, getToken } from '../../lib/api';
import { page, card, button, secondaryButton, muted, link } from '../../lib/ui';

type Product = { id: string; name: string; price: number; currency: string; days: number };

export default function Market() {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api<Product>('/api/products', { auth: false }).then(setProduct).catch(() => setError('Could not load the product.'));
  }, [router]);

  return (
    <main style={page}>
      <h1>Buy a plan</h1>
      <p style={muted}>One plan unlocks View Once capture for one WhatsApp number.</p>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {product && (
        <section style={{ ...card, marginTop: '1.5rem', maxWidth: '30rem' }}>
          <h2 style={{ marginTop: 0 }}>{product.name}</h2>
          <p style={{ fontSize: '2rem', fontWeight: 700, margin: '0.5rem 0' }}>
            ₦{product.price.toLocaleString()}
          </p>
          <p style={{ ...muted, marginTop: 0 }}>{product.days} days from approval</p>
          <ul style={{ paddingLeft: '1.2rem' }}>
            <li>Pair with a code, not a QR.</li>
            <li>Renew any time; unused days stack.</li>
            <li>Manual transfer — you are approved by a person.</li>
          </ul>
          <Link href="/buy" style={{ textDecoration: 'none' }}>
            <span style={button}>Continue to payment</span>
          </Link>
        </section>
      )}

      <p style={{ ...muted, marginTop: '1.5rem' }}>
        <Link href="/orders" style={link}>Back to my numbers</Link>
      </p>
      <div>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <span style={secondaryButton}>Home</span>
        </Link>
      </div>
    </main>
  );
}
