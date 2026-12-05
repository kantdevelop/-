import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, LIST_PRICE } from '@/lib/utils';

const features = [
  'One WhatsApp number per plan',
  'Capture view-once photos, videos and voice notes',
  'Renew early and the extra days stack',
  'Pair once with a code or QR'
];

export function PricingCard({
  price = 2000,
  days = 30,
  href = '/signup',
  cta = 'Get started',
  className
}: {
  price?: number;
  days?: number;
  href?: string;
  cta?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8',
        className
      )}
    >
      <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
        One plan
      </span>
      <p className="mt-4 mb-1 flex items-baseline gap-2 font-heading tracking-tight">
        {price < LIST_PRICE && (
          <span className="text-xl font-medium text-muted-foreground line-through">
            ₦{LIST_PRICE.toLocaleString()}
          </span>
        )}
        <span className="text-4xl font-semibold">₦{price.toLocaleString()}</span>
      </p>
      <p className="m-0 text-sm text-muted-foreground">for {days} days from approval</p>

      <ul className="mt-6 mb-0 flex list-none flex-col gap-3 p-0">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <Check className="size-3.5" aria-hidden="true" />
            </span>
            {feature}
          </li>
        ))}
      </ul>

      <Button size="lg" className="mt-7 w-full" render={<Link href={href} />}>
        {cta}
      </Button>
      <p className="mt-3 mb-0 text-center text-xs text-muted-foreground">
        Activated after your transfer is verified.
      </p>
    </div>
  );
}
