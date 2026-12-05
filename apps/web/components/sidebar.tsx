'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, LayoutDashboard, LogOut, ShoppingCart, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export const navItems = [
  { href: '/overview', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/marketplace', label: 'Get a Bot', icon: ShoppingCart },
  { href: '/orders',   label: 'My Bots',    icon: Bot },
  { href: '/account',  label: 'Account',    icon: User }
];

export function SidebarNav({
  email,
  onNavigate,
  onSignOut
}: {
  email: string;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="App" className="flex flex-1 flex-col gap-1 p-3">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium no-underline transition-colors',
                active
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              )}
            >
              <item.icon className="size-4.5 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center gap-2.5 px-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary">
            {email ? email[0].toUpperCase() : '?'}
          </span>
          <p className="m-0 min-w-0 truncate text-xs text-muted-foreground" title={email}>
            {email || 'Signed in'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="size-4.5 shrink-0" aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  );
}
