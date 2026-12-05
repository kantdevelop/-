'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Eye,
  Globe,
  Play,
  ShieldCheck,
  Snowflake,
  Timer,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { LIST_PRICE, naira, PROMO_LABEL, PROMO_PRICE } from '@/lib/utils';

const ease = [0.22, 1, 0.36, 1] as const;

const features = [
  { Icon: BadgeCheck, title: 'Verified bots', body: 'Reviewed before listing' },
  { Icon: Timer, title: 'Live in minutes', body: 'Pair with a QR or code' },
  { Icon: ShieldCheck, title: 'Safe & secure', body: 'Your data stays yours' },
];

const stats = [
  { Icon: Bot, value: '50+', label: 'Bots available' },
  { Icon: Users, value: '12k+', label: 'Active users' },
  { Icon: Globe, value: '5', label: 'Platforms' },
  { Icon: TrendingUp, value: '99.9%', label: 'Uptime' },
];

// Fixed positions so server and client render the same bubbles.
const bubbles = [
  { left: '8%', size: 10, delay: 0, duration: 14 },
  { left: '22%', size: 6, delay: 3, duration: 11 },
  { left: '41%', size: 14, delay: 6, duration: 17 },
  { left: '58%', size: 8, delay: 1.5, duration: 12 },
  { left: '72%', size: 12, delay: 4.5, duration: 15 },
  { left: '86%', size: 7, delay: 8, duration: 13 },
  { left: '94%', size: 16, delay: 2, duration: 19 },
];

const glass =
  'border border-white/15 bg-white/[0.07] shadow-[0_30px_80px_-30px_rgba(2,12,27,0.85),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl';
const darkGlass =
  'border border-white/15 bg-[#031E3D]/65 shadow-[0_20px_50px_-20px_rgba(2,12,27,0.9),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl';

