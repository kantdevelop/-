import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { AuthBotPanel } from '@/components/auth-bot-panel';

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
  reversed = false,
  panelMode = 'connect',
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
  reversed?: boolean;
  panelMode?: 'dispatch' | 'connect';
}) {
  const panel = (
    <aside
      className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between p-12"
      style={{ background: 'linear-gradient(135deg, #031E3D 0%, #052F5E 45%, #074E8C 100%)' }}
    >
      {/* multi-layer radial glows for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: [
            'radial-gradient(ellipse 55% 50% at 55% 38%, rgba(14,165,233,0.22) 0%, transparent 65%)',
            'radial-gradient(ellipse 40% 35% at 80% 70%, rgba(56,189,248,0.10) 0%, transparent 55%)',
          ].join(', ')
        }}
      />

      {/* Logo */}
      <div className="relative">
        <Logo className="text-white [&_span]:text-white" />
      </div>

      {/* Animated illustration */}
      <div className="relative flex items-center justify-center">
        <AuthBotPanel mode={panelMode} />
      </div>

      <p className="relative m-0 text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>
        No code required. Cancel any time.
      </p>
    </aside>
  );

  const form = (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        {/* Mobile logo */}
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>

        {/* Form card — slides up on mount */}
        <div className="auth-card-enter rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="mb-1.5 text-2xl font-semibold">{title}</h1>
          <p className="mb-6 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>

        <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
      </div>
    </main>
  );

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-2">
      {reversed ? (
        <>
          {form}
          {panel}
        </>
      ) : (
        <>
          {panel}
          {form}
        </>
      )}
    </div>
  );
}
