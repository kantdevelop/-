import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';

const pills = [
  { color: '#22C55E', label: '50+ verified bots' },
  { color: '#38BDF8', label: '5 social platforms' },
  { color: '#F59E0B', label: 'Deploy in minutes' }
];

export function AuthShell({
  title,
  subtitle,
  footer,
  children
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-2">
      {/* Left panel */}
      <aside
        className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between p-12"
        style={{ background: 'linear-gradient(135deg, #042B52 0%, #063B70 60%, #0369A1 100%)' }}
      >
        {/* subtle radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 60% at 60% 40%, rgba(14,165,233,0.18) 0%, transparent 70%)'
          }}
        />

        <div className="relative">
          <Logo className="text-white [&_span]:text-white" />
        </div>

        {/* SVG illustration */}
        <div className="relative flex flex-col items-center gap-8">
          <svg viewBox="0 0 400 280" fill="none" className="w-full max-w-sm" aria-hidden="true">
            <defs>
              <radialGradient id="hg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* glow */}
            <circle cx="200" cy="140" r="70" fill="url(#hg)" />

            {/* connection lines */}
            <line x1="200" y1="140" x2="60"  y2="52"  stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="140" x2="340" y2="52"  stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="140" x2="60"  y2="228" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="140" x2="340" y2="228" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" strokeDasharray="4 3" />

            {/* WA node */}
            <circle cx="60" cy="228" r="28" fill="rgba(37,211,102,0.14)" stroke="#25D366" strokeWidth="1.5" />
            <text x="60" y="232" textAnchor="middle" fill="#25D366" fontSize="10" fontWeight="700">WA</text>

            {/* IG node */}
            <circle cx="60" cy="52" r="28" fill="rgba(225,48,108,0.14)" stroke="#E1306C" strokeWidth="1.5" />
            <text x="60" y="56" textAnchor="middle" fill="#E1306C" fontSize="10" fontWeight="700">IG</text>

            {/* TG node */}
            <circle cx="340" cy="52" r="28" fill="rgba(42,171,238,0.14)" stroke="#2AABEE" strokeWidth="1.5" />
            <text x="340" y="56" textAnchor="middle" fill="#2AABEE" fontSize="10" fontWeight="700">TG</text>

            {/* X node */}
            <circle cx="340" cy="228" r="28" fill="rgba(29,161,242,0.14)" stroke="#1DA1F2" strokeWidth="1.5" />
            <text x="340" y="232" textAnchor="middle" fill="#1DA1F2" fontSize="10" fontWeight="700">X</text>

            {/* Hub outer */}
            <circle cx="200" cy="140" r="46" fill="rgba(14,165,233,0.18)" stroke="rgba(14,165,233,0.55)" strokeWidth="2" />
            {/* Hub inner */}
            <circle cx="200" cy="140" r="36" fill="rgba(14,165,233,0.28)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />

            {/* Bot icon */}
            <rect x="186" y="130" width="28" height="20" rx="4" stroke="white" strokeWidth="1.5" fill="none" />
            <circle cx="193" cy="138" r="2.5" fill="white" />
            <circle cx="207" cy="138" r="2.5" fill="white" />
            <line x1="193" y1="144" x2="207" y2="144" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="200" y1="126" x2="200" y2="130" stroke="white" strokeWidth="1.5" />
            <circle cx="200" cy="124" r="2.5" fill="white" />
          </svg>

          {/* feature pills */}
          <div className="flex flex-wrap justify-center gap-2">
            {pills.map((pill) => (
              <div
                key={pill.label}
                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-white"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)'
                }}
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ background: pill.color }}
                  aria-hidden="true"
                />
                {pill.label}
              </div>
            ))}
          </div>

          {/* marketing copy */}
          <div className="max-w-xs text-center">
            <h2 className="font-heading text-2xl font-semibold text-white">
              Automate smarter. Grow faster.
            </h2>
            <p className="mt-2 text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
              Browse and deploy bots that run 24/7 on WhatsApp, Telegram, Instagram, and more.
            </p>
          </div>
        </div>

        <p className="relative m-0 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          No code required. Cancel any time.
        </p>
      </aside>

      {/* Right panel */}
      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h1 className="mb-1.5 text-2xl font-semibold">{title}</h1>
            <p className="mb-6 text-sm text-muted-foreground">{subtitle}</p>
            {children}
          </div>

          <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
        </div>
      </main>
    </div>
  );
}
