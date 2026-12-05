import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  CreditCard,
  Plug,
  Search,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { BotGrid } from '@/components/bot-grid';

const platforms = [
  { name: 'WhatsApp',   bots: 3, from: '$7.99',  color: '#25D366', bg: 'rgba(37,211,102,0.1)' },
  { name: 'Telegram',   bots: 1, from: '$12.99', color: '#2AABEE', bg: 'rgba(42,171,238,0.1)' },
  { name: 'Instagram',  bots: 1, from: '$29.99', color: '#E1306C', bg: 'rgba(225,48,108,0.1)' },
  { name: 'Twitter / X', bots: 1, from: '$19.99', color: '#1DA1F2', bg: 'rgba(29,161,242,0.1)' },
];

const steps = [
  {
    num: '01',
    Icon: Search,
    title: 'Browse the catalog',
    body: 'Filter by platform, feature, or price. Read verified buyer reviews before you decide.',
  },
  {
    num: '02',
    Icon: CreditCard,
    title: 'Pick a plan',
    body: 'Monthly billing. Cancel any time. Your bot stays active until the end of the billing period.',
  },
  {
    num: '03',
    Icon: Plug,
    title: 'Connect and deploy',
    body: 'Link your account via QR code or API key. The bot activates immediately — no server setup needed.',
  },
];

const stats = [
  { value: '50+',   label: 'Bots Available' },
  { value: '12k+',  label: 'Active Users' },
  { value: '5',     label: 'Platforms' },
  { value: '99.9%', label: 'Uptime' },
];

const faqs = [
  {
    q: 'What platforms are supported?',
    a: 'WhatsApp, Telegram, Instagram, and Twitter / X. New platforms are added regularly — join the waitlist to be notified.'
  },
  {
    q: 'Do I need any technical knowledge?',
    a: 'No. Every bot ships with a step-by-step setup guide. Most are live within five minutes of purchase.'
  },
  {
    q: 'What happens after my plan ends?',
    a: 'The bot pauses. Your account and settings are kept. Renewing reactivates it instantly without reconfiguring.'
  },
  {
    q: 'Can I run more than one bot?',
    a: 'Yes. Each bot is a separate subscription. You can stack as many as you need across different platforms.'
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-primary">
              <Zap className="size-3.5" aria-hidden="true" />
              50+ verified bots ready to deploy
            </span>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              The marketplace for social media automation bots.
            </h1>

            <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              Browse, compare, and deploy bots for WhatsApp, Telegram, Instagram, and more.
              Find the right automation for your workflow in minutes.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" render={<Link href="#bots" />}>
                Browse Bots
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Button size="lg" variant="outline" render={<Link href="#how" />}>
                How it works
              </Button>
            </div>

            <dl className="mt-9 grid gap-4 sm:grid-cols-3">
              {[
                { Icon: Bot,        text: '50+ bots across 5 platforms' },
                { Icon: Users,      text: '12,000+ active users' },
                { Icon: TrendingUp, text: '99.9% average uptime' },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-2">
                  <item.Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <dt className="text-xs font-medium text-muted-foreground">{item.text}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Platform tiles */}
          <div className="grid grid-cols-2 gap-4">
            {platforms.map((p) => (
              <div
                key={p.name}
                className="rounded-2xl border border-border bg-card p-5"
                style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
              >
                <div
                  className="mb-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{ background: p.bg, color: p.color }}
                >
                  <span
                    className="inline-block size-1.5 rounded-full"
                    aria-hidden="true"
                    style={{ background: p.color }}
                  />
                  {p.name}
                </div>
                <p className="font-heading text-2xl font-semibold tabular-nums">{p.bots}</p>
                <p className="text-xs text-muted-foreground">
                  {p.bots === 1 ? 'bot' : 'bots'} from {p.from}/mo
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bot listings */}
        <section id="bots" className="border-y border-border bg-card/60">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">Catalog</p>
              <h2 className="text-2xl font-semibold sm:text-3xl">Browse bots by platform</h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Every bot is verified, documented, and ready to deploy.
              </p>
            </div>
            <BotGrid />
          </div>
        </section>

        {/* Stats strip */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-heading text-3xl font-semibold tabular-nums">{stat.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">Process</p>
            <h2 className="text-2xl font-semibold sm:text-3xl">Up and running in minutes</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              No code required. Every bot ships with a step-by-step setup guide.
            </p>
          </div>

          <ol className="mt-10 grid list-none gap-5 p-0 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step.title} className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                    <step.Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-heading text-sm font-semibold text-muted-foreground">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-4 mb-1.5 text-base font-semibold">{step.title}</h3>
                <p className="m-0 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-border bg-card/60">
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
            <h2 className="text-2xl font-semibold sm:text-3xl">Questions</h2>
            <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
              {faqs.map((faq) => (
                <details key={faq.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                    {faq.q}
                    <svg
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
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
        <section className="px-4 pb-16 pt-8 sm:px-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div>
              <h2 className="mb-1 text-2xl font-semibold text-primary-foreground">
                Ready to automate your social media?
              </h2>
              <p className="m-0 text-sm text-primary-foreground/80">
                Join 12,000+ creators and businesses already on Bot_marketplace.
              </p>
            </div>
            <Button
              size="lg"
              variant="secondary"
              className="w-full shrink-0 bg-white text-primary hover:bg-white/90 sm:w-auto"
              render={<Link href="/signup" />}
            >
              Browse Bots
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
