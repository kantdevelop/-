'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Camera,
  Check,
  Eye,
  ShieldCheck,
  Snowflake,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, LIST_PRICE, naira, PROMO_LABEL, PROMO_PRICE } from '@/lib/utils';

type Platform = 'wa' | 'tg' | 'ig' | 'tw';

const PLATFORM_META: Record<Platform, { label: string; color: string; bg: string }> = {
  wa: { label: 'WhatsApp',   color: '#25D366', bg: 'rgba(37,211,102,0.12)' },
  tg: { label: 'Telegram',   color: '#2AABEE', bg: 'rgba(42,171,238,0.12)' },
  ig: { label: 'Instagram',  color: '#E1306C', bg: 'rgba(225,48,108,0.12)' },
  tw: { label: 'Twitter / X', color: '#1DA1F2', bg: 'rgba(29,161,242,0.12)' },
};

const FILTERS = [
  { id: 'all', label: 'All Platforms', dot: null },
  { id: 'wa',  label: 'WhatsApp',   dot: '#25D366' },
  { id: 'tg',  label: 'Telegram',   dot: '#2AABEE' },
  { id: 'ig',  label: 'Instagram',  dot: '#E1306C' },
  { id: 'tw',  label: 'Twitter / X', dot: '#1DA1F2' },
] as const;

const BOTS = [
  {
    id: 'viewonce-pro',
    name: 'ViewOnce Pro',
    platform: 'wa' as Platform,
    rating: 4.9,
    reviews: 312,
    desc: 'Automatically saves view-once photos, videos, and voice notes from your WhatsApp account into a private archive.',
    features: ['Saves photos, videos & audio', 'Silent — no reply to sender', 'QR or phone number pairing'],
    Icon: Eye,
  },
  {
    id: 'autoreply-ai',
    name: 'AutoReply AI',
    platform: 'wa' as Platform,
    rating: 4.8,
    reviews: 187,
    desc: 'AI-powered auto-responder that handles customer messages, FAQs, and lead qualification around the clock.',
    features: ['Custom keyword triggers', 'AI-generated responses', 'Business hours scheduling'],
    Icon: Bot,
  },
  {
    id: 'statussnap',
    name: 'StatusSnap',
    platform: 'wa' as Platform,
    rating: 4.6,
    reviews: 98,
    desc: 'Downloads and archives WhatsApp statuses from your contacts before they expire after 24 hours.',
    features: ['Photos & videos captured', 'Daily digest summary', 'Contact filter list'],
    Icon: Camera,
  },
  {
    id: 'groupguard',
    name: 'GroupGuard',
    platform: 'tg' as Platform,
    rating: 4.9,
    reviews: 224,
    desc: 'Full-featured Telegram group moderation: auto-ban spammers, verify new members, and enforce rules without manual work.',
    features: ['Anti-spam & anti-flood', 'New member CAPTCHA', 'Custom warning system'],
    Icon: ShieldCheck,
  },
  {
    id: 'growthbot-ig',
    name: 'GrowthBot IG',
    platform: 'ig' as Platform,
    rating: 4.5,
    reviews: 143,
    desc: 'Targeted Instagram growth automation: smart follow/unfollow, comment engagement, and hashtag-based audience discovery.',
    features: ['Hashtag & location targeting', 'Safe engagement limits', 'Daily growth analytics'],
    Icon: TrendingUp,
  },
  {
    id: 'tweetmaster',
    name: 'TweetMaster',
    platform: 'tw' as Platform,
    rating: 4.7,
    reviews: 201,
    desc: 'Schedule tweets, auto-retweet from lists, monitor brand mentions, and auto-reply to keywords in real time.',
    features: ['Tweet scheduler & queue', 'Keyword auto-reply', 'Mention & DM monitoring'],
    Icon: Zap,
  },
];

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  return (
    <span className="text-amber-400 text-xs" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(full)}{'☆'.repeat(5 - full)}
    </span>
  );
}

export function BotGrid() {
  const [active, setActive] = useState<string>('all');

  const visible = BOTS.filter(
    (b) => active === 'all' || b.platform === active
  );

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setActive(f.id)}
            className={cn(
              'flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer',
              active === f.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            {f.dot && (
              <span
                className="inline-block size-2 rounded-full"
                style={{ background: f.dot }}
                aria-hidden="true"
              />
            )}
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((bot) => {
          const pm = PLATFORM_META[bot.platform];
          return (
            <div
              key={bot.id}
              className="flex flex-col gap-4 rounded-2xl border border-white/70 bg-white/60 p-5 shadow-[0_10px_30px_-20px_rgba(3,105,161,0.35)] backdrop-blur-xl transition-all hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className="grid size-12 shrink-0 place-items-center rounded-xl"
                  style={{ background: pm.bg, color: pm.color }}
                >
                  <bot.Icon className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 truncate text-base font-semibold">{bot.name}</h3>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                    style={{ background: pm.bg, color: pm.color }}
                  >
                    {pm.label}
                  </span>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Stars rating={bot.rating} />
                    <span>{bot.rating}</span>
                    <span className="text-xs text-muted-foreground">({bot.reviews})</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">{bot.desc}</p>

              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {bot.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="grid size-4 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {feat}
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex items-end justify-between border-t border-border pt-4">
                <div>
                  <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    <Snowflake className="size-3" aria-hidden="true" />
                    {PROMO_LABEL}
                  </span>
                  <p className="m-0 flex items-baseline gap-1.5">
                    <span className="text-sm text-muted-foreground line-through tabular-nums">{naira(LIST_PRICE)}</span>
                    <span className="font-heading text-xl font-semibold tabular-nums">{naira(PROMO_PRICE)}</span>
                    <span className="text-xs text-muted-foreground">/ 30 days</span>
                  </p>
                </div>
                <Button size="sm" render={<Link href="/signup" />}>
                  Get Bot
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
