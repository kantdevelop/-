'use client';

import { useId } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';

type Mode = 'dispatch' | 'connect';

const PLATFORMS = [
  { id: 'wa', label: 'WA', color: '#25D366', rgb: '37,211,102' },
  { id: 'ig', label: 'IG', color: '#F0508A', rgb: '240,80,138' },
  { id: 'tg', label: 'TG', color: '#2AABEE', rgb: '42,171,238' },
  { id: 'x', label: 'X', color: '#CBD5E1', rgb: '203,213,225' },
  { id: 'fb', label: 'FB', color: '#4C8DF6', rgb: '76,141,246' }
].map((p, i) => {
  const angle = -90 + i * 72;
  const rad = (angle * Math.PI) / 180;
  return { ...p, angle, cos: Math.cos(rad), sin: Math.sin(rad) };
});

const CX = 200;
const CY = 200;
const R = 128;
const HUB_R = 52;
const NODE_R = 30;

// One task per channel per sweep; every loop shares these numbers so they stay in step.
const SLOT = 1.2;
const CYCLE = SLOT * PLATFORMS.length;
const TRAVEL = 0.85;
const FLASH = 0.8;
const START = 0.9;

const at = (p: (typeof PLATFORMS)[number], r: number) => ({ x: CX + r * p.cos, y: CY + r * p.sin });

const COPY: Record<Mode, { heading: string; body: string }> = {
  dispatch: {
    heading: 'One bot. Every channel.',
    body: 'Your bot hands out work to WhatsApp, Instagram, Telegram, X and Facebook around the clock.'
  },
  connect: {
    heading: 'Automate smarter. Grow faster.',
    body: 'Link your social accounts and let one bot handle the messages from all of them.'
  }
};

const PILLS = [
  { dot: '#22C55E', label: '50+ verified bots' },
  { dot: '#38BDF8', label: '5 social platforms' },
  { dot: '#F59E0B', label: 'Deploy in minutes' }
];

const ARC_C = 2 * Math.PI * 62;

