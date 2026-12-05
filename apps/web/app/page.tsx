import Link from 'next/link';
import { ArrowRight, CreditCard, Plug, Search, Snowflake } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { BotGrid } from '@/components/bot-grid';
import { LandingHero } from '@/components/landing-hero';
import { LIST_PRICE, naira, PROMO_LABEL, PROMO_PRICE } from '@/lib/utils';

const steps = [
  {
    num: '01',
    Icon: Search,
    title: 'Browse the catalog',
    body: 'Filter by platform or feature. Read verified buyer reviews before you decide.',
  },
  {
    num: '02',
    Icon: CreditCard,
    title: 'Pay once for 30 days',
    body: `Every bot is ${naira(PROMO_PRICE)} for 30 days during the ${PROMO_LABEL.toLowerCase()}. Renew early and the days stack.`,
  },
  {
    num: '03',
    Icon: Plug,
    title: 'Connect and deploy',
    body: 'Link your account via QR code or pairing code. The bot activates immediately — no server setup needed.',
  },
];

const faqs = [
  {
    q: 'How much does a bot cost?',
    a: `Every bot is ${naira(PROMO_PRICE)} for 30 days while the ${PROMO_LABEL.toLowerCase()} runs (normally ${naira(LIST_PRICE)}).`,
  },
  {
    q: 'What platforms are supported?',
    a: 'WhatsApp, Telegram, Instagram, and Twitter / X. New platforms are added regularly.',
  },
  {
    q: 'Do I need any technical knowledge?',
    a: 'No. Every bot ships with a step-by-step setup guide. Most are live within five minutes of purchase.',
  },
  {
    q: 'What happens after my plan ends?',
    a: 'The bot pauses. Your account and settings are kept. Renewing reactivates it instantly without reconfiguring.',
  },
  {
    q: 'Can I run more than one bot?',
    a: 'Yes. Each bot is a separate plan. You can stack as many as you need across different platforms.',
  },
];

// Frosted card used on the light sections so they match the hero's glass.
const lightGlass =
  'border border-white/70 bg-white/60 shadow-[0_10px_30px_-20px_rgba(3,105,161,0.35)] backdrop-blur-xl';

export default function Home() {
  return (
    <>
      <SiteHeader variant="glass" />

      <main>
        <LandingHero />

        {/* Bot listings */}
        <section id="bots" className="relative isolate scroll-mt-16 overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-24 -left-24 size-96 rounded-full bg-sky-300/35 blur-3xl" />
            <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-sky-200/50 blur-3xl" />
          </div>

          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="mb-1 text-xs font-semibold tracking-widest text-primary uppercase">Catalog</p>
                <h2 className="text-2xl font-semibold sm:text-3xl">Browse bots by platform</h2>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                  Every bot is verified, documented, and ready to deploy.
                </p>
              </div>

              <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${lightGlass}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-btn)]">
                  <Snowflake className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="m-0 text-xs font-semibold tracking-wide text-primary uppercase">{PROMO_LABEL}</p>
                  <p className="m-0 text-sm">
                    Every bot{' '}
                    <span className="font-heading font-semibold tabular-nums">{naira(PROMO_PRICE)}</span>{' '}
                    <span className="text-muted-foreground tabular-nums line-through">{naira(LIST_PRICE)}</span>
                    <span className="text-muted-foreground"> / 30 days</span>
                  </p>
                </div>
              </div>
            </div>
            <BotGrid />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="mb-1 text-xs font-semibold tracking-widest text-primary uppercase">Process</p>
            <h2 className="text-2xl font-semibold sm:text-3xl">Up and running in minutes</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              No code required. Every bot ships with a step-by-step setup guide.
            </p>
          </div>

          <ol className="mt-10 grid list-none gap-5 p-0 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step.title} className={`rounded-2xl p-6 ${lightGlass}`}>
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white shadow-[var(--shadow-btn)]">
                    <step.Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-heading text-sm font-semibold text-muted-foreground">{step.num}</span>
                </div>
                <h3 className="mt-4 mb-1.5 text-base font-semibold">{step.title}</h3>
                <p className="m-0 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section id="faq" className="relative isolate scroll-mt-16 overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute top-10 left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-sky-200/45 blur-3xl" />
          </div>
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
            <h2 className="text-2xl font-semibold sm:text-3xl">Questions</h2>
            <div className={`mt-6 divide-y divide-sky-100 rounded-2xl ${lightGlass}`}>
              {faqs.map((faq) => (
                <details key={faq.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                    {faq.q}
                    <svg
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="mt-3 mb-0 text-sm text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pt-8 pb-16 sm:px-6">
          <div
            className="relative isolate mx-auto w-full max-w-6xl overflow-hidden rounded-[2rem] text-white"
            style={{ background: 'linear-gradient(135deg, #031E3D 0%, #052F5E 50%, #0369A1 100%)' }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10"
              style={{
                background:
                  'radial-gradient(ellipse 50% 80% at 85% 20%, rgba(14,165,233,0.4) 0%, transparent 65%)',
              }}
            />
            <div className="m-2 flex flex-col items-start gap-6 rounded-[1.6rem] border border-white/15 bg-white/[0.06] px-6 py-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-xl sm:m-3 sm:flex-row sm:items-center sm:justify-between sm:px-10">
              <div>
                <p className="m-0 mb-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-sky-200 uppercase">
                  <Snowflake className="size-3.5" aria-hidden="true" />
                  {PROMO_LABEL}
                </p>
                <h2 className="mb-1 text-2xl font-semibold text-white sm:text-3xl">
                  Any bot for {naira(PROMO_PRICE)}.
                </h2>
                <p className="m-0 text-sm text-white/70">
                  <span className="tabular-nums line-through">{naira(LIST_PRICE)}</span> — 30 days, activated as soon
                  as your transfer is verified.
                </p>
              </div>
              <Link
                href="/signup"
                className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-medium text-primary no-underline shadow-[0_10px_30px_-10px_rgba(2,12,27,0.6)] transition-colors hover:bg-sky-50 sm:w-auto"
              >
                Get a Bot
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
