import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Logo } from '@/components/logo';

const points = [
  'Capture view-once photos, videos and voice notes',
  'One account, as many numbers as you need',
  '30 days per plan, approved by a person'
];

export function AuthShell({
  title,
  subtitle,
  footer,
  children
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[var(--violet-900)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-primary/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-[var(--violet-600)]/30 blur-3xl"
        />

        <div className="relative">
          <Logo className="text-white" />
        </div>

        <div className="relative max-w-md">
          <h2 className="font-heading text-3xl font-semibold text-white">
            Private by default. Captured on your terms.
          </h2>
          <p className="mt-3 text-sm text-white/70">
            Link your own WhatsApp number and keep the media that was meant to disappear.
          </p>
          <ul className="mt-8 flex list-none flex-col gap-3 p-0">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative m-0 text-xs text-white/50">
          ₦5,000 for 30 days. No subscription, no auto-charge.
        </p>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h1 className="mb-1.5 text-2xl font-semibold">{title}</h1>
            <p className="mb-6 text-sm text-muted-foreground">{subtitle}</p>
            {children}
          </div>

          <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
        </div>
      </main>
    </div>
  );
}