export function AuthBotPanel({ mode = 'dispatch' }: { mode?: Mode }) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids = { bg: `bg${uid}`, hub: `hub${uid}`, glow: `glow${uid}` };
  const outward = mode === 'dispatch';
  const live = !reduce;

  const loop = (delay: number, duration: number, repeatDelay = CYCLE - duration) => ({
    delay,
    duration,
    repeat: Infinity,
    repeatDelay
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex flex-col items-center gap-7">
        <motion.svg
          viewBox="0 0 400 400"
          className="w-full max-w-[400px] overflow-visible"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <defs>
            <radialGradient id={ids.bg} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={ids.hub} cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#0369A1" stopOpacity="0.15" />
            </radialGradient>
            <filter id={ids.glow} x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx={CX} cy={CY} r={195} fill={`url(#${ids.bg})`} />

          {/* Threads: dashes march in the direction tasks flow */}
          {PLATFORMS.map((p, i) => {
            const a = at(p, HUB_R + 4);
            const b = at(p, R - NODE_R - 2);
            return (
              <motion.g
                key={`thread-${p.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25 + i * 0.07, duration: 0.5 }}
              >
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={`rgba(${p.rgb},0.18)`} strokeWidth={3} strokeLinecap="round" />
                <motion.line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={`rgba(${p.rgb},0.6)`}
                  strokeWidth={1.25}
                  strokeDasharray="3 7"
                  strokeLinecap="round"
                  animate={live ? { strokeDashoffset: outward ? [0, -20] : [0, 20] } : undefined}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
              </motion.g>
            );
          })}

          {/* Task packets with a short comet trail */}
          {PLATFORMS.map((p, i) => {
            const from = outward ? at(p, HUB_R + 4) : at(p, R - NODE_R - 2);
            const to = outward ? at(p, R - NODE_R - 2) : at(p, HUB_R + 4);
            const launch = START + i * SLOT;
            return [0.14, 0.07, 0].map((lag, k) => {
              const peak = [0.3, 0.5, 1][k];
              return (
              <motion.circle
                key={`pkt-${p.id}-${k}`}
                r={k === 2 ? 4.5 : 3 - k * 0.5 + 0.5}
                fill={k === 2 ? '#fff' : p.color}
                stroke={k === 2 ? p.color : 'none'}
                strokeWidth={k === 2 ? 2 : 0}
                filter={k === 2 ? `url(#${ids.glow})` : undefined}
                initial={{ cx: from.x, cy: from.y, opacity: 0 }}
                animate={
                  live
                    ? { cx: [from.x, to.x], cy: [from.y, to.y], opacity: [0, peak, peak, 0] }
                    : undefined
                }
                transition={{
                  cx: { ...loop(launch + lag, TRAVEL), ease: 'easeInOut' },
                  cy: { ...loop(launch + lag, TRAVEL), ease: 'easeInOut' },
                  opacity: { ...loop(launch + lag, TRAVEL), ease: 'linear', times: [0, 0.15, 0.85, 1] }
                }}
              />
              );
            });
          })}

          {/* Channel nodes */}
          {PLATFORMS.map((p, i) => {
            const c = at(p, R);
            const flashAt = outward ? START + i * SLOT + TRAVEL - 0.05 : START + i * SLOT;
            return (
              <motion.g
                key={`node-${p.id}`}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35 + i * 0.08, type: 'spring', stiffness: 260, damping: 18 }}
              >
                <circle cx={c.x} cy={c.y} r={NODE_R + 8} fill={`rgba(${p.rgb},0.07)`} />
                <motion.circle
                  cx={c.x}
                  cy={c.y}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={1.5}
                  initial={{ r: NODE_R, strokeOpacity: 0 }}
                  animate={live ? { r: [NODE_R, NODE_R + 16], strokeOpacity: [0.9, 0] } : undefined}
                  transition={{ ...loop(flashAt, FLASH), ease: 'easeOut' }}
                />
                <motion.circle
                  cx={c.x}
                  cy={c.y}
                  r={NODE_R}
                  stroke={p.color}
                  strokeWidth={1.5}
                  initial={{ fill: `rgba(${p.rgb},0.12)` }}
                  animate={
                    live ? { fill: [`rgba(${p.rgb},0.12)`, `rgba(${p.rgb},0.38)`, `rgba(${p.rgb},0.12)`] } : undefined
                  }
                  transition={{ ...loop(flashAt, FLASH), ease: 'easeOut', times: [0, 0.2, 1] }}
                />
                <text
                  x={c.x}
                  y={c.y + 5}
                  textAnchor="middle"
                  fill={p.color}
                  fontSize="14"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                >
                  {p.label}
                </text>
              </motion.g>
            );
          })}

          {/* Hub pulse rings */}
          {[0, CYCLE / 4].map((delay, i) => (
            <motion.circle
              key={`pulse-${i}`}
              cx={CX}
              cy={CY}
              fill="none"
              stroke="rgba(56,189,248,0.6)"
              strokeWidth={1.25}
              initial={{ r: HUB_R, strokeOpacity: 0 }}
              animate={live ? { r: [HUB_R, HUB_R + 30], strokeOpacity: [0.5, 0] } : undefined}
              transition={{ delay, duration: CYCLE / 2, repeat: Infinity, ease: 'easeOut' }}
            />
          ))}

          {/* Slow decorative orbits */}
          <motion.circle
            cx={CX}
            cy={CY}
            r={70}
            fill="none"
            stroke="rgba(125,211,252,0.14)"
            strokeWidth={1}
            strokeDasharray="2 12"
            animate={live ? { rotate: -360 } : undefined}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          />

          {/* Dispatcher arm: passes each thread exactly as its task fires */}
          <motion.g
            animate={live ? { rotate: 360 } : undefined}
            transition={{ delay: START, duration: CYCLE, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx={CX} cy={CY} r={72} fill="none" stroke="none" />
            <circle
              cx={CX}
              cy={CY}
              r={62}
              fill="none"
              stroke="rgba(125,211,252,0.55)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={`${(ARC_C * 50) / 360} ${ARC_C}`}
              strokeDashoffset={-(ARC_C * 220) / 360}
            />
            <circle cx={CX} cy={CY - 62} r={4} fill="#E0F2FE" filter={`url(#${ids.glow})`} />
          </motion.g>

          {/* Hub core: kicks once per task */}
          <motion.g
            animate={live ? { scale: [1, 1.06, 1] } : undefined}
            transition={{
              delay: outward ? START : START + TRAVEL,
              duration: SLOT,
              repeat: Infinity,
              times: [0, 0.14, 1],
              ease: 'easeOut'
            }}
          >
            <circle cx={CX} cy={CY} r={HUB_R} fill={`url(#${ids.hub})`} stroke="rgba(56,189,248,0.7)" strokeWidth={2} />
            <circle cx={CX} cy={CY} r={HUB_R - 10} fill="rgba(3,40,80,0.55)" stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
          </motion.g>

          {/* Bot face: floats gently, eyes track the channel being served */}
          <motion.g
            animate={live ? { y: [0, -2, 0] } : undefined}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <line x1={CX} y1={CY - 17} x2={CX} y2={CY - 12} stroke="white" strokeWidth={1.5} strokeLinecap="round" />
            <motion.circle
              cx={CX}
              cy={CY - 19}
              r={3}
              initial={{ fill: '#ffffff' }}
              animate={live ? { fill: ['#ffffff', '#38BDF8', '#ffffff'], scale: [1, 1.45, 1] } : undefined}
              transition={{ delay: START, duration: SLOT, repeat: Infinity, times: [0, 0.15, 1] }}
            />
            <rect x={CX - 16} y={CY - 12} width={32} height={24} rx={7} fill="rgba(255,255,255,0.06)" stroke="white" strokeWidth={1.5} />
            <motion.g
              animate={
                live
                  ? {
                      x: [...PLATFORMS.map((p) => p.cos * 2), PLATFORMS[0].cos * 2],
                      y: [...PLATFORMS.map((p) => p.sin * 1.6), PLATFORMS[0].sin * 1.6]
                    }
                  : undefined
              }
              transition={{ delay: START, duration: CYCLE, repeat: Infinity, ease: 'easeInOut' }}
            >
              {[-6, 6].map((dx) => (
                <motion.circle
                  key={dx}
                  cx={CX + dx}
                  cy={CY - 2}
                  r={2.6}
                  fill="white"
                  animate={live ? { scaleY: [1, 1, 0.1, 1, 1] } : undefined}
                  transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}
                />
              ))}
            </motion.g>
            <path d={`M${CX - 5} ${CY + 6} Q${CX} ${CY + 9} ${CX + 5} ${CY + 6}`} stroke="white" strokeWidth={1.5} fill="none" strokeLinecap="round" />
          </motion.g>
        </motion.svg>

        <motion.div
          className="max-w-[300px] text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2
            className="text-2xl font-semibold leading-snug text-balance text-white"
            style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
          >
            {COPY[mode].heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/65">{COPY[mode].body}</p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-2">
          {PILLS.map((pill, i) => (
            <motion.span
              key={pill.label}
              className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1.5 text-xs font-medium text-white"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: pill.dot }} />
              {pill.label}
            </motion.span>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}
