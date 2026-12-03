'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Banknote, QrCode, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PricingCard } from '@/components/pricing-card';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { api, getToken } from '@/lib/api';

type Product = { name: string; price: number; currency: string; days: number };

const needs = [
  { icon: Smartphone, title: 'A WhatsApp number', body: 'The number you already use. No new SIM.' },
  { icon: QrCode, title: 'Your phone, once', body: 'Link from Linked devices with a code or QR.' },
  { icon: Banknote, title: 'A transfer reference', body: 'The reference your bank gives you after paying.' }
];

export default function Market() {
  const [product, setProduct] = useState<Product | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(!!getToken());
    api<Product>('/api/products', { auth: false }).then(setProduct).catch(() => {});
  }, []);

  const price = product?.price ?? 5000;
  const days = product?.days ?? 30;

  return (
    <>
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Plans</h1>
          <p className="mt-3 text-base text-muted-foreground">
            One plan unlocks view-once capture for one WhatsApp number, for {days} days.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_auto]">
          <div className="order-last lg:order-first">
            <h2 className="text-xl font-semibold">What you need</h2>
            <ul className="mt-5 flex list-none flex-col gap-4 p-0">
              {needs.map((need) => (
                <li key={need.title} className="flex gap-3 rounded-2xl border border-border bg-card p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                    <need.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="mb-1 text-sm font-semibold">{need.title}</h3>
                    <p className="m-0 text-sm text-muted-foreground">{need.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-6 text-sm text-muted-foreground">
              Already paid?{' '}
              <Link href="/orders" className="font-medium text-primary">
                Track your number
              </Link>
              .
            </p>
          </div>

          <PricingCard
            price={price}
            days={days}
            href={signedIn ? '/buy' : '/signup'}
            cta={signedIn ? 'Continue to payment' : 'Create an account'}
            className="mx-auto lg:mx-0"
          />
        </div>

        <div className="mt-14 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="mb-1 text-lg font-semibold">Not sure yet?</h2>
            <p className="m-0 text-sm text-muted-foreground">
              Read how capture works before you pay.
            </p>
          </div>
          <Button variant="outline" render={<Link href="/#how" />}>
            How it works
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
