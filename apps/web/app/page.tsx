import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Eye,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PhoneMockup } from '@/components/phone-mockup';
import { PricingCard } from '@/components/pricing-card';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const trust = [
  { icon: Smartphone, text: 'One number per plan' },
  { icon: Clock, text: '30 days from approval' },
  { icon: UserCheck, text: 'Verified by a human' }
];

const steps = [
  {
    icon: UserCheck,
    title: 'Create an account',
    body: 'Email and password. No verification email, no waiting.'
  },
  {
    icon: Clock,
    title: 'Pay and submit your number',
    body: 'Transfer ₦5,000, then send the number and your bank reference.'
  },
  {
    icon: QrCode,
    title: 'Scan once',
    body: 'Approve the link from WhatsApp. Capture starts immediately.'
  }
];

const features = [
  {
    icon: Eye,
    title: 'View-once capture',
    body: 'Photos, videos and voice notes that disappear are saved before they do.'
  },
  {
    icon: Smartphone,
    title: 'Your own number',
    body: 'Capture happens on the WhatsApp number you already use. No new SIM.'
  },
  {
    icon: RefreshCw,
    title: 'Renewals stack',
    body: 'Pay before the plan ends and the new days add to what is left.'
  },
  {
    icon: Lock,
    title: 'Private by default',
    body: 'Captured media goes to your linked chat, not to a shared feed.'
  }
];

const faqs = [
  {
    q: 'What exactly gets captured?',
    a: 'View-once photos, videos and voice notes sent to the linked WhatsApp number. Normal messages are left alone.'
  },
  {
    q: 'Do I need to keep my phone online?',
    a: 'No. The number is linked as a companion device, the same way WhatsApp Web works. Your phone can stay offline.'
  },
  {
    q: 'What happens after 30 days?',
    a: 'Capture stops when the plan ends. The number stays on your account, and renewing reconnects it without pairing again.'
  },
  {
    q: 'How is payment confirmed?',
    a: 'You transfer to the account shown at checkout and submit your bank reference. A person approves it, usually within 24 hours.'
  }
];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Works with your own WhatsApp number
            </span>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Open the photos WhatsApp deletes.
            </h1>

            <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              Capture view-once photos, videos and voice notes sent to your number — then keep them.
              One plan, thirty days, no new SIM.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" render={<Link href="/signup" />}>
                Get started
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Button size="lg" variant="outline" render={<Link href="#pricing" />}>
                See pricing
              </Button>
            </div>

            <dl className="mt-9 grid gap-4 sm:grid-cols-3">
              {trust.map((item) => (
                <div key={item.text} className="flex items-center gap-2">
                  <item.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <dt className="text-xs font-medium text-muted-foreground">{item.text}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className="order-first lg:order-last">
            <PhoneMockup />
          </div>
        </section>

        <section id="how" className="border-y border-border bg-card/60">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold sm:text-3xl">How it works</h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Three steps, one of them takes a few seconds.
              </p>
            </div>

            <ol className="mt-10 grid list-none gap-5 p-0 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="rounded-2xl border border-border bg-background p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-heading text-sm font-semibold text-muted-foreground">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 mb-1.5 text-base font-semibold">{step.title}</h3>
                  <p className="m-0 text-sm text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold sm:text-3xl">Built for the messages that vanish</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Everything the app does, without a second phone or a shared inbox.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-border bg-card p-6">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 mb-1.5 text-base font-semibold">{feature.title}</h3>
                <p className="m-0 text-sm text-muted-foreground">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="border-y border-border bg-card/60">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">One plan, one number</h2>
              <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
                No tiers, no add-ons. Buy another plan when you want a second number.
              </p>
              <ul className="mt-6 flex list-none flex-col gap-3 p-0 text-sm">
                {[
                  'Approved by hand, usually within 24 hours',
                  'Renew any time; unused days are kept',
                  'Cancel by simply not renewing'
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2.5">
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <PricingCard className="mx-auto lg:ml-auto" />
          </div>
        </section>

        <section id="faq" className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold sm:text-3xl">Questions</h2>
          <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
            {faqs.map((faq) => (
              <details key={faq.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                  {faq.q}
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 mb-0 text-sm text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div>
              <h2 className="mb-1 text-2xl font-semibold text-primary-foreground">
                Start capturing today
              </h2>
              <p className="m-0 text-sm text-primary-foreground/80">
                ₦5,000 for 30 days. Approved by a person, not a bot.
              </p>
            </div>
            <Button
              size="lg"
              variant="secondary"
              className="w-full shrink-0 bg-white text-primary hover:bg-white/90 sm:w-auto"
              render={<Link href="/signup" />}
            >
              Create an account
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
