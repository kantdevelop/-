'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarNav } from '@/components/sidebar';
import { getAccount, logout } from '@/lib/api';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [email, setEmail]   = useState('');
  const [open,  setOpen]    = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setEmail(getAccount()?.email ?? ''); }, []);

  /* close drawer on route change */
  useEffect(() => { setOpen(false); }, [pathname]);

  /* lock body scroll while open; restore on unmount */
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  /* move focus to close button when drawer opens */
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  /* close on Escape */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function signOut() {
    logout();
    router.replace('/login');
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>

      {/* ── desktop sidebar (lg+) ─────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo />
        </div>
        <SidebarNav email={email} onSignOut={signOut} />
      </aside>

      {/* ── mobile top bar ────────────────────────────────────── */}
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
          <Logo compact />
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={open}
            aria-controls="mobile-drawer"
            onClick={() => setOpen(true)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </header>

        <main id="main" className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
          {children}
        </main>
      </div>

      {/* ── mobile drawer overlay + panel ────────────────────── */}
      {/* backdrop — always rendered, fades in/out */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      {/* panel — slides in from left */}
      <div
        id="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-border bg-card shadow-xl transition-transform duration-200 ease-in-out lg:hidden',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-5">
          <Logo />
          <button
            ref={closeRef}
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setOpen(false)}
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <SidebarNav email={email} onNavigate={() => setOpen(false)} onSignOut={signOut} />
      </div>
    </div>
  );
}
