'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const links = [
  { href: '/#bots', label: 'Browse' },
  { href: '/#how', label: 'How it works' },
  { href: '/#faq', label: 'FAQ' }
];

/**
 * `glass` is the translucent dark-blue bar that sits over the landing hero.
 * Every other page uses the default light bar.
 */
export function SiteHeader({ variant = 'default' }: { variant?: 'default' | 'glass' }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const glass = variant === 'glass';

  useEffect(() => setMounted(true), []);

  // Close on Escape, lock page scroll while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const linkClass = cn(
    'rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors',
    glass
      ? 'text-white/75 hover:bg-white/10 hover:text-white'
      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
  );
  const ctaClass = glass
    ? 'bg-sky-500 text-white shadow-[0_8px_24px_-8px_rgba(14,165,233,0.8)] hover:bg-sky-400'
    : undefined;

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur',
        glass
          ? 'border-white/10 bg-[#031E3D]/70 text-white backdrop-blur-xl'
          : 'border-border bg-background/85'
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo compact className={glass ? 'text-white' : undefined} />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium no-underline',
              glass ? 'text-white hover:bg-white/10' : 'text-foreground hover:bg-secondary'
            )}
          >
            Log in
          </Link>
          <Button render={<Link href="/signup" />} className={cn('ml-2', glass && 'rounded-full', ctaClass)}>
            Get a Bot
          </Button>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <Button render={<Link href="/signup" />} className={cn(glass && 'rounded-full', ctaClass)}>
            Get a Bot
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className={glass ? 'text-white hover:bg-white/10 hover:text-white' : undefined}
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>

      {/* Portalled: the header's backdrop-filter would otherwise trap a fixed child inside it. */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-50 md:hidden">
                <motion.button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 cursor-default bg-[#021428]/50 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
                <motion.nav
                  id="mobile-nav"
                  aria-label="Mobile"
                  className="absolute top-3 right-3 bottom-3 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-y-auto rounded-3xl border border-white/15 bg-[#031E3D]/80 p-5 text-white shadow-[0_30px_80px_-20px_rgba(2,12,27,0.9),inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-2xl"
                  initial={{ x: '110%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '110%' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 36 }}
                >
                  <div className="mb-6 flex items-center justify-between">
                    <Logo className="text-white" />
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close menu"
                      className="grid size-10 place-items-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                    >
                      <X className="size-5" />
                    </button>
                  </div>

                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {[...links, { href: '/login', label: 'Log in' }].map((link, i) => (
                      <motion.li
                        key={link.href}
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 + i * 0.05, duration: 0.3 }}
                      >
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="block rounded-xl px-3 py-3 text-base font-medium text-white/85 no-underline transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {link.label}
                        </Link>
                      </motion.li>
                    ))}
                  </ul>

                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sky-500 text-base font-medium text-white no-underline shadow-[0_10px_30px_-8px_rgba(14,165,233,0.9)] transition-colors hover:bg-sky-400"
                  >
                    Get a Bot
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </motion.nav>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </header>
  );
}
