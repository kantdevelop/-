import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type OrderStatus = 'pending' | 'approved' | 'rejected' | 'expired' | 'connected';

const styles: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Waiting', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  approved: { label: 'Approved', className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  connected: { label: 'Connected', className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  rejected: { label: 'Rejected', className: 'border-red-200 bg-red-50 text-red-700' },
  expired: { label: 'Expired', className: 'border-violet-200 bg-violet-100 text-violet-900' }
};

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  const { label, className: tone } = styles[status];
  return (
    <Badge variant="outline" className={cn('h-6 border px-2.5 text-xs font-medium', tone, className)}>
      {label}
    </Badge>
  );
}
