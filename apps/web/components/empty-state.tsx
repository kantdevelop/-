import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className
}: {
  icon?: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center',
        className
      )}
    >
      {Icon && (
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      <p className="m-0 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
