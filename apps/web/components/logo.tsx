import Link from 'next/link';
import { Bot } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({
  href = '/',
  compact = false,
  className
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 text-foreground no-underline', className)}
      aria-label="Bot_marketplace home"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-btn)]">
        <Bot className="size-5" aria-hidden="true" />
      </span>
      <span className={cn('font-heading text-lg font-semibold', compact && 'hidden sm:inline')}>
        Bot_marketplace
      </span>
    </Link>
  );
}