export function LandingHero() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        className="relative isolate -mt-16 overflow-hidden text-white"
        style={{ background: 'linear-gradient(160deg, #021428 0%, #031E3D 30%, #052F5E 62%, #0369A1 100%)' }}
      >
        {/* Light rays falling from the top right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'repeating-linear-gradient(112deg, rgba(186,230,253,0.09) 0 38px, transparent 38px 130px)',
            maskImage: 'radial-gradient(ellipse 70% 80% at 85% 0%, #000 0%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 80% at 85% 0%, #000 0%, transparent 70%)',
          }}
        />
        {/* Glows for depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background: [
              'radial-gradient(ellipse 45% 50% at 75% 45%, rgba(14,165,233,0.35) 0%, transparent 65%)',
              'radial-gradient(ellipse 35% 40% at 10% 20%, rgba(56,189,248,0.14) 0%, transparent 60%)',
              'radial-gradient(ellipse 60% 30% at 50% 110%, rgba(125,211,252,0.25) 0%, transparent 70%)',
            ].join(', '),
          }}
        />
        {/* Rising bubbles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {bubbles.map((b) => (
            <span
              key={b.left}
              className="hero-bubble absolute bottom-0 rounded-full border border-sky-200/40 bg-sky-100/10"
              style={{
                left: b.left,
                width: b.size,
                height: b.size,
                animationDelay: `${b.delay}s`,
                animationDuration: `${b.duration}s`,
              }}
            />
          ))}
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 pt-26 pb-16 sm:px-6 lg:pt-30 lg:pb-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
            {/* Glass content panel */}
            <motion.div
              className={`relative overflow-hidden rounded-[2rem] p-7 sm:p-10 ${glass}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white/[0.14] via-transparent to-transparent"
              />

              <span className="relative inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-100">
                <Snowflake className="size-3.5 text-sky-300" aria-hidden="true" />
                {PROMO_LABEL} — every bot {naira(PROMO_PRICE)}
              </span>

              <h1 className="relative mt-6 text-5xl leading-[1.04] font-semibold tracking-tight text-white sm:text-6xl">
                Discover.
                <br />
                Deploy.
                <br />
                <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-sky-400 bg-clip-text text-transparent">
                  Automate.
                </span>
              </h1>

              <p className="relative mt-5 max-w-md text-base text-white/70 sm:text-lg">
                Verified bots for WhatsApp, Telegram, Instagram and X. Pick one, link your account,
                and it works for you around the clock.
              </p>

              <div className="relative mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="#bots"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sky-500 px-6 text-base font-medium text-white no-underline shadow-[0_10px_30px_-8px_rgba(14,165,233,0.9)] transition-colors hover:bg-sky-400 focus-visible:ring-3 focus-visible:ring-sky-300/60 focus-visible:outline-none"
                >
                  Browse Bots
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#how"
                  className="group inline-flex h-12 items-center justify-center gap-3 rounded-full px-3 pr-5 text-base font-medium text-white no-underline transition-colors hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-sky-300/60 focus-visible:outline-none"
                >
                  <span className="grid size-9 place-items-center rounded-full border border-white/30 bg-white/10 transition-colors group-hover:bg-white/20">
                    <Play className="size-3.5 fill-current" aria-hidden="true" />
                  </span>
                  How it works
                </Link>
              </div>

              <ul className="relative mt-9 grid list-none gap-3 border-t border-white/10 p-0 pt-6 sm:grid-cols-3">
                {features.map((f) => (
                  <li key={f.title} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-sky-200">
                      <f.Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-white">{f.title}</span>
                      <span className="block text-xs text-white/55">{f.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Bot image with floating glass cards */}
            <motion.div
              className="relative mx-auto w-full max-w-[540px]"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15, ease }}
            >
              <div
                aria-hidden="true"
                className="absolute -inset-8 -z-10 rounded-full bg-sky-400/30 blur-3xl"
              />

              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-[2rem] border border-white/25 bg-white/10 p-2.5 shadow-[0_40px_90px_-30px_rgba(2,12,27,0.9),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-xl"
              >
                <div className="relative overflow-hidden rounded-[1.5rem]">
                  {/* Photo: Mohamed Nohassi on Unsplash (Unsplash License) */}
                  <Image
                    src="/images/hero-bot.webp"
                    alt="Friendly white robot working on a blue laptop"
                    width={1100}
                    height={988}
                    priority
                    sizes="(min-width: 1024px) 540px, 92vw"
                    className="block h-auto w-full"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#052F5E]/45 via-transparent to-sky-300/10"
                  />
                </div>
              </motion.div>

              {/* Price card */}
              <motion.div
                className={`relative mt-3 rounded-2xl p-4 sm:absolute sm:top-4 sm:-left-8 sm:mt-0 lg:-left-12 ${darkGlass}`}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0, y: [0, 6, 0] }}
                transition={{
                  opacity: { duration: 0.6, delay: 0.5 },
                  x: { duration: 0.6, delay: 0.5, ease },
                  y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 },
                }}
              >
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-sky-200 uppercase">
                  <Snowflake className="size-3" aria-hidden="true" />
                  {PROMO_LABEL}
                </p>
                <p className="m-0 mt-1.5 flex items-baseline gap-2">
                  <span className="text-sm text-white/50 tabular-nums line-through">{naira(LIST_PRICE)}</span>
                  <span className="font-heading text-2xl font-semibold text-white tabular-nums">
                    {naira(PROMO_PRICE)}
                  </span>
                </p>
                <p className="m-0 text-xs text-white/60">any bot · 30 days</p>
              </motion.div>

              {/* Feature cards */}
              <div className="mt-3 grid gap-3 sm:absolute sm:-right-6 sm:bottom-4 sm:mt-0 sm:flex sm:flex-col lg:-right-10">
                {[
                  { Icon: Eye, title: 'Saves view-once media', body: 'Photos, videos & voice notes' },
                  { Icon: Zap, title: 'Runs 24/7', body: 'No server setup needed' },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    className={`flex items-center gap-3 rounded-2xl py-3 pr-4 pl-3 ${darkGlass}`}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.65 + i * 0.12, ease }}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-[0_6px_16px_-6px_rgba(14,165,233,0.9)]">
                      <card.Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-white">{card.title}</span>
                      <span className="block text-xs text-white/60">{card.body}</span>
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Glass stats bar */}
          <motion.dl
            className={`mt-14 grid grid-cols-2 gap-y-6 rounded-3xl px-4 py-6 sm:px-8 md:grid-cols-4 md:divide-x md:divide-white/10 ${glass}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease }}
          >
            {stats.map((s) => (
              <div key={s.label} className="flex items-center justify-center gap-3 md:px-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 bg-gradient-to-br from-sky-400/40 to-sky-700/40 text-sky-100">
                  <s.Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col-reverse">
                  <dt className="text-xs text-white/60">{s.label}</dt>
                  <dd className="m-0 font-heading text-2xl font-semibold text-white tabular-nums">{s.value}</dd>
                </div>
              </div>
            ))}
          </motion.dl>
        </div>

      </section>
    </MotionConfig>
  );
}
