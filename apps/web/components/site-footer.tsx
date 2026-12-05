import Link from 'next/link';
import { Logo } from '@/components/logo';

const columns = [
  {
    title: 'Marketplace',
    links: [
      { href: '/#bots', label: 'Browse bots' },
      { href: '/login', label: 'Log in' },
      { href: '/signup', label: 'Create account' }
    ]
  },
  {
    title: 'Support',
    links: [
      { href: '/#faq', label: 'FAQ' },
      { href: '/#how', label: 'How it works' },
      { href: '/#bots', label: 'Bot catalog' }
    ]
  }
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/60">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 mb-0 max-w-sm text-sm text-muted-foreground">
            Browse, compare, and deploy social media automation bots for WhatsApp, Telegram, Instagram, and more.
          </p>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="mb-3 text-sm font-semibold">{column.title}</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-muted-foreground no-underline hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="m-0">© {new Date().getFullYear()} Bot_marketplace. All rights reserved.</p>
          <p className="m-0">Every bot is verified before listing.</p>
        </div>
      </div>
    </footer>
  );
}
