import Link from 'next/link';
import { LogoIcon, LogoWordmark } from '@/components/ui/Logo';

export function AuthCard({ title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--color-bg-subtle)]">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 mb-8 hover:opacity-80 transition-opacity text-[var(--color-fg)]"
        >
          <LogoIcon size={42} />
          <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border)]" />
          <LogoWordmark size="sm" />
        </Link>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-6 sm:p-8 animate-fade-in shadow-[var(--shadow-sm)]">
          <h1 className="text-2xl font-semibold tracking-tight mb-1">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--color-fg-muted)] mb-6">{subtitle}</p>}
          {children}
        </div>
        {footer && (
          <p className="text-sm text-center text-[var(--color-fg-muted)] mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}
