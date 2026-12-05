'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Eye, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';
import { cn, LIST_PRICE } from '@/lib/utils';

/* ── types ───────────────────────────────────────────────────── */

type Platform = 'WhatsApp' | 'Telegram' | 'Instagram' | 'Twitter';

interface BotListing {
  id: string;
  name: string;
  platform: Platform;
  platformColor: string;
  platformBg: string;
  rating: number;
  reviews: number;
  price: number;
  currency: string;
  period: string;
  desc: string;
  features: string[];
  href: string;
  Icon: LucideIcon;
}

/* ── data ────────────────────────────────────────────────────── */

const PLATFORM_COLORS: Record<Platform, { color: string; bg: string }> = {
  WhatsApp:  { color: '#25D366', bg: 'rgba(37,211,102,0.12)'  },
  Telegram:  { color: '#2AABEE', bg: 'rgba(42,171,238,0.12)'  },
  Instagram: { color: '#E1306C', bg: 'rgba(225,48,108,0.12)'  },
  Twitter:   { color: '#1DA1F2', bg: 'rgba(29,161,242,0.12)'  },
};

const BOTS: BotListing[] = [
  {
    id: 'viewonce-pro',
    name: 'ViewOnce Pro',
    platform: 'WhatsApp',
    platformColor: PLATFORM_COLORS.WhatsApp.color,
    platformBg:    PLATFORM_COLORS.WhatsApp.bg,
    rating: 4.9,
    reviews: 312,
    price: 2000,
    currency: '₦',
    period: 'month',
    desc: 'Automatically saves view-once photos, videos, and voice notes from your WhatsApp account into a private archive before they disappear.',
    features: [
      'Saves photos, videos & voice notes',
      'Silent — no reply sent to sender',
      'QR or phone-number pairing',
      'Instant delivery to your archive',
    ],
    href: '/buy',
    Icon: Eye,
  },
];

const FILTER_OPTIONS = [
  { id: 'all',       label: 'All Platforms', dot: null },
  { id: 'WhatsApp',  label: 'WhatsApp',      dot: PLATFORM_COLORS.WhatsApp.color  },
  { id: 'Telegram',  label: 'Telegram',      dot: PLATFORM_COLORS.Telegram.color  },
  { id: 'Instagram', label: 'Instagram',     dot: PLATFORM_COLORS.Instagram.color },
  { id: 'Twitter',   label: 'Twitter / X',   dot: PLATFORM_COLORS.Twitter.color   },
];

/* ── sub-components ──────────────────────────────────────────── */

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  return (
    <span className="text-amber-400 text-[13px] leading-none" aria-label={`${rating} out of 5`}>
      {'★'.repeat(full)}
      <span className="opacity-30">{'★'.repeat(5 - full)}</span>
    </span>
  );
}

function PlatformDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = FILTER_OPTIONS.find((f) => f.id === value) ?? FILTER_OPTIONS[0];

  /* close when clicking outside */
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  /* close on Escape */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 min-w-[160px] items-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {selected.dot && (
          <span
            className="inline-block size-2 shrink-0 rounded-full"
            style={{ background: selected.dot }}
            aria-hidden="true"
          />
        )}
        <span className="flex-1 text-left">{selected.label}</span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Filter by platform"
          className="absolute left-0 top-full z-20 mt-1.5 min-w-full overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg"
        >
          {FILTER_OPTIONS.map((f) => (
            <li key={f.id} role="option" aria-selected={value === f.id}>
              <button
                type="button"
                onClick={() => { onChange(f.id); setOpen(false); }}
                className={cn(
                  'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors',
                  value === f.id
                    ? 'bg-secondary font-semibold text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                )}
              >
                {f.dot ? (
                  <span
                    className="inline-block size-2 shrink-0 rounded-full"
                    style={{ background: f.dot }}
                    aria-hidden="true"
                  />
                ) : (
                  <span className="inline-block size-2 shrink-0 rounded-full border border-border" aria-hidden="true" />
                )}
                {f.label}
                {value === f.id && (
                  <Check className="ml-auto size-3.5 text-primary" aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── page ────────────────────────────────────────────────────── */

export default function Marketplace() {
  const [query,    setQuery]    = useState('');
  const [platform, setPlatform] = useState('all');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOTS.filter((bot) => {
      const matchesPlatform = platform === 'all' || bot.platform === platform;
      const matchesQuery =
        !q ||
        bot.name.toLowerCase().includes(q) ||
        bot.desc.toLowerCase().includes(q) ||
        bot.platform.toLowerCase().includes(q) ||
        bot.features.some((f) => f.toLowerCase().includes(q));
      return matchesPlatform && matchesQuery;
    });
  }, [query, platform]);

  return (
    <>
      <PageHeader
        title="Bot Marketplace"
        description="Browse available bots, pick one, and deploy to your account in minutes."
      />

      {/* ── toolbar ──────────────────────────────────────────── */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* search */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bots…"
            aria-label="Search bots"
            className="pl-9"
          />
        </div>

        {/* platform filter dropdown */}
        <PlatformDropdown value={platform} onChange={setPlatform} />
      </div>

      {/* ── result count / active-filter chip ────────────────── */}
      <div className="mb-4 flex items-center gap-2">
        <p className="m-0 text-sm text-muted-foreground">
          {visible.length === 0
            ? 'No bots match your search.'
            : `${visible.length} bot${visible.length === 1 ? '' : 's'} available`}
        </p>
        {(query || platform !== 'all') && (
          <button
            type="button"
            onClick={() => { setQuery(''); setPlatform('all'); }}
            className="ml-auto text-xs font-medium text-primary hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* ── bot grid ─────────────────────────────────────────── */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((bot) => (
          <Link
            key={bot.id}
            href={bot.href}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card no-underline transition-all duration-200 hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-lg"
          >
            {/* visual banner */}
            <div
              className="relative flex h-36 items-center justify-center"
              style={{ background: bot.platformBg }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `radial-gradient(circle, ${bot.platformColor} 1px, transparent 1px)`,
                  backgroundSize: '20px 20px',
                }}
                aria-hidden="true"
              />
              <div
                className="relative grid size-16 place-items-center rounded-2xl"
                style={{
                  background: bot.platformBg,
                  color: bot.platformColor,
                  border: `1.5px solid ${bot.platformColor}40`,
                }}
              >
                <bot.Icon className="size-8" aria-hidden="true" />
              </div>
              <span
                className="absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest"
                style={{
                  background: bot.platformBg,
                  color: bot.platformColor,
                  border: `1px solid ${bot.platformColor}30`,
                }}
              >
                {bot.platform}
              </span>
            </div>

            {/* body */}
            <div className="flex flex-1 flex-col gap-3 p-5">
              <h3 className="m-0 text-base font-semibold text-foreground leading-snug">{bot.name}</h3>

              <div className="flex items-center gap-1.5 text-sm">
                <Stars rating={bot.rating} />
                <span className="font-medium tabular-nums">{bot.rating}</span>
                <span className="text-xs text-muted-foreground">({bot.reviews.toLocaleString()} reviews)</span>
              </div>

              <p className="m-0 text-sm text-muted-foreground leading-relaxed line-clamp-3">{bot.desc}</p>

              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {bot.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span
                      className="grid size-4 shrink-0 place-items-center rounded-full"
                      style={{ background: bot.platformBg, color: bot.platformColor }}
                    >
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {feat}
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                <div className="leading-none">
                  {bot.price < LIST_PRICE && (
                    <span className="mr-2 text-xs font-medium text-muted-foreground line-through">
                      {bot.currency}{LIST_PRICE.toLocaleString()}
                    </span>
                  )}
                  <span className="font-heading text-xl font-bold tabular-nums">
                    {bot.currency}{bot.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-muted-foreground"> / {bot.period}</span>
                </div>
                <span
                  className="pointer-events-none rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity group-hover:opacity-90"
                  style={{ background: bot.platformColor }}
                >
                  Subscribe
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ── empty state ──────────────────────────────────────── */}
      {visible.length === 0 && (
        <div className="mt-2 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card py-14 text-center">
          <Search className="size-8 text-muted-foreground/40" aria-hidden="true" />
          <p className="m-0 text-sm font-medium">No bots found</p>
          <p className="m-0 text-xs text-muted-foreground">Try a different search term or select a different platform.</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setPlatform('all'); }}
            className="mt-1 cursor-pointer border-none bg-transparent text-xs font-medium text-primary hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
